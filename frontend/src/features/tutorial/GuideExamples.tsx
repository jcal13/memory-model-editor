import { useState } from "react";
import CodeBlock from "../informationTabs/questionTab/components/CodeBlock";
import questionStyles from "../informationTabs/questionTab/QuestionTab.module.css";
import errorStyles from "../informationTabs/components/ErrorListDisplay.module.css";

export function CheckpointExample() {
  return <figure className="feature-example feature-checkpoint-example">
    <figcaption>Illustration: checkpoint after line 2</figcaption>
    <CodeBlock code={'a = 5\nb = a\na = 10'} language="python" selectedLine={2} checkableLines={new Set([2])}/>
    <p><b>Check Line 2:</b> a and b both refer to 5.<br/><b>Submit (final state):</b> a refers to 10; b still refers to 5.</p>
  </figure>;
}

export function FeedbackExample() {
  return <figure className="feature-example feature-feedback-example">
    <figcaption>Example: hover over or focus the message</figcaption>
    <div className={errorStyles.errorItem} tabIndex={0}>Object id1 is unreachable because no variable or attribute points to it</div>
    <div className="feature-example-object"><b>id1 · int</b><span>5</span></div>
  </figure>;
}

export function FilterExample() {
  const [selected, setSelected] = useState(true);
  return <figure className="feature-example">
    <figcaption>Example filter — only changes this preview</figcaption>
    <div className={questionStyles.topicFilter}>
      <button type="button" className={`${questionStyles.topicFilterChip} ${!selected ? questionStyles.topicFilterChipActive : ''}`} aria-pressed={!selected} onClick={() => setSelected(false)}>All</button>
      <button type="button" className={`${questionStyles.topicFilterChip} ${selected ? questionStyles.topicFilterChipActive : ''}`} aria-pressed={selected} onClick={() => setSelected(!selected)}>Aliasing</button>
    </div>
    <p aria-live="polite">{selected ? 'Showing questions tagged Aliasing.' : 'Showing all topics.'}</p>
  </figure>;
}

export function EditingExample({ inline }: { inline: boolean }) {
  return <figure className="feature-example">
    <figcaption>{inline ? 'Example: editing a list reference slot' : 'Example: collection popup controls'}</figcaption>
    <div className="feature-comparison"><div className="feature-example-object"><b>id1 · list</b><span>index 0 → <mark>id2</mark></span></div><div className="feature-example-object"><b>id2 · int</b><span>5</span></div></div>
    <p>{inline ? <>Edit the highlighted ID to change the referenced object. <kbd>+</kbd> adds a slot; <kbd>Shift</kbd> + <kbd>Delete</kbd> removes the slot being edited.</> : <>Open the list’s editor, choose an ID for each entry, and use <b>Add Element</b> or the entry’s delete control.</>}</p>
  </figure>;
}

export function LayoutExample() {
  const [paletteCollapsed, setPaletteCollapsed] = useState(false);
  const [questionCollapsed, setQuestionCollapsed] = useState(false);
  return <figure className="feature-example">
    <figcaption>Try collapsing the panels — preview only</figcaption>
    <button type="button" className="feature-layout-preview-toggle" aria-pressed={paletteCollapsed} onClick={() => setPaletteCollapsed(!paletteCollapsed)}>{paletteCollapsed ? "Expand palette in example" : "Collapse palette in example"}</button>
    <button type="button" className="feature-layout-preview-toggle" aria-pressed={questionCollapsed} onClick={() => setQuestionCollapsed(!questionCollapsed)}>{questionCollapsed ? "Expand question & feedback in example" : "Collapse question & feedback in example"}</button>
    <div className={`feature-layout-collapsed ${paletteCollapsed ? "feature-layout-both-collapsed" : ""} ${questionCollapsed ? "" : "feature-layout-question-open"}`} role="img" aria-label={`Palette ${paletteCollapsed ? "collapsed to a vertical rail" : "open above Canvas Controls"}. Question and feedback ${questionCollapsed ? "collapsed to a bottom bar" : "open side by side below the canvas"}. Call stack remains inside the canvas.`}>
      {paletteCollapsed ? <div className="layout-palette-rail"><span>›</span><span>Palette</span><span aria-hidden="true">↶<br/>↷</span></div> : <div className="layout-left-stack"><span>Palette</span><span>Canvas Controls</span></div>}
      <div className="layout-expanded-canvas"><span>Call stack</span><span>{questionCollapsed ? (paletteCollapsed ? "Canvas expands in both directions" : "Canvas expands vertically") : (paletteCollapsed ? "Canvas expands horizontally" : "Canvas")}</span></div>
      {questionCollapsed ? <div className="layout-bottom-rail">⌃ &nbsp; Question &amp; feedback &nbsp; <kbd>]</kbd></div> : <div className="layout-open-questions"><span>Question</span><span>Feedback</span></div>}
    </div>
    <p><b>Bottom panel collapsed:</b> the canvas grows taller; the palette can stay open or collapse independently. Click the thin <b>Question &amp; feedback</b> bar at the bottom, or press <kbd>]</kbd>, to reopen it.</p>
    <p><b>Side panels collapsed:</b> the palette leaves a vertical rail on the left; a right-positioned question panel leaves one on the right. Click the rail’s arrow to reopen. The collapsed palette rail keeps Undo/Redo at its bottom. The call stack remains inside the canvas. Collapsing hides the panel without clearing your work; this example only changes its own preview.</p>
  </figure>;
}

export function ShortcutReference({ inline }: { inline: boolean }) {
  return <dl className="feature-shortcuts">
    <dt>Panels</dt><dd><kbd>[</kbd> palette · <kbd>]</kbd> question and feedback</dd>
    <dt>History</dt><dd><kbd>⌘/Ctrl</kbd> + <kbd>Z</kbd> undo · <kbd>Shift</kbd> + <kbd>⌘/Ctrl</kbd> + <kbd>Z</kbd> redo (also <kbd>Ctrl</kbd> + <kbd>Y</kbd>)</dd>
    <dt>Dialogs</dt><dd><kbd>Esc</kbd> closes Help or a dialog and returns focus to its opener.</dd>
    {inline && <><dt>Canvas</dt><dd><kbd>Tab</kbd> / <kbd>Shift+Tab</kbd> next/previous box · <kbd>Enter</kbd> / <kbd>F2</kbd> edit · <kbd>N</kbd> object picker · <kbd>Delete</kbd> / <kbd>Backspace</kbd> delete selected box.</dd>
    <dt>Move</dt><dd>Arrow keys: 10px · <kbd>Shift</kbd> + arrow: 50px · Grid: one cell, swapping with its neighbour. Frames remain in the call stack.</dd></>}
  </dl>;
}
