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
          type="button"
          className={view === "grid" ? "is-active" : ""}
          aria-pressed={view === "grid"}
          onClick={() => setView("grid")}
        >
          Grid
        </button>
        <button
          type="button"
          className={view === "list" ? "is-active" : ""}
          aria-pressed={view === "list"}
          onClick={() => setView("list")}
        >
          List
        </button>
      </div>
      <div className={`profile-view profile-view--${view}`}>{children}</div>
    </>
  );
}
