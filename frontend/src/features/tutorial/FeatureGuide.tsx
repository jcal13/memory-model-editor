import { ReactNode, useId, useState } from "react";
import { CheckpointExample, FeedbackExample, FilterExample, EditingExample, LayoutExample, ShortcutReference } from "./GuideExamples";
import { inlineEditingEnabled } from "../inlineEditing/enabled";

function TopicIcon({ kind }: { kind: "mode" | "check" | "feedback" | "book" | "download" | "link" | "edit" | "layout" | "keys" }) {
  const paths: Record<typeof kind, ReactNode> = {
    mode: <><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M12 5v14M6 12h3m6 0h3"/></>,
    check: <><circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/></>,
    feedback: <><path d="M4 4h16v12H9l-5 4V4Z"/><path d="M8 8h8m-8 4h5"/></>,
    book: <><path d="M3 4h6a4 4 0 0 1 3 2 4 4 0 0 1 3-2h6v15h-6a4 4 0 0 0-3 2 4 4 0 0 0-3-2H3Z"/><path d="M12 6v15"/></>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></>,
    link: <><circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><rect x="16" y="9" width="5" height="6" rx="1"/><path d="m7 6 9 6-9 6"/></>,
    edit: <><path d="m4 16-1 5 5-1L21 7l-4-4L4 16Zm10-10 4 4"/></>,
    layout: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m0-6h12"/></>,
    keys: <><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h1m3 0h1m3 0h1m3 0h2M5 13h1m3 0h1m3 0h1m3 0h2M7 16h10"/></>,
  };
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[kind]}</svg>;
}

function Topic({ title, subtitle, icon, children }: {
  title: string; subtitle: string; icon: Parameters<typeof TopicIcon>[0]["kind"]; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return <section className="feature-topic">
    <h2><button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
      <span className="feature-icon"><TopicIcon kind={icon}/></span>
      <span className="feature-topic-copy"><strong>{title}</strong><span>{subtitle}</span></span>
      <span className="feature-chevron" aria-hidden="true">{open ? "−" : "+"}</span>
    </button></h2>
    <div id={id} className="feature-topic-body" hidden={!open}>{children}</div>
  </section>;
}

export default function FeatureGuide() {
  const inline = inlineEditingEnabled();
  return <div className="feature-guide">
    <p className="feature-intro">Pick a topic when you need it. Open more than one to compare.</p>
    <Topic title="Practice & Test Mode" subtitle="Choose how much help you get" icon="mode">
      <div className="feature-comparison">
        <p><b>Practice — assisted construction</b><br/>Question-specific boxes, automatic object IDs and suggested class/function names.</p>
        <p><b>Test — independent construction</b><br/>The full available palette. Choose object IDs and manage names yourself.</p>
      </div>
      <p>Use <b>Canvas Controls → Settings → Practice/Test switch</b> to switch modes (on means Practice; off means Test).</p>
      <p>Modes control construction aids; <b>Practice Questions</b> and <b>Test Questions</b> are separate question-bank categories. Without a question, Practice has no question-specific palette filter.</p>
      <p>Switching modes clears the canvas, undo history and the selected question’s saved diagram, then returns to the question bank. Download first to keep your work. The tutorial and experiment questions stay in Practice Mode.</p>
    </Topic>
    <Topic title="Check Line & Submit" subtitle="Check a checkpoint or your complete answer" icon="check">
      <ol><li>Click a highlighted line number to select a checkpoint; this does not submit your answer. Click it again to deselect it.</li><li>If iter: buttons appear, choose the loop iteration. The check line button appears only when the required line and iteration are selected. Build that checkpoint’s memory state, then press it.</li><li>Read the feedback and revise. A correct check selects the next available checkpoint; it does not build the next diagram for you.</li></ol>
      <p>Use checkpoints in order to find where your model first goes wrong. Use <b>Submit</b> to check the complete answer requested by the question. Check Line is only available where the question supplies checkpoints.</p>
      <CheckpointExample/>
    </Topic>
    <Topic title="Understanding feedback" subtitle="Find the objects behind an error" icon="feedback">
      <p>After checking or submitting, read the <b>Feedback</b> panel alongside the question. Hover over an error, or Tab to focus it, to highlight related objects on the canvas when available.</p>
      <p>Use the message’s object, variable or field details to revise your diagram, then check again. One underlying mistake can produce several messages. A missing object may have nothing on the canvas to highlight; use the message to add or reconnect it.</p>
      <p><b>Unreachable</b> means an object cannot be reached from a frame variable, including through other objects. Check for a missing reference or an extra object. A <b>free-floating</b> object has no such path; some expected answers include these, so follow the specific feedback rather than deleting every unconnected box.</p>
      <FeedbackExample/>
    </Topic>
    <Topic title="Finding questions" subtitle="Browse categories and filter by topic" icon="book">
      <p>Choose a category in the question bank, then select a question. Practice, Test, CSC148 Prep, Experiment and Study organize different sets; Step-by-Step has its own guided workflow. A category is not a workspace mode.</p>
      <p>Where topic chips appear, select one to filter the list. Click it again, or choose <b>All</b>, to clear the filter. Use <b>Back</b> to return to the list, and again to return to categories. Question tiles track unattempted, attempted and completed states; Study exercises use task labels and restore their starting diagrams when reopened.</p>
      <FilterExample/>
    </Topic>
    <Topic title="Downloading your work" subtitle="Save an image or structured model data" icon="download">
      <p>Open the palette if collapsed, then choose <b>Canvas Controls → Actions → Download</b>, then choose <b>Download PNG</b> or <b>Download JSON</b>. Files are named <code>canvas-snapshot.png</code> and <code>canvas-data.json</code>.</p>
      <div className="feature-comparison"><p><b>PNG · image</b><br/>Your diagram on a white background, ready to view or share.</p><p><b>JSON · data</b><br/>Structured memory model data, not a complete workspace backup or session restore.</p></div>
      <p>Download before clearing work you want to keep. Exporting does not submit your answer.</p>
    </Topic>
    <Topic title="Objects, IDs & references" subtitle="Understand identity, arrows and aliasing" icon="link">
      <p>An <b>ID</b> identifies an object; its <b>value</b> is what the object contains. Variables refer to objects by ID. Two variables sharing one ID refer to the same object—this is <b>aliasing</b>. Two separate boxes with equal values are still distinct objects; aliasing needs one shared target, not duplicate IDs on two boxes.</p>
      <pre className="feature-code"><code>{"a = []\nb = a"}</code></pre>
      <div className="feature-alias" role="img" aria-label="Variables a and b both reference object ID 1, one empty list.">
        <span aria-hidden="true"><code>a ↘</code><br/><code>b ↗</code></span><span aria-hidden="true" className="feature-alias-object"><b>id1 · list</b><code>[]</code></span>
      </div>
      <p><b>Reassignment</b> changes a reference: after <code>a = []</code> again, a points to a new list while b keeps the old one. <b>Mutation</b> changes the existing object: starting from the shared list above, <code>a.append(5)</code> changes the one list seen through both names.</p>
      <p>Turn on <b>Reference Arrows</b> in Canvas Controls → Settings to follow references in MemoryViz or Python Tutor style. MemoryViz keeps the IDs visible alongside arrows; Python Tutor draws pointers to referenced objects. Shared targets show aliasing; a loop can show an object referencing itself. Arrows do not change the model.</p>
    </Topic>
    <Topic title="Editing your model" subtitle="Change values, references and collection entries" icon="edit">
      {inline ? <>
        <p>Click an editable value, name, primitive type or ID to edit it.</p>
        <p><b>Object IDs:</b> Practice assigns an initial ID automatically. The inline editor lets you rename it to an unused positive whole number; it rejects duplicate IDs. Test also lets you clear an ID and allows duplicates while editing, which validation can report later.</p>
        <p><b>Saving:</b> <b>Enter</b> saves, <b>Tab</b> saves and moves to the next field, and <b>Esc</b> cancels. In suggestion lists, use ↑/↓ and Enter to choose. Suggestions include existing IDs, supported types, and available function/class names. Shift+Tab saves and moves to the previous field. If a suggestion is highlighted, the first Esc clears it; press Esc again to cancel. Clicking away also attempts to save the field. Correct any validation message before continuing.</p>
        <p>Select a frame, object or collection and press <b>+</b> to add a variable, attribute, element or pair. Edit its ID slot to reference an object, or drag from the slot onto that object. In Python Tutor style with Standalone Primitives off, type a primitive value such as 5 or "hi" directly; use id3, an ID suggestion or dragging to reference an object instead.</p>
        <p><b>Delete</b> removes the selected object. While editing a slot, <b>Shift+Delete</b> removes that slot (or Shift+⌘/Ctrl+Backspace). The main frame is protected.</p>
      </> : <>
        <p>Click a box to open its popup editor. Edit its value or name, and use the ID selector to choose a referenced object. Changes save automatically as you edit; closing the popup is not a cancel action. Use Undo to reverse a change. Available ID and name controls depend on the mode.</p>
        <p>Use <b>Add Variable</b> in a frame, or <b>Add Element / Add Pair</b> in a collection. Use the entry’s delete control to remove it; use <b>Remove Box</b> to delete an object where allowed. <b>Invalidate / Validate</b> marks a box inactive or active without deleting it (for example, a popped frame). The main frame is protected.</p>
      </>}
      <p>A reference ID selects an existing object, rather than copying its value. Changing a list entry’s reference and changing the referenced object’s value are different edits. After renaming an object ID, check references to its old ID; inline ID renaming does not automatically rewrite them.</p>
      <EditingExample inline={inline}/>
    </Topic>
    <Topic title="Workspace & layout" subtitle="Make room, arrange objects and adjust your view" icon="layout">
      <p><b>Panels:</b> <kbd>[</kbd> hides/shows the palette and Canvas Controls; <kbd>]</kbd> hides/shows question and feedback. You can also use the small chevron handles on the panel dividers. A collapsed bottom question panel becomes a thin horizontal Question & feedback bar; a collapsed side panel becomes a vertical rail. Click its bar or rail arrow to reopen. Drag a divider to resize an open panel.</p>
      <p><b>Question placement:</b> Canvas Controls → Settings → <b>Question at Bottom</b> is on by default: question and feedback sit side by side beneath the canvas. Drag the bar above them to change their height. Turn it off for a right-hand panel, with question above feedback; drag the vertical divider to change its width.</p>
      <p><b>Grid:</b> use Grid in the canvas’s top-right toolbar, or Settings → Grid Layout. Objects line up next to the call stack; dragged objects snap to cells and new objects fill the first empty cell.{inline && " Arrow keys move a focused object one cell and swap with its neighbour."}</p>
      <p><b>Zoom:</b> the canvas toolbar’s − / + changes diagram size (50–200%); its percentage button resets to 100%. Canvas Controls → View also has Canvas Zoom, <b>Editor Zoom</b> for popup editors, and <b>Question Zoom</b> for question text/code (75–150%).{inline && " Editor Zoom does not resize the inline fields on the canvas."}</p>
      <p><b>Revise or restart:</b> Undo/Redo reverses small edits. A question’s Reset reloads its starting diagram, clears its feedback and saved attempt, and returns to the first checkpoint. Study questions also restore their starting diagram when reopened. Actions → Clear clears the canvas and returns to the question bank. Read the confirmation first.</p>
      <p><b>Linked lists:</b> Settings → Linked List View shows a visualization below the workspace when a linked list is detected. Use its header arrow to collapse/expand it and drag the bar above it to resize. If no linked lists are detected, the panel says so.</p>
      <LayoutExample/>
      <p><b>Appearance:</b> Settings offers Dark Mode and Python Tutor Style. In Python Tutor style, Standalone Primitives chooses whether primitive values appear as separate boxes or inside their containers.</p>
    </Topic>
    <Topic title="Keyboard & accessibility" subtitle="Navigate without relying on a mouse" icon="keys">
      <p>Quick reference to the existing workspace shortcuts. On macOS use ⌘; on Windows/Linux use Ctrl. Workspace shortcuts are ignored while typing in a field; editing keys still work.</p>
      <ShortcutReference inline={inline}/>
      <p>Use <b>Canvas Controls → View → Text View</b> for a live text outline. Select a line to jump to its box. Screen readers can read the outline even when it is visually hidden. Tab to feedback errors for the same highlighting as hovering.</p>
      <p>In the palette, Tab to a box and press Enter or Space to add it without dragging. This works with either editing configuration. Edits, Undo/Redo and submission feedback are announced to screen readers.</p>
      {inline
        ? <p>On the canvas, Tab moves between boxes, arrow keys move objects, and Enter or F2 edits. <b>N</b> opens the object picker. Field-editing shortcuts are described under Editing your model.</p>
        : <p>Use Tab to reach controls and popup editor fields. Direct canvas keyboard navigation is not available with the current editing configuration.</p>}
      <p>Panel resizing and call-stack reordering currently require dragging.</p>
    </Topic>
  </div>;
}
