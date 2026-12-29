"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { sceneTagFilterValue, type SceneTagOption } from "@/lib/scene-tags";

export function SceneTagFilter({
  options,
  defaultValue,
}: {
  options: SceneTagOption[];
  defaultValue: string[];
}) {
  const [selected, setSelected] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const groups = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const byCategory = new Map<string, SceneTagOption[]>();
    for (const option of options) {
      if (
        query &&
        !`${option.category} ${option.value}`
          .toLocaleLowerCase()
          .includes(query)
      )
        continue;
      const entries = byCategory.get(option.category) ?? [];
      entries.push(option);
      byCategory.set(option.category, entries);
    }
    return [...byCategory].sort(([first], [second]) =>
      first.localeCompare(second),
    );
  }, [options, search]);

  useEffect(() => {
    function closeOnOutsideClick(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      ) {
        setOpen(false);
        setSearch("");
      }
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, []);

  useEffect(() => {
    function resetSelection() {
      setSelected([]);
      setOpen(false);
      setSearch("");
    }
    const form = rootRef.current?.closest("form");
    form?.addEventListener("reset", resetSelection);
    return () => form?.removeEventListener("reset", resetSelection);
  }, []);

  const selectedOptions = selected.map((token) => {
    const option = options.find(
      (item) => sceneTagFilterValue(item.category, item.value) === token,
    );
    return {
      token,
      label: option ? `${option.category}: ${option.value}` : token,
    };
  });

  function toggle(token: string) {
    setSelected((current) =>
      current.includes(token)
        ? current.filter((item) => item !== token)
        : [...current, token],
    );
  }

  return (
    <div className="scene-tag-filter" ref={rootRef}>
      <button
        aria-expanded={open}
        aria-haspopup="dialog"
        className="scene-tag-filter__trigger"
        type="button"
        onClick={() => setOpen((current) => !current)}
      >
        {selected.length ? (
          <span>Tags ({selected.length} selected)</span>
        ) : (
          <span className="scene-tag-filter__placeholder">Select Tags</span>
        )}
        <svg
          aria-hidden="true"
          className="scene-tag-filter__chevron"
          viewBox="0 0 12 12"
        >
          <path d="m3 4.5 3 3 3-3" />
        </svg>
      </button>
      {selected.map((token) => (
        <input key={token} name="sceneTag" type="hidden" value={token} />
      ))}
      {selectedOptions.length ? (
        <div className="scene-tag-filter__selected" aria-label="Selected tags">
          {selectedOptions.map(({ token, label }) => (
            <button
              aria-label={`Remove ${label}`}
              className="scene-tag-filter__chip"
              key={token}
              type="button"
              onClick={() => toggle(token)}
            >
              {label} <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      ) : null}
      {open ? (
        <div
          className="scene-tag-filter__popover"
          role="dialog"
          aria-label="Filter scenes by tags"
        >
          <div className="scene-tag-filter__popover-header">
            <label className="scene-tag-filter__search">
              <span className="sr-only">Search tags</span>
              <input
                autoFocus
                type="search"
                value={search}
                placeholder="Search tags..."
                onChange={(event) => setSearch(event.currentTarget.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setOpen(false);
                    setSearch("");
                  }
                }}
              />
            </label>
            {selected.length ? (
              <button
                className="scene-tag-filter__clear"
                type="button"
                onClick={() => setSelected([])}
              >
                Clear selected
              </button>
            ) : null}
          </div>
          <div className="scene-tag-filter__groups">
            {groups.length ? (
              groups.map(([category, entries]) => (
                <section className="scene-tag-filter__group" key={category}>
                  <h4>{category}</h4>
                  <div className="scene-tag-filter__options">
                    {entries.map((option) => {
                      const token = sceneTagFilterValue(
                        option.category,
                        option.value,
                      );
                      const checked = selected.includes(token);
                      return (
                        <button
                          aria-pressed={checked}
                          className={`scene-tag-filter__option${checked ? " is-selected" : ""}`}
                          key={token}
                          type="button"
                          onClick={() => toggle(token)}
                        >
                          {option.value}
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))
            ) : (
              <p className="scene-tag-filter__empty">No matching tags.</p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
