"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

const mobileViewport = "(max-width: 700px)";

function subscribeToViewport(onChange: () => void) {
  const mediaQuery = window.matchMedia(mobileViewport);
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
}

function isMobileViewport() {
  return window.matchMedia(mobileViewport).matches;
}

function getServerViewport() {
  return false;
}

export function MobileFilterPanel({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const isMobile = useSyncExternalStore(
    subscribeToViewport,
    isMobileViewport,
    getServerViewport,
  );
  const expanded = !isMobile || open;

  useEffect(() => {
    if (!isMobile || !open) return;

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [isMobile, open]);

  return (
    <div className={`mobile-filter-panel${open ? " is-open" : ""}`}>
      <button
        aria-controls="mobile-profile-filter-panel"
        aria-expanded={expanded}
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
        inert={!expanded}
        onResetCapture={() => {
          if (isMobile) setOpen(false);
        }}
        onSubmitCapture={() => {
          if (isMobile) setOpen(false);
        }}
      >
        <div className="mobile-filter-panel__inner">{children}</div>
      </div>
    </div>
  );
}
