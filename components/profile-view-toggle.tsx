"use client";

import { useState, type ReactNode } from "react";

type ViewMode = "grid" | "list";

export function ProfileViewToggle({ children }: { children: ReactNode }) {
  const [view, setView] = useState<ViewMode>("grid");

  return (
    <>
      <div
        className="profile-view-toggle"
        role="group"
        aria-label="Profile view"
      >
        <button
          aria-label="Grid view"
          type="button"
          className={view === "grid" ? "is-active" : ""}
          aria-pressed={view === "grid"}
          onClick={() => setView("grid")}
        >
          <svg aria-hidden="true" viewBox="0 0 16 16">
            <rect x="2" y="2" width="5" height="5" rx="0.7" />
            <rect x="9" y="2" width="5" height="5" rx="0.7" />
            <rect x="2" y="9" width="5" height="5" rx="0.7" />
            <rect x="9" y="9" width="5" height="5" rx="0.7" />
          </svg>
        </button>
        <button
          aria-label="List view"
          type="button"
          className={view === "list" ? "is-active" : ""}
          aria-pressed={view === "list"}
          onClick={() => setView("list")}
        >
          <svg aria-hidden="true" viewBox="0 0 16 16">
            <path d="M2.5 3.5h1M6 3.5h7.5M2.5 8h1M6 8h7.5M2.5 12.5h1M6 12.5h7.5" />
          </svg>
        </button>
      </div>
      <div className={`profile-view profile-view--${view}`}>{children}</div>
    </>
  );
}
