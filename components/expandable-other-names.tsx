"use client";

import { useEffect, useRef, useState } from "react";

export function ExpandableOtherNames({ value }: { value: string }) {
  const textRef = useRef<HTMLSpanElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);

  useEffect(() => {
    const text = textRef.current;
    if (!text || expanded) return;

    const measure = () =>
      setHasOverflow(text.scrollHeight > text.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(text);
    return () => observer.disconnect();
  }, [expanded, value]);

  return (
    <span className="detail-hero__other-names">
      <span
        className={`detail-hero__other-names-text${expanded ? " is-expanded" : ""}`}
        ref={textRef}
      >
        {value}
      </span>
      {hasOverflow ? (
        <button
          aria-expanded={expanded}
          className="detail-hero__other-names-toggle"
          onClick={() => setExpanded((current) => !current)}
          type="button"
        >
          Show {expanded ? "less" : "more"}
        </button>
      ) : null}
    </span>
  );
}
