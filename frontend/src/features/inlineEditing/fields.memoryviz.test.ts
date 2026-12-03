/**
 * Contract with MemoryViz: the inline editor finds editable fields from the
 * order and classes of the <text> elements MemoryViz draws (see fields.ts).
 * If a MemoryViz upgrade changes that output, these tests fail before
 * students find that clicking a slot edits the wrong thing.
 */
import { CanvasElement } from "../shared/types";
import { createBoxRenderer } from "../canvas/utils/box.renderer";
import { FieldRef, readBoxGeometry } from "./fields";
import { installLayout, uninstallLayout } from "./testHarness";

function fieldsOf(element: CanvasElement): { ref: FieldRef; text: string }[] {
  const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
  g.setAttribute("data-canvas-box-id", String(element.boxId));
  g.appendChild(createBoxRenderer(element));
  document.body.appendChild(g);
  try {
    return (readBoxGeometry(element, g)?.fields ?? []).map(({ ref, text }) => ({ ref, text }));
  } finally {
    g.remove();
  }
}

beforeEach(installLayout);
afterEach(uninstallLayout);

describe("MemoryViz output the inline editor depends on", () => {
  it("primitive: id, type and value", () => {
    expect(fieldsOf({ boxId: 1, id: 4, x: 0, y: 0, kind: { name: "primitive", type: "int", value: "5" } })).toEqual([
      { ref: { type: "boxId" }, text: "id4" },
      { ref: { type: "typeLabel" }, text: "int" },
      { ref: { type: "value" }, text: "5" },
    ]);
  });

  it("list: one item field per slot, including blank ones, not the index labels", () => {
    expect(fieldsOf({ boxId: 1, id: 3, x: 0, y: 0, kind: { name: "list", type: "list", value: [4, "_" as unknown as number] } })).toEqual([
      { ref: { type: "boxId" }, text: "id3" },
      { ref: { type: "typeLabel" }, text: "list" },
      { ref: { type: "item", index: 0 }, text: "id4" },
      { ref: { type: "item", index: 1 }, text: "id_" },
    ]);
  });

  it("dict: key and value per row", () => {
    expect(fieldsOf({ boxId: 1, id: 5, x: 0, y: 0, kind: { name: "dict", type: "dict", value: { "6": 7 } } })).toEqual([
      { ref: { type: "boxId" }, text: "id5" },
      { ref: { type: "typeLabel" }, text: "dict" },
      { ref: { type: "dictKey", index: 0 }, text: "id6" },
      { ref: { type: "dictValue", index: 0 }, text: "id7" },
    ]);
  });

  it("class: attribute name and reference per row", () => {
    expect(
      fieldsOf({
        boxId: 1, id: 8, x: 0, y: 0,
        kind: { name: "class", type: "class", value: null, className: "Node", classVariables: [{ name: "item", targetId: 4 }] },
      })
    ).toEqual([
      { ref: { type: "boxId" }, text: "id8" },
      { ref: { type: "typeLabel" }, text: "Node" },
      { ref: { type: "attrName", index: 0 }, text: "item" },
      { ref: { type: "attrRef", index: 0 }, text: "id4" },
    ]);
  });

  it("frame: name, then variable and reference per row, with a cell for a blank name", () => {
    const fields = fieldsOf({
      boxId: 1, id: "_", x: 0, y: 0,
      kind: {
        name: "function", type: "function", value: null, functionName: "__main__",
        params: [{ name: "a", targetId: 3 }, { name: "", targetId: null }],
      },
    });
    expect(fields.map((f) => f.ref)).toEqual([
      { type: "typeLabel" },
      { type: "attrName", index: 0 },
      { type: "attrRef", index: 0 },
      { type: "attrName", index: 1 },
      { type: "attrRef", index: 1 },
    ]);
    expect(fields[0].text).toBe("__main__");
    expect(fields[1].text).toBe("a");
  });
});
