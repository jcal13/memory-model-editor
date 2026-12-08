import { uiScale } from "../shared/uiScale";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CanvasElement } from "../shared/types";
import { hasAssignment } from "./tutorialModel";
import { isTutorial, startTutorial, workspaceStorage } from "./tutorialStorage";
import { lessonTarget, targetBounds, placeCard } from "./tutorialTargets";
import { assignmentRepair } from "./tutorialRepair";
import HelpTabs from "./HelpTabs";
import { questionTypes } from "../informationTabs/questionTab/utils/questionLinks";
import { inlineEditingEnabled } from "../inlineEditing/enabled";
import { setGuideToggle } from "./guideToggle";
import "./tutorial.css";

// Beamer+ pattern: declarative steps, measured targets, and a transparent spotlight.
const steps = [
  { title: "Build your first memory model", body: "This demo uses Practice Question 1, with the same tools, Submit button, and feedback you’ll use in practice. Your tutorial work is saved separately. Follow the guide or hide it to explore.", target: "" },
  { title: "Add an integer object", body: "Drag the int box from the palette onto the middle canvas. An integer box represents an object in memory.", target: '[aria-label="Draggable int box"]' },
  { title: "Create the value for a = 5", body: "Click an integer object and set its value to 5 in the editor. Changes save automatically. Object IDs can differ: the value belongs inside the object.", target: "" },
  { title: "Connect a to the object with value 5", body: "Click the __main__ frame in the call stack. Choose Add Variable, enter a, then click its ID selector and choose the object containing 5.", target: '[data-canvas-kind="function"]' },
  { title: "Build b = 4", body: "Drag another int onto the canvas and change its value to 4. In __main__, add variable b and select the ID of the object containing 4. Keep the object containing 5 for a.", target: "" },
  { title: "Build c = 6", body: "Add an integer object containing 6. Add c to __main__ and reference that object’s ID. Keep a pointing to 5 and b pointing to 4.", target: "" },
  { title: "Submit and read the feedback", body: "Click Submit to check your model. If you followed the previous steps, your model should pass. We’ll look at the result in the Feedback panel next.", target: '[data-tour="submit"]' },
  { title: "You’ve built your first model", body: "You added objects, edited values, connected references, and checked your answer. Finish closes the guide and leaves you here to explore. Show guide and Exit demo stay at the top of the question panel, and Help is the ? in the bottom-right corner. Exit demo returns to your regular workspace.", target: "" },
];

/** How to do a repair step by editing directly on the canvas. */
export function inlineHint(step: number, elements: CanvasElement[]): string {
  if (step < 2 || step > 5) return "";
  const repair = assignmentRepair(step, elements);
  if (/already points/.test(repair.text) || /Restore the __main__/.test(repair.text)) return "";
  if (repair.reference) {
    // The variable exists already: only its ID needs changing, not a new row.
    if (/existing variable/.test(repair.text))
      return "Tip: click the variable's ID slot in __main__ (or press Enter, then Tab), type the ID, and press Enter. Dragging from the slot onto the object works too.";
    // Teach typing the ID first, then offer dragging as the alternative.
    if (step === 4)
      return "Tip: __main__ is selected, so press + (or hover it and click the + at its bottom), type b, press Enter, then type the ID. Or, instead of typing the ID, drag from the empty id_ slot onto the object.";
    if (step === 5)
      return "Tip: this time try dragging: add c with + (__main__ is selected), press Enter, then drag from its empty id_ slot onto the object containing 6. Typing the ID works too.";
    return "Tip: __main__ is selected, so press + (or hover it and click the + at its bottom), type the name, press Enter, then type the ID. Click an ID to change it.";
  }
  if (repair.target) return "Tip: click the value inside the object, type, and press Enter.";
  return "Tip: drag an int from the palette (or press N, then I), type its value, and press Enter.";
}

export function nextAction(elements: CanvasElement[], correct: boolean) {
  const integers = elements.filter(e => !e.invalidated && e.kind.name === "primitive" && e.kind.type === "int");
  if (!integers.length) return 1;
  if (!integers.some(e => e.kind.name === "primitive" && e.kind.value.trim() !== "" && Number(e.kind.value) === 5)) return 2;
  if (!hasAssignment(elements, "a", 5)) return 3;
  if (!hasAssignment(elements, "b", 4)) return 4;
  if (!hasAssignment(elements, "c", 6)) return 5;
  return correct ? 7 : 6;
}

export default function Tutorial({ elements, correct, submissionFailed = false, demoActive = isTutorial(), mainFrameLabel }: { elements: CanvasElement[]; correct: boolean; submissionFailed?: boolean; demoActive?: boolean; /** How the main frame is labelled on screen, e.g. "the Global frame" in Python Tutor style. */ mainFrameLabel?: string }) {
  const active = demoActive;
  const action = nextAction(elements, correct);
  const [step, setStep] = useState(() => active && workspaceStorage.getItem("started") === "true" ? Math.min(action, 6) : 0);
  const [guidance, setGuidance] = useState(() => active && workspaceStorage.getItem("guidance") !== "hidden");
  const [help, setHelp] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    // Let direct links show their question or loading error without a welcome overlay.
    return !isTutorial() && !questionTypes.some(type => params.has(type));
  });
  const [interacting, setInteracting] = useState(false);
  const [draggingBox, setDraggingBox] = useState(false);
  const [rect, setRect] = useState<{left: number; top: number; width: number; height: number} | null>(null);
  const [position, setPosition] = useState({left: 24, top: 24});
  const [editingId, setEditingId] = useState<number | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const helpCard = useRef<HTMLDivElement>(null);
  const previousAction = useRef(action);
  const showingFeedback = step === 6 && (submissionFailed || correct);
  const current = showingFeedback
    ? { ...steps[step], title: correct ? "Congratulations! Your model passed!" : "Check your feedback" }
    : steps[step];
  const hasInteger = elements.some(e => !e.invalidated && e.kind.name === "primitive" && e.kind.type === "int");
  const instruction = showingFeedback
    ? correct
      ? "The Feedback panel confirms your answer is correct. Click Next to finish the tutorial."
      : "The Feedback panel shows issues to fix. Use it to adjust your model, then click Submit again. If you added anything while exploring, the feedback will help you check it. Next unlocks when your answer passes."
    : step === 1 && hasInteger
    ? "You already added an integer object to the canvas. This step is complete; you do not need to drag another box. Click Next to review setting its value."
    : step >= 2 && step <= 5
    ? [assignmentRepair(step, elements).text, inlineEditingEnabled() ? inlineHint(step, elements) : ""].filter(Boolean).join(" ")
    : step === 1 && inlineEditingEnabled()
    ? "Drag the int box from the palette onto the middle canvas, or press N and then I to add one from the keyboard. An integer box represents an object in memory."
    : current.body;
  const shownInstruction = mainFrameLabel
    ? instruction.replace(/the __main__ frame/g, mainFrameLabel).replace(/__main__/g, mainFrameLabel)
    : instruction;
  const editing = elements.find(e => e.boxId === editingId);
  const context = editing?.kind.name === "primitive"
    ? `You are editing object ID ${editing.id}, currently containing ${editing.kind.value}. ${Number(editing.kind.value) === 4 ? "Keep this value for b." : Number(editing.kind.value) === 5 ? "Keep this value for a." : Number(editing.kind.value) === 6 ? "Keep this value for c." : "Set its value for the assignment you are building."}`
    : null;
  const showGuide = useCallback((visible: boolean) => { setGuidance(visible); if (active) workspaceStorage.setItem("guidance", visible ? "shown" : "hidden"); }, [active]);
  // The Show/Hide guide button lives in the question panel header (next to
  // "Exit demo"), so the corner only holds the round Help button.
  useEffect(() => {
    if (!active || !isTutorial()) { setGuideToggle(null); return; }
    setGuideToggle({ visible: guidance, toggle: () => showGuide(!guidance) });
    return () => setGuideToggle(null);
  }, [active, guidance, showGuide]);
  // When the task becomes "add the variable", put keyboard focus on __main__
  // (which selects it), so "+" adds the row straight away. Only on that change,
  // and never while the student is typing in a field.
  const mainFrame = elements.find(e => e.kind.name === "function" && e.kind.functionName === "__main__");
  const addingVariable = active && guidance && !help && !showingFeedback && inlineEditingEnabled()
    && (step === 3 || ((step === 4 || step === 5) && assignmentRepair(step, elements).reference));
  const mainBoxId = mainFrame?.boxId;
  useEffect(() => {
    if (!addingVariable || mainBoxId === undefined) return;
    const timer = window.setTimeout(() => {
      const busy = document.activeElement?.closest?.("input, textarea, select, [contenteditable='true'], [role='dialog']");
      if (busy) return;
      const frame = document.querySelector<SVGGElement>(`g[data-canvas-box-id="${mainBoxId}"]`);
      if (!frame) return;
      frame.setAttribute("tabindex", "0");
      frame.focus({ preventScroll: true });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [addingVariable, step, mainBoxId]);
  // Hidden guidance preserves its exact lesson, even if students explore meanwhile.
  // Back remains usable until another task is completed or undone.
  useEffect(() => {
    if (guidance && action !== previousAction.current && step !== 0) setStep(Math.min(action, 6));
    previousAction.current = action;
  }, [action, step, guidance]);
  useEffect(() => {
    if (active && step > 0) workspaceStorage.setItem("started", "true");
  }, [active, step]);
  useEffect(() => {
    if (!active) {
      setInteracting(false);
      setDraggingBox(false);
      return;
    }
    let dragging = false;
    const dragStart = () => { dragging = true; setInteracting(true); setDraggingBox(true); };
    const dragEnd = () => { dragging = false; setInteracting(false); setDraggingBox(false); };
    const down = (event: PointerEvent) => {
      if (event.target instanceof Element && !event.target.closest('.tutorial-card, .tutorial-dock, .tutorial-help')) setInteracting(true);
    };
    const up = () => { if (!dragging) setInteracting(false); };
    document.addEventListener("dragstart", dragStart, true);
    document.addEventListener("dragend", dragEnd, true);
    document.addEventListener("drop", dragEnd, true);
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointerup", up, true);
    document.addEventListener("pointercancel", up, true);
    window.addEventListener("blur", up);
    return () => {
      document.removeEventListener("dragstart", dragStart, true);
      document.removeEventListener("dragend", dragEnd, true);
      document.removeEventListener("drop", dragEnd, true);
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointerup", up, true);
      document.removeEventListener("pointercancel", up, true);
      window.removeEventListener("blur", up);
    };
  }, [active]);
  useEffect(() => {
    if (!help) return;
    const previous = document.activeElement as HTMLElement | null;
    const panel = helpCard.current;
    panel?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); event.stopImmediatePropagation(); setHelp(false); }
      if (event.key === "Tab" && panel) {
        const buttons = Array.from(panel.querySelectorAll<HTMLButtonElement>('button:not(:disabled):not([tabindex="-1"])')).filter(button => !button.closest("[hidden]"));
        const first = buttons[0], last = buttons[buttons.length - 1];
        if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || document.activeElement === panel)) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener("keydown", key, true);
    return () => { document.removeEventListener("keydown", key, true); previous?.focus(); };
  }, [help]);
  useEffect(() => {
    if (!active || !guidance || help) return;
    let raf = 0;
    const update = () => {
      const target = showingFeedback ? document.querySelector('[data-tour="feedback"]') : lessonTarget(step, elements);
      setEditingId(target?.getAttribute("data-tour") === "box-editor" ? Number(target.getAttribute("data-box-id")) : null);
      const layoutBounds = (el: Element) => { const b = targetBounds(el), s = uiScale(); return new DOMRect(b.x/s, b.y/s, b.width/s, b.height/s); };
      const r = target ? layoutBounds(target) : undefined;
      const box = r && r.width && r.height ? {left:r.left-4, top:r.top-4, width:r.width+8, height:r.height+8} : null;
      setRect(old => JSON.stringify(old) === JSON.stringify(box) ? old : box);
      const w = card.current?.offsetWidth || 320, h = card.current?.offsetHeight || 300;
      const obstacles = Array.from(document.querySelectorAll('[data-tour="box-editor"], [data-tour="reference-picker"], [data-tour="feedback"], [data-canvas-box-id]')).map(layoutBounds);
      const pos = placeCard(r, w, h, window.innerWidth / uiScale(), window.innerHeight / uiScale(), obstacles);
      setPosition(old => old.left===pos.left && old.top===pos.top ? old : pos);
    };
    const schedule = () => { cancelAnimationFrame(raf); raf=requestAnimationFrame(update); };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") showGuide(false); };
    const observer = new MutationObserver(schedule);
    observer.observe(document.body,{childList:true,subtree:true,attributes:true});
    const resize = new ResizeObserver(schedule); resize.observe(document.body);
    if (card.current) resize.observe(card.current);
    document.addEventListener("keydown",key);
    window.addEventListener("resize",schedule); window.addEventListener("scroll",schedule,true);
    schedule();
    return () => { cancelAnimationFrame(raf); observer.disconnect(); resize.disconnect(); document.removeEventListener("keydown",key); window.removeEventListener("resize",schedule); window.removeEventListener("scroll",schedule,true); };
  }, [active,guidance,help,step,elements,showGuide,draggingBox,showingFeedback]);

  return createPortal(<>
    <div className="tutorial-dock">
      <button className="tutorial-help-button" aria-label="Help and guide" title="Help and guide" onClick={() => setHelp(true)}><span aria-hidden="true" className="tutorial-help-mark">?</span><span>Help &amp; Guide</span></button>
    </div>
    {active && guidance && !help && <div className="tutorial-layer">
      {!draggingBox && (rect ? <div className="tutorial-spotlight" style={rect}/> : (step === 0 || step === 7) ? <div className="tutorial-dim"/> : null)}
      <div ref={card} className="tutorial-card" style={{...position, pointerEvents: interacting ? "none" : "auto", opacity: draggingBox ? 0 : 1}} role="dialog" aria-label={current.title}>
        <div className="tutorial-heading"><span>Step {step+1} of {steps.length}</span></div>
        <h2>{current.title}</h2><p>{shownInstruction}</p>
        {context && step > 0 && step < 7 && <p className="tutorial-note" role="status">{context}</p>}
        <div className="tutorial-actions"><button disabled={step===0} onClick={() => setStep(s=>s-1)}>Back</button><button className="tutorial-primary" disabled={step > 0 && step >= action && step < 7} onClick={() => { if (step===7) showGuide(false); else setStep(Math.min(step+1,7)); }}>{step===7 ? "Finish" : "Next"}</button></div>
      </div>
    </div>}
    {help && <div className="tutorial-help-backdrop" onClick={event => { if (event.target === event.currentTarget) setHelp(false); }}>
      <div className="tutorial-help-shell">
      <div className="tutorial-help" ref={helpCard} role="dialog" aria-modal="true" aria-labelledby="memory-help-title" tabIndex={-1}>
        <div className="tutorial-heading"><h1 id="memory-help-title">Help &amp; Guide</h1><button aria-label="Close help" onClick={() => setHelp(false)}>×</button></div>
        <HelpTabs onStart={startTutorial} />
        <button onClick={()=>setHelp(false)}>Done</button>
      </div>
      </div>
    </div>}
  </>, document.body);
}
