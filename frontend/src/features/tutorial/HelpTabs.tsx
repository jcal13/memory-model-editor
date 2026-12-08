import { useId, useRef, useState } from "react";
import HelpContent from "./HelpContent";
import FeatureGuide from "./FeatureGuide";

/** Keep the original Getting Started content intact behind the default tab. */
export default function HelpTabs({ onStart }: { onStart: () => void }) {
  const [active, setActive] = useState(0);
  const id = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const labels = ["Getting Started", "Feature Guide"];
  return <>
    <div className="help-tabs" role="tablist" aria-label="Help sections">
      {labels.map((label, index) => <button key={label} type="button" role="tab"
        id={`${id}-tab-${index}`} aria-controls={`${id}-panel-${index}`}
        aria-selected={active === index} tabIndex={active === index ? 0 : -1}
        ref={el => { tabs.current[index] = el; }}
        onClick={() => setActive(index)}
        onKeyDown={event => {
          let next: number;
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") next = 1 - index;
          else if (event.key === "Home") next = 0;
          else if (event.key === "End") next = 1;
          else return;
          event.preventDefault();
          setActive(next);
          tabs.current[next]?.focus();
        }}>{label}</button>)}
    </div>
    {labels.map((label, index) => <div key={label} role="tabpanel"
      id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`} hidden={active !== index}>
      {active === index && (index === 0 ? <HelpContent onStart={onStart}/> : <FeatureGuide/>)}
    </div>)}
  </>;
}
