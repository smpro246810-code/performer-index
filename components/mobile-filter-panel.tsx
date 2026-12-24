"use client";

import { useEffect, useState, type ReactNode } from "react";

export function MobileFilterPanel({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  return (
    <div className={`mobile-filter-panel${open ? " is-open" : ""}`}>
      <button
        aria-controls="mobile-profile-filter-panel"
        aria-expanded={open}
        className="mobile-filter-panel__trigger"
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <span>Filters</span>
        <svg aria-hidden="true" viewBox="0 0 20 20">
          <path d="m5 7.5 5 5 5-5" />
        </svg>
      </button>
      <div
        className="mobile-filter-panel__content"
        id="mobile-profile-filter-panel"
        inert={!open}
        onResetCapture={() => setOpen(false)}
        onSubmitCapture={() => setOpen(false)}
      >
        <div className="mobile-filter-panel__inner">{children}</div>
      </div>
    </div>
  );
}
