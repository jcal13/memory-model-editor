/**
 * Test harness for the inline editor: draws each element with the real
 * MemoryViz renderer and gives the drawn text a layout, since jsdom has none.
 *
 * Each box is placed at x = boxId * 1000 (client px), and every <text> gets a
 * rect around its own x/y attributes, so the editor's field lookup sees the
 * same structure it sees in a browser.
 */
import React, { useLayoutEffect, useRef, useState } from "react";
import { act, fireEvent } from "@testing-library/react";
import { CanvasElement, ID } from "../shared/types";
import { createBoxRenderer } from "../canvas/utils/box.renderer";
import { useInlineEditing } from "./useInlineEditing";

export const BOX_SPACING = 1000;

const offsetOf = (el: Element) => {
  const g = el.closest("[data-canvas-box-id]");
  return g ? Number(g.getAttribute("data-canvas-box-id")) * BOX_SPACING : 0;
};

type RectLike = { left: number; top: number; width: number; height: number };
const domRect = ({ left, top, width, height }: RectLike) =>
  ({ left, top, width, height, x: left, y: top, right: left + width, bottom: top + height, toJSON() {} }) as DOMRect;

/** Layout for drawn text (8px per character, 14px tall, centred on x). */
export function textRect(t: Element): RectLike {
  const x = Number(t.getAttribute("x")) || 0;
  const y = Number(t.getAttribute("y")) || 0;
  const width = Math.max(8, (t.textContent ?? "").length * 8);
  return { left: offsetOf(t) + x - width / 2, top: y - 10, width, height: 14 };
}

/** Centre of the field whose drawn text matches, in client px. */
export function pointOnText(boxId: number, text: string): { clientX: number; clientY: number } {
  const g = document.querySelector(`g[data-canvas-box-id="${boxId}"]`)!;
  const t = Array.from(g.querySelectorAll("text")).find((x) => x.textContent === text);
  if (!t) throw new Error(`no text "${text}" in box ${boxId}`);
  const r = textRect(t);
  return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
}

let restore: (() => void) | null = null;

/** Install the fake layout. Call in beforeEach; undo with uninstallLayout. */
export function installLayout() {
  const original = Element.prototype.getBoundingClientRect;
  const proto = SVGElement.prototype as unknown as { getScreenCTM?: unknown };
  const originalCtm = proto.getScreenCTM;
  Element.prototype.getBoundingClientRect = function (this: Element) {
    if (this.tagName.toLowerCase() === "text") return domRect(textRect(this));
    if (this.tagName.toLowerCase() === "svg" && this.closest("[data-canvas-box-id]")) {
      return domRect({ left: offsetOf(this), top: 0, width: 300, height: 200 });
    }
    return domRect({ left: 0, top: 0, width: 0, height: 0 });
  };
  proto.getScreenCTM = function (this: Element) {
    return { a: 1, b: 0, c: 0, d: 1, e: offsetOf(this), f: 0 };
  };
  restore = () => {
    Element.prototype.getBoundingClientRect = original;
    proto.getScreenCTM = originalCtm;
  };
}

export function uninstallLayout() {
  restore?.();
  restore = null;
}

function Box({ element }: { element: CanvasElement }) {
  const ref = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const g = ref.current;
    if (!g) return;
    g.replaceChildren(createBoxRenderer(element));
  }, [element]);
  return <g ref={ref} data-canvas-box-id={element.boxId} data-canvas-render-mode="canvas" />;
}

export type HarnessApi = ReturnType<typeof useInlineEditing>;

export const state: {
  elements: CanvasElement[];
  ids: number[];
  api: HarnessApi | null;
} = { elements: [], ids: [], api: null };

export interface HarnessProps {
  initial: CanvasElement[];
  assisted?: boolean;
  inlinePrimitives?: boolean;
  questionFunctionNames?: string[];
  classes?: string[];
}

export function Harness({
  initial,
  assisted = true,
  inlinePrimitives = false,
  questionFunctionNames = [],
  classes = [],
}: HarnessProps) {
  const [elements, setElements] = useState(initial);
  const [ids, setIds] = useState<number[]>(
    initial.map((e) => e.id).filter((id): id is number => typeof id === "number")
  );
  const wrapperRef = useRef<HTMLDivElement>(null);
  const api = useInlineEditing({
    enabled: true,
    wrapperRef,
    elements,
    setElements,
    addId: (id: number) => setIds((p) => [...p, id]),
    removeId: (id: ID) => setIds((p) => p.filter((x) => x !== id)),
    removeElement: (boxId: number) => setElements((p) => p.filter((e) => e.boxId !== boxId)),
    isProtected: (e) => e.kind.name === "function" && e.kind.functionName === "__main__",
    questionFunctionNames,
    reservedFunctionNames: ["__main__"],
    canManageFunctions: false,
    classes,
    canManageClasses: false,
    assisted,
    inlinePrimitives,
  });
  state.elements = elements;
  state.ids = ids;
  state.api = api;
  return (
    <div ref={wrapperRef} data-testid="wrapper">
      <svg>
        {elements.map((el) => (
          <Box key={el.boxId} element={el} />
        ))}
      </svg>
      {api.layer}
    </div>
  );
}

// ------------------------------------------------------------- interactions

export const flush = () => {
  for (let i = 0; i < 5; i++) act(() => jest.advanceTimersByTime(20));
};

export const input = () => document.querySelector<HTMLInputElement>("[data-inline-ui] input");

export const el = (boxId: number) => state.elements.find((e) => e.boxId === boxId)!;

/** Click a field by the text drawn in it, as a user would. */
export function clickText(boxId: number, text: string) {
  const point = pointOnText(boxId, text);
  act(() => state.api!.handleBoxClick(el(boxId), point as MouseEvent));
  flush();
}

/** Replace the open input's text, then press a key on it. */
export function typeAndPress(text: string, key = "Enter", init: KeyboardEventInit = {}) {
  const box = input();
  if (!box) throw new Error("no inline input is open");
  fireEvent.change(box, { target: { value: text } });
  fireEvent.keyDown(box, { key, ...init });
  flush();
}

export function press(key: string, init: KeyboardEventInit = {}) {
  const box = input();
  if (!box) throw new Error("no inline input is open");
  fireEvent.keyDown(box, { key, ...init });
  flush();
}
