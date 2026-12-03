/**
 * Keyboard navigation and shortcuts on the whole canvas: Tab order between
 * boxes, roving tabindex, spoken names, arrow-key moves and the N shortcut.
 * (Slot-level editing is covered in inlineEditing/useInlineEditing.test.tsx.)
 */
import React, { useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import Canvas from "./Canvas";
import { ARROW_STEP, ARROW_STEP_LARGE } from "./hooks/useCanvasKeyboard";
import { CanvasElement } from "../shared/types";

// Boxes render as bare groups that remember where they are drawn.
jest.mock("./components/CanvasBox", () => ({
  __esModule: true,
  default: ({ element }: { element: CanvasElement }) => (
    <g data-canvas-box-id={element.boxId} data-canvas-kind={element.kind.name} data-x={element.x} data-y={element.y} />
  ),
}));
jest.mock("./components/CallStack", () => ({
  __esModule: true,
  default: ({ frames }: { frames: CanvasElement[] }) => (
    <g data-tour="call-stack">
      {frames.map((f, i) => (
        <g key={f.boxId} data-canvas-box-id={f.boxId} data-canvas-kind="function" data-x={0} data-y={i * 200} />
      ))}
    </g>
  ),
}));
jest.mock("./components/ReferenceArrows", () => ({ __esModule: true, default: () => null }));
jest.mock("./utils/validation", () => ({ validateElements: (els: CanvasElement[]) => els }));

class ResizeObserverMock {
  observe() {}
  disconnect() {}
  unobserve() {}
}

const frame = (boxId: number, name: string): CanvasElement => ({
  boxId, id: "_", x: 0, y: 0,
  kind: { name: "function", type: "function", value: null, functionName: name, params: [] },
});
const int = (boxId: number, id: number, x: number, y: number): CanvasElement => ({
  boxId, id, x, y, kind: { name: "primitive", type: "int", value: String(id) },
});

// Reading order: frames top to bottom, then objects row by row, left to right.
const start: CanvasElement[] = [
  frame(0, "__main__"),
  frame(1, "helper"),
  int(12, 12, 700, 300), // second row, right
  int(10, 10, 600, 100), // first row, right
  int(11, 11, 400, 300), // second row, left
  int(9, 9, 400, 100), //   first row, left
];
const readingOrder = [0, 1, 9, 10, 11, 12];

let current: CanvasElement[] = [];

function Harness() {
  const [elements, setElements] = useState(start);
  const [ids, setIds] = useState([9, 10, 11, 12]);
  current = elements;
  return (
    <>
      <input aria-label="before canvas" />
      <Canvas
        elements={elements}
        setElements={setElements}
        ids={ids}
        addId={(id) => setIds((p) => [...p, id])}
        removeId={(id) => setIds((p) => p.filter((x) => x !== id))}
        onClear={jest.fn()}
        sandbox={false}
      />
      <input aria-label="after canvas" />
    </>
  );
}

/** Render, then give the canvas the viewBox a browser would (jsdom has none). */
function renderCanvas() {
  const r = render(<Harness />);
  const svg = screen.getByTestId("canvas");
  Object.defineProperty(svg, "viewBox", {
    configurable: true,
    value: { baseVal: { x: 0, y: 0, width: 1200, height: 800 } },
  });
  return r;
}

const box = (boxId: number) => document.querySelector(`g[data-canvas-box-id="${boxId}"]`) as SVGGElement;
const focused = () => Number(document.activeElement?.getAttribute("data-canvas-box-id"));
const at = (boxId: number) => current.find((e) => e.boxId === boxId)!;

let originalRect: typeof Element.prototype.getBoundingClientRect;

beforeAll(() => {
  (global as typeof globalThis).ResizeObserver = ResizeObserverMock as unknown as typeof ResizeObserver;
});
beforeEach(() => {
  jest.useFakeTimers();
  localStorage.clear();
  localStorage.setItem("memorylab_inline_editing", "on");
  originalRect = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const left = Number(this.getAttribute("data-x")) || 0;
    const top = Number(this.getAttribute("data-y")) || 0;
    return { left, top, width: 100, height: 60, x: left, y: top, right: left + 100, bottom: top + 60, toJSON() {} } as DOMRect;
  };
});
afterEach(() => {
  Element.prototype.getBoundingClientRect = originalRect;
  jest.useRealTimers();
});

describe("Tab order between boxes", () => {
  it("puts exactly one box in the page's Tab sequence (roving tabindex)", () => {
    renderCanvas();
    const stops = Array.from(document.querySelectorAll('g[data-canvas-box-id][tabindex="0"]'));
    expect(stops).toHaveLength(1);
    expect(stops[0]).toBe(box(0)); // the first box in reading order
    expect(document.querySelectorAll('g[data-canvas-box-id][tabindex="-1"]')).toHaveLength(start.length - 1);
  });

  it("Tab walks frames, then objects row by row; Shift+Tab walks back", () => {
    renderCanvas();
    act(() => box(0).focus());
    const seen = [focused()];
    for (let i = 1; i < readingOrder.length; i++) {
      fireEvent.keyDown(document.activeElement!, { key: "Tab" });
      seen.push(focused());
    }
    expect(seen).toEqual(readingOrder);

    fireEvent.keyDown(document.activeElement!, { key: "Tab", shiftKey: true });
    expect(focused()).toBe(11);
  });

  it("Tab on the last box (and Shift+Tab on the first) leaves the canvas", () => {
    renderCanvas();
    act(() => box(12).focus());
    // Not prevented: the browser moves focus to the next control on the page.
    expect(fireEvent.keyDown(box(12), { key: "Tab" })).toBe(true);
    act(() => box(0).focus());
    expect(fireEvent.keyDown(box(0), { key: "Tab", shiftKey: true })).toBe(true);
  });

  it("the focused box becomes the Tab stop, so Tab back into the canvas returns to it", () => {
    renderCanvas();
    act(() => box(11).focus());
    expect(box(11)).toHaveAttribute("tabindex", "0");
    expect(box(0)).toHaveAttribute("tabindex", "-1");
  });
});

describe("spoken names", () => {
  it("labels frames and objects for screen readers", () => {
    renderCanvas();
    expect(box(0)).toHaveAttribute("role", "group");
    expect(box(0)).toHaveAttribute("aria-roledescription", "frame");
    expect(box(0).getAttribute("aria-label")).toMatch(/__main__/);
    expect(box(9)).toHaveAttribute("aria-roledescription", "object");
    expect(box(9).getAttribute("aria-label")).toMatch(/id9/);
    expect(box(9).getAttribute("aria-label")).toMatch(/int/);
  });
});

describe("arrow keys move the focused object", () => {
  it.each([
    ["ArrowRight", false, ARROW_STEP, 0],
    ["ArrowLeft", false, -ARROW_STEP, 0],
    ["ArrowDown", false, 0, ARROW_STEP],
    ["ArrowUp", false, 0, -ARROW_STEP],
    ["ArrowRight", true, ARROW_STEP_LARGE, 0],
  ])("%s (shift=%s)", (key, shiftKey, dx, dy) => {
    renderCanvas();
    const before = { x: at(11).x, y: at(11).y };
    act(() => box(11).focus());
    fireEvent.keyDown(box(11), { key, shiftKey });
    expect(at(11).x - before.x).toBe(dx);
    expect(at(11).y - before.y).toBe(dy);
  });

  it("frames stay in the call stack", () => {
    renderCanvas();
    act(() => box(1).focus());
    fireEvent.keyDown(box(1), { key: "ArrowRight" });
    expect(at(1).x).toBe(0);
  });

  it("ignores arrows with Cmd/Ctrl/Alt (left for the browser and screen reader)", () => {
    renderCanvas();
    act(() => box(11).focus());
    fireEvent.keyDown(box(11), { key: "ArrowRight", ctrlKey: true });
    fireEvent.keyDown(box(11), { key: "ArrowRight", metaKey: true });
    fireEvent.keyDown(box(11), { key: "ArrowRight", altKey: true });
    expect(at(11).x).toBe(400);
  });
});

describe("N opens the add-object picker", () => {
  const picker = () => screen.queryByRole("listbox", { name: /add/i });

  it("opens from anywhere on the page outside a text field", () => {
    renderCanvas();
    fireEvent.keyDown(document.body, { key: "n" });
    expect(picker()).not.toBeNull();
  });

  it("does nothing while typing in a text field", () => {
    renderCanvas();
    const field = screen.getByRole("textbox", { name: "before canvas" });
    act(() => field.focus());
    fireEvent.keyDown(field, { key: "n" });
    expect(picker()).toBeNull();
  });

  it("leaves Cmd/Ctrl+N to the browser", () => {
    renderCanvas();
    fireEvent.keyDown(document.body, { key: "n", metaKey: true });
    fireEvent.keyDown(document.body, { key: "n", ctrlKey: true });
    expect(picker()).toBeNull();
  });

  it("Escape closes the picker without adding anything", () => {
    renderCanvas();
    fireEvent.keyDown(document.body, { key: "n" });
    fireEvent.keyDown(picker()!, { key: "Escape" });
    expect(picker()).toBeNull();
    expect(current).toHaveLength(start.length);
  });
});
