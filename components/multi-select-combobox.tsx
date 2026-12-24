"use client";

import { useEffect, useId, useRef, useState } from "react";
import { titleCaseValue } from "@/lib/format";

type MultiSelectComboboxProps = {
  label: string;
  name: string;
  options: readonly string[];
  placeholder: string;
  defaultValue: string[];
};

const maxVisibleSelections = 2;

export function MultiSelectCombobox({
  label,
  name,
  options,
  placeholder,
  defaultValue,
}: MultiSelectComboboxProps) {
  const [selected, setSelected] = useState(defaultValue);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const filteredOptions = options.filter((option) =>
    titleCaseValue(option)
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  const allSelected =
    options.length > 0 && options.every((option) => selected.includes(option));
  const visibleSelections = selected.slice(0, maxVisibleSelections);
  const hiddenSelectionCount = selected.length - visibleSelections.length;

  useEffect(() => {
    if (!open) return;

    function closeOnOutsideClick(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [open]);

  function toggleOption(option: string) {
    setSelected((current) =>
      current.includes(option)
        ? current.filter((value) => value !== option)
        : [...current, option],
    );
  }

  return (
    <div className="multi-select-combobox" ref={rootRef}>
      <div className="multi-select-combobox__control">
        {visibleSelections.map((option) => (
          <span className="multi-select-combobox__chip" key={option}>
            {titleCaseValue(option)}
          </span>
        ))}
        {hiddenSelectionCount > 0 ? (
          <span
            aria-label={`${hiddenSelectionCount} more selected`}
            className="multi-select-combobox__chip multi-select-combobox__more"
            title={selected
              .slice(maxVisibleSelections)
              .map(titleCaseValue)
              .join(", ")}
          >
            +{hiddenSelectionCount} more
          </span>
        ) : null}
        <input
          type="search"
          role="combobox"
          aria-label={`Search ${label} options`}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          placeholder={selected.length ? "Search..." : placeholder}
          value={search}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setSearch(event.currentTarget.value);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false);
              setSearch("");
            } else if (event.key === "Enter" && open && filteredOptions[0]) {
              event.preventDefault();
              toggleOption(filteredOptions[0]);
            }
          }}
        />
        {selected.length > 0 ? (
          <button
            aria-label={`Clear ${label} selections`}
            className="multi-select-combobox__clear-icon"
            title={`Clear ${label} selections`}
            type="button"
            onClick={() => setSelected([])}
          >
            <svg aria-hidden="true" viewBox="0 0 12 12">
              <path d="m3 3 6 6M9 3 3 9" />
            </svg>
          </button>
        ) : null}
        <button
          aria-label={`${open ? "Close" : "Open"} ${label} options`}
          className="multi-select-combobox__toggle"
          type="button"
          onClick={() => setOpen((current) => !current)}
        >
          <svg aria-hidden="true" viewBox="0 0 12 12">
            <path d="m3 4.5 3 3 3-3" />
          </svg>
        </button>
      </div>
      {open ? (
        <div className="multi-select-combobox__popover">
          <button
            className="multi-select-combobox__select-all"
            disabled={options.length === 0}
            type="button"
            onClick={() => setSelected(allSelected ? [] : [...options])}
          >
            {allSelected ? "Deselect all" : "Select all"}
          </button>
          <div
            className="multi-select-combobox__options"
            id={listId}
            role="listbox"
            aria-label={label}
            aria-multiselectable="true"
          >
            {filteredOptions.length ? (
              filteredOptions.map((option) => {
                const isSelected = selected.includes(option);
                return (
                  <button
                    aria-selected={isSelected}
                    className="multi-select-combobox__option"
                    key={option}
                    role="option"
                    type="button"
                    onClick={() => toggleOption(option)}
                  >
                    <span
                      className="multi-select-combobox__check"
                      aria-hidden="true"
                    >
                      {isSelected ? "✓" : ""}
                    </span>
                    <span>{titleCaseValue(option)}</span>
                  </button>
                );
              })
            ) : (
              <p className="multi-select-combobox__empty">No options found.</p>
            )}
          </div>
        </div>
      ) : null}
      {selected.map((option) => (
        <input key={option} name={name} type="hidden" value={option} />
      ))}
    </div>
  );
}
