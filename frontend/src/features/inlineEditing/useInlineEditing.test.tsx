import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { CanvasElement } from "../shared/types";
import {
  Harness,
  clickText,
  el,
  flush,
  input,
  installLayout,
  press,
  state,
  typeAndPress,
  uninstallLayout,
} from "./testHarness";

const main: CanvasElement = {
  boxId: 0, id: "_", x: 0, y: 0,
  kind: { name: "function", type: "function", value: null, functionName: "__main__", params: [{ name: "a", targetId: 3 }] },
};
const list: CanvasElement = { boxId: 1, id: 3, x: 0, y: 0, kind: { name: "list", type: "list", value: [4] } };
const int5: CanvasElement = { boxId: 2, id: 4, x: 0, y: 0, kind: { name: "primitive", type: "int", value: "5" } };
const int7: CanvasElement = { boxId: 3, id: 7, x: 0, y: 0, kind: { name: "primitive", type: "int", value: "7" } };

const start = [main, list, int5, int7];

beforeEach(() => {
  jest.useFakeTimers();
  installLayout();
});
afterEach(() => {
  uninstallLayout();
  jest.useRealTimers();
});

describe("inline editing: opening and committing fields", () => {
  it("clicking a list slot opens an input on it, labelled for screen readers", () => {
    render(<Harness initial={start} />);
    clickText(1, "id4");
    expect(input()).not.toBeNull();
    expect(input()!.value).toBe("4");
    expect(input()).toHaveAccessibleName(/list object id3/);
    expect(document.activeElement).toBe(input());
  });

  it("Enter commits a new id into the slot and closes the input", () => {
    render(<Harness initial={start} />);
    clickText(1, "id4");
    typeAndPress("7");
    expect(el(1).kind).toMatchObject({ value: [7] });
    expect(input()).toBeNull();
  });

  it("accepts an id typed with its id prefix", () => {
    render(<Harness initial={start} />);
    clickText(1, "id4");
    typeAndPress("id7");
    expect(el(1).kind).toMatchObject({ value: [7] });
  });

  it("Escape closes the input without changing the diagram", () => {
    render(<Harness initial={start} />);
    clickText(1, "id4");
    typeAndPress("7", "Escape");
    expect(el(1).kind).toMatchObject({ value: [4] });
    expect(input()).toBeNull();
  });

  it("moving focus away commits what was typed", () => {
    render(<Harness initial={start} />);
    clickText(1, "id4");
    fireEvent.change(input()!, { target: { value: "7" } });
    act(() => input()!.blur());
    flush();
    expect(el(1).kind).toMatchObject({ value: [7] });
    expect(input()).toBeNull();
  });

  it("editing a primitive's value updates it", () => {
    render(<Harness initial={start} />);
    clickText(2, "5");
    typeAndPress("42");
    expect(el(2).kind).toMatchObject({ value: "42" });
  });

  it("clicking a bool value flips it without opening an input", () => {
    const flag: CanvasElement = { boxId: 2, id: 4, x: 0, y: 0, kind: { name: "primitive", type: "bool", value: "true" } };
    render(<Harness initial={[main, flag]} />);
    clickText(2, "True");
    expect(el(2).kind).toMatchObject({ value: "false" });
    expect(input()).toBeNull();
  });
});

describe("inline editing: validation", () => {
  it("rejects an id that is not a positive whole number and keeps the input open", () => {
    render(<Harness initial={start} />);
    clickText(1, "id3");
    typeAndPress("abc");
    expect(screen.getByRole("alert")).toHaveTextContent("An id is a positive whole number");
    expect(el(1).id).toBe(3);
    expect(input()).not.toBeNull();
    expect(input()).toHaveAttribute("aria-invalid", "true");
  });

  it("Practice mode refuses an id another box already uses", () => {
    render(<Harness initial={start} />);
    clickText(1, "id3");
    typeAndPress("4");
    expect(screen.getByRole("alert")).toHaveTextContent("id4 is already used by another box");
    expect(el(1).id).toBe(3);
  });

  it("Test mode allows a duplicate id (it is reported at Submit, as on paper)", () => {
    render(<Harness initial={start} assisted={false} />);
    clickText(1, "id3");
    typeAndPress("4");
    expect(el(1).id).toBe(4);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("changing a box's id releases the old id and claims the new one", () => {
    render(<Harness initial={start} />);
    clickText(1, "id3");
    typeAndPress("9");
    expect(el(1).id).toBe(9);
    expect(state.ids).toContain(9);
    expect(state.ids).not.toContain(3);
  });

  it("Test mode lets a student clear an id; Practice mode keeps it", () => {
    const { unmount } = render(<Harness initial={start} assisted={false} />);
    clickText(1, "id3");
    typeAndPress("");
    expect(el(1).id).toBe("_");
    unmount();

    render(<Harness initial={start} />);
    clickText(1, "id3");
    typeAndPress("");
    expect(el(1).id).toBe(3);
  });

  it("typing clears a shown error", () => {
    render(<Harness initial={start} />);
    clickText(1, "id3");
    typeAndPress("abc");
    expect(screen.queryByRole("alert")).not.toBeNull();
    fireEvent.change(input()!, { target: { value: "8" } });
    expect(input()).not.toHaveAttribute("aria-invalid");
  });
});

describe("inline editing: moving between fields", () => {
  const two: CanvasElement = { boxId: 1, id: 3, x: 0, y: 0, kind: { name: "list", type: "list", value: [4, 7] } };

  it("Tab commits and moves to the next slot; Shift+Tab moves back", () => {
    render(<Harness initial={[main, two, int5, int7]} />);
    clickText(1, "id4");
    typeAndPress("7", "Tab");
    expect(el(1).kind).toMatchObject({ value: [7, 7] });
    expect(input()).toHaveAccessibleName(/2/);

    press("Tab", { shiftKey: true });
    expect(input()).toHaveAccessibleName(/1/);
    expect(input()!.value).toBe("7");
  });

  it("Tab past the last slot closes the editor", () => {
    render(<Harness initial={start} />);
    clickText(1, "id4");
    press("Tab");
    expect(input()).toBeNull();
  });

  it("Tab does not move on when the value is invalid", () => {
    render(<Harness initial={[main, two, int5, int7]} />);
    clickText(1, "id4");
    typeAndPress("x", "Tab");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(input()).toHaveAccessibleName(/1/);
  });

  it("naming a new frame variable jumps straight to its empty id slot", () => {
    const frame: CanvasElement = {
      boxId: 0, id: "_", x: 0, y: 0,
      kind: { name: "function", type: "function", value: null, functionName: "__main__", params: [{ name: "a", targetId: 3 }, { name: "b", targetId: null }] },
    };
    render(<Harness initial={[frame, list, int5]} />);
    clickText(0, "b");
    typeAndPress("total");
    expect((el(0).kind as any).params[1].name).toBe("total");
    expect(input()).not.toBeNull();
    expect(input()).toHaveAccessibleName(/2/);
    typeAndPress("4");
    expect((el(0).kind as any).params[1]).toEqual({ name: "total", targetId: 4 });
  });

  it("editFirstField (keyboard Enter on a box) opens its first slot", () => {
    render(<Harness initial={start} />);
    act(() => state.api!.editFirstField(1));
    flush();
    expect(input()).not.toBeNull();
    expect(input()!.value).toBe("4");
  });
});

describe("inline editing: adding and removing slots", () => {
  it("adding a slot opens it for typing; Enter fills it", () => {
    render(<Harness initial={start} />);
    act(() => {
      expect(state.api!.addSlotByBoxId(1)).toBe(true);
    });
    flush();
    expect(el(1).kind).toMatchObject({ value: [4, "_"] });
    expect(input()).not.toBeNull();
    typeAndPress("7");
    expect(el(1).kind).toMatchObject({ value: [4, 7] });
  });

  it("primitives have no slots to add", () => {
    render(<Harness initial={start} />);
    act(() => {
      expect(state.api!.addSlotByBoxId(2)).toBe(false);
    });
  });

  it("keys typed while Enter hops to the next field go into that field", () => {
    // Enter on a name schedules the row's id slot for the next tick; a fast
    // typist's next keys arrive before that input exists.
    const frame: CanvasElement = {
      boxId: 0, id: "_", x: 0, y: 0,
      kind: { name: "function", type: "function", value: null, functionName: "__main__", params: [{ name: "a", targetId: 3 }, { name: "b", targetId: null }] },
    };
    render(<Harness initial={[frame, list, int5]} />);
    clickText(0, "b");
    fireEvent.change(input()!, { target: { value: "total" } });
    fireEvent.keyDown(input()!, { key: "Enter" });
    fireEvent.keyDown(window, { key: "4" });
    fireEvent.keyDown(window, { key: "Enter" });
    flush();
    expect((el(0).kind as any).params[1]).toEqual({ name: "total", targetId: 4 });
    expect(input()).toBeNull();
  });

  it("Shift+Delete removes the slot being edited", () => {
    const two: CanvasElement = { boxId: 1, id: 3, x: 0, y: 0, kind: { name: "list", type: "list", value: [4, 7] } };
    render(<Harness initial={[main, two, int5, int7]} />);
    clickText(1, "id7");
    press("Delete", { shiftKey: true });
    expect(el(1).kind).toMatchObject({ value: [4] });
    expect(input()).toBeNull();
  });

  it("plain Backspace edits the text instead of removing the slot", () => {
    render(<Harness initial={start} />);
    clickText(1, "id4");
    press("Backspace");
    expect(el(1).kind).toMatchObject({ value: [4] });
    expect(input()).not.toBeNull();
  });
});

describe("inline editing: suggestion chips", () => {
  it("shows ids as a listbox the arrow keys move through, and Enter picks one", () => {
    render(<Harness initial={start} />);
    clickText(1, "id4");
    fireEvent.change(input()!, { target: { value: "" } });
    const listbox = screen.getByRole("listbox", { name: "Ids" });
    const options = Array.from(listbox.querySelectorAll('[role="option"]'));
    expect(options.length).toBeGreaterThan(0);
    expect(input()).toHaveAttribute("aria-expanded", "true");

    press("ArrowDown");
    const active = input()!.getAttribute("aria-activedescendant");
    expect(active).toBeTruthy();
    const chip = document.getElementById(active!)!;
    expect(chip).toHaveAttribute("aria-selected", "true");
    const picked = chip.textContent!.match(/id(\d+|_)/)![1];

    press("Enter");
    const expected = picked === "_" ? "_" : Number(picked);
    expect((el(1).kind as any).value[0]).toBe(expected);
  });

  it("Escape first clears the chip highlight, then closes the editor", () => {
    render(<Harness initial={start} />);
    clickText(1, "id4");
    fireEvent.change(input()!, { target: { value: "" } });
    press("ArrowDown");
    press("Escape");
    expect(input()).not.toBeNull();
    expect(input()).not.toHaveAttribute("aria-activedescendant");
    press("Escape");
    expect(input()).toBeNull();
  });
});

describe("inline editing: selection and deleting boxes", () => {
  it("Delete removes the selected box, but never the main frame", () => {
    render(<Harness initial={start} />);
    act(() => state.api!.select(2));
    fireEvent.keyDown(window, { key: "Delete" });
    expect(state.elements.some((e) => e.boxId === 2)).toBe(false);

    act(() => state.api!.select(0));
    fireEvent.keyDown(window, { key: "Delete" });
    expect(state.elements.some((e) => e.boxId === 0)).toBe(true);
  });

  it("Delete inside an open input edits text, not the diagram", () => {
    render(<Harness initial={start} />);
    clickText(1, "id4");
    press("Delete");
    expect(state.elements.some((e) => e.boxId === 1)).toBe(true);
  });

  it("Escape clears the selection", () => {
    render(<Harness initial={start} />);
    act(() => state.api!.select(1));
    expect(state.api!.selectedElement?.boxId).toBe(1);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(state.api!.selectedElement).toBeNull();
  });
});

describe("inline editing: Python Tutor inline values", () => {
  it("typing a literal into an unshared slot updates its hidden primitive", () => {
    render(<Harness initial={start} inlinePrimitives />);
    clickText(1, "id4");
    typeAndPress("42");
    const target = (el(1).kind as any).value[0];
    const made = state.elements.find((e) => e.id === target)!;
    expect(made.kind).toMatchObject({ name: "primitive", type: "int", value: "42" });
    // Nothing else pointed at the old int, so it is reused rather than orphaned.
    expect(target).toBe(4);
  });

  it("does not change an alias that shares the slot's primitive", () => {
    // a and lst[0] both point at id4; setting lst[0] = 42 must leave a alone.
    const frame: CanvasElement = {
      boxId: 0, id: "_", x: 0, y: 0,
      kind: { name: "function", type: "function", value: null, functionName: "__main__", params: [{ name: "a", targetId: 4 }] },
    };
    render(<Harness initial={[frame, list, int5]} inlinePrimitives />);
    clickText(1, "id4");
    typeAndPress("42");
    expect((el(0).kind as any).params[0].targetId).toBe(4);
    expect(el(2).kind).toMatchObject({ value: "5" });
    expect((el(1).kind as any).value[0]).not.toBe(4);
  });

  it("rejects text that is neither a Python value nor an id", () => {
    render(<Harness initial={start} inlinePrimitives />);
    clickText(1, "id4");
    typeAndPress("hello there");
    expect(screen.getByRole("alert")).toHaveTextContent(/Type a value/);
    expect((el(1).kind as any).value[0]).toBe(4);
  });
});
