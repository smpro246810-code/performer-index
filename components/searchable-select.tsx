"use client";

import { useEffect, useId, useRef, useState } from "react";

type SearchableSelectProps = {
  id: string;
  label: string;
  value: string;
  options: readonly string[];
  placeholder: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  onChange: (value: string) => void;
};

export function SearchableSelect({
  id,
  label,
  value,
  options,
  placeholder,
  searchPlaceholder = "Search options...",
  disabled = false,
  invalid = false,
  describedBy,
  onChange,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const filteredOptions = options.filter((option) =>
    option.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
  );

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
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
  }, [open]);

  function choose(option: string) {
    onChange(option);
    setOpen(false);
    setSearch("");
  }

  return (
    <div
      className="multi-select-combobox scene-searchable-select"
      ref={rootRef}
    >
      <div
        className={`multi-select-combobox__control${invalid ? " is-invalid" : ""}`}
      >
        <button
          id={id}
          aria-controls={listId}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={label}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className="multi-select-combobox__trigger"
          disabled={disabled}
          type="button"
          onClick={() => setOpen((current) => !current)}
        >
          {value || (
            <span className="multi-select-combobox__placeholder">
              {placeholder}
            </span>
          )}
        </button>
        {value ? (
          <button
            aria-label={`Clear ${label}`}
            className="multi-select-combobox__clear-icon"
            type="button"
            onClick={() => choose("")}
          >
            <svg aria-hidden="true" viewBox="0 0 12 12">
              <path d="m3 3 6 6M9 3 3 9" />
            </svg>
          </button>
        ) : null}
        <button
          aria-label={`${open ? "Close" : "Open"} ${label} options`}
          aria-expanded={open}
          className="multi-select-combobox__toggle"
          disabled={disabled}
          type="button"
          onClick={() => setOpen((current) => !current)}
        >
          <svg aria-hidden="true" viewBox="0 0 12 12">
            <path d="m3 4.5 3 3 3-3" />
          </svg>
        </button>
      </div>
      {open && !disabled ? (
        <div className="multi-select-combobox__popover">
          <label className="multi-select-combobox__search">
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 5 5" />
            </svg>
            <span className="sr-only">Search {label} options</span>
            <input
              ref={searchRef}
              type="search"
              value={search}
              placeholder={searchPlaceholder}
              onChange={(event) => setSearch(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setOpen(false);
                  setSearch("");
                } else if (
                  event.key === "Enter" &&
                  filteredOptions.length > 0
                ) {
                  event.preventDefault();
                  choose(filteredOptions[0]);
                }
              }}
            />
          </label>
          <div
            className="multi-select-combobox__options"
            id={listId}
            role="listbox"
            aria-label={label}
          >
            {filteredOptions.length ? (
              filteredOptions.map((option) => (
                <button
                  aria-selected={option === value}
                  className="multi-select-combobox__option"
                  key={option}
                  role="option"
                  type="button"
                  onClick={() => choose(option)}
                >
                  <span
                    className="scene-searchable-select__check"
                    aria-hidden="true"
                  >
                    {option === value ? "✓" : ""}
                  </span>
                  <span>{option}</span>
                </button>
              ))
            ) : (
              <p className="multi-select-combobox__empty">No options found.</p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
