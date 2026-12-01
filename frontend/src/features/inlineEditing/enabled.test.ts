import { inlineEditingEnabled } from "./enabled";

describe("inlineEditingEnabled", () => {
  const original = process.env.REACT_APP_INLINE_EDITING;
  afterEach(() => {
    localStorage.clear();
    process.env.REACT_APP_INLINE_EDITING = original;
  });

  it("is off by default", () => {
    delete process.env.REACT_APP_INLINE_EDITING;
    expect(inlineEditingEnabled()).toBe(false);
  });

  it("is on when the build enables it", () => {
    process.env.REACT_APP_INLINE_EDITING = "on";
    expect(inlineEditingEnabled()).toBe(true);
  });

  it("lets one browser override the build either way", () => {
    process.env.REACT_APP_INLINE_EDITING = "on";
    localStorage.setItem("memorylab_inline_editing", "off");
    expect(inlineEditingEnabled()).toBe(false);
    delete process.env.REACT_APP_INLINE_EDITING;
    localStorage.setItem("memorylab_inline_editing", "on");
    expect(inlineEditingEnabled()).toBe(true);
  });
});
