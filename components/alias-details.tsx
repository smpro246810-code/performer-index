"use client";

import { useState } from "react";

export function AliasDetails({
  name,
  aliases,
}: {
  name: string;
  aliases: string[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = "profile-alias-details";
  const shortAliases = aliases.map((alias) =>
    (alias.split(/\s+-\s+/, 1)[0]?.trim() ?? alias).replace(
      /\s*\([^)]*\)\s*$/,
      "",
    ),
  );

  return (
    <div className="detail-hero__alias-details">
      <p className="detail-hero__aliases">
        <span className="detail-hero__aliases-label">Also known as: </span>
        <span className="detail-hero__aliases-values">
          {shortAliases.join(" - ")}
        </span>
        <button
          aria-controls={panelId}
          aria-expanded={isOpen}
          aria-label={`${isOpen ? "Hide" : "Show"} full alias list`}
          className="detail-hero__aliases-toggle"
          onClick={() => setIsOpen((open) => !open)}
          type="button"
        >
          i
        </button>
      </p>
      {isOpen ? (
        <section
          aria-label={`${name} alias list`}
          className="detail-hero__alias-panel"
          id={panelId}
        >
          <h2>{name} alias list</h2>
          <ul>
            {aliases.map((alias, index) => (
              <li key={`${alias}-${index}`}>{alias}</li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
