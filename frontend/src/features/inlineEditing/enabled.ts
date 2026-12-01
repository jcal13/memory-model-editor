/**
 * Inline (in-SVG) editing replaces the floating editor dialog (Practice and
 * Test modes, MemoryViz and Python Tutor styles).
 *
 * Off by default until it has been tried with students. Enable it for a
 * deployment by building with REACT_APP_INLINE_EDITING=on. A single browser
 * can override the build either way with
 * localStorage.setItem("memorylab_inline_editing", "on" | "off").
 */
export function inlineEditingEnabled(): boolean {
  try {
    const local = localStorage.getItem("memorylab_inline_editing");
    if (local === "on") return true;
    if (local === "off") return false;
  } catch {
    // Storage unavailable (private mode, blocked): fall back to the build.
  }
  return process.env.REACT_APP_INLINE_EDITING === "on";
}
