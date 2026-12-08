import { useId } from "react";
import HelpIcon from "../../shared/components/HelpIcon";
import styles from "./ModeSelector.module.css";

interface ModeSelectorProps {
  practice: boolean;
  onSelect: (practice: boolean) => void;
  lockedReason?: string;
}

/** In-flow workspace control, independent of the palette and question layout. */
export default function ModeSelector({ practice, onSelect, lockedReason }: ModeSelectorProps) {
  const descriptionId = useId();
  return (
    <div className={styles.header}>
      <div className={styles.buttons} role="group" aria-label="Workspace mode" aria-describedby={descriptionId}>
        <button type="button" aria-pressed={practice} disabled={!!lockedReason}
          onClick={() => { if (!practice) onSelect(true); }}>Practice Mode</button>
        <button type="button" aria-pressed={!practice} disabled={!!lockedReason}
          onClick={() => { if (practice) onSelect(false); }}>Test Mode</button>
      </div>
      <span id={descriptionId} className={styles.description}>
        {lockedReason || (practice
          ? "Question-specific boxes and automatic object IDs."
          : "Full palette. Choose object IDs yourself.")}
      </span>
      <div className={styles.help}>
        <HelpIcon
          title="Practice / Test Mode"
          text="Practice Mode offers question-specific boxes and automatic object IDs; Test Mode gives you the full palette and lets you choose IDs yourself. Switching modes clears the canvas, undo history, and the current question’s saved diagram, so download your work first if you want to keep it."
        />
      </div>
    </div>
  );
}
