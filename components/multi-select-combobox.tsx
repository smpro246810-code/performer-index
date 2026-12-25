"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { titleCaseValue } from "@/lib/format";

type MultiSelectComboboxProps = {
  label: string;
  name: string;
  options: readonly string[];
  placeholder: string;
  searchPlaceholder?: string;
  defaultValue: string[];
  stripNumericSuffix?: boolean;
  preserveOptionText?: boolean;
  searchable?: boolean;
  disabled?: boolean;
  selectedValues?: string[];
  onSelectionChange?: (values: string[]) => void;
};

export function MultiSelectCombobox({
  label,
  name,
  options,
  placeholder,
  searchPlaceholder = "Search options...",
  defaultValue,
  stripNumericSuffix = false,
  preserveOptionText = false,
  searchable = true,
  disabled = false,
  selectedValues,
  onSelectionChange,
}: MultiSelectComboboxProps) {
  const [internalSelected, setInternalSelected] = useState(defaultValue);
  const selected = selectedValues ?? internalSelected;
  const [visibleCount, setVisibleCount] = useState(defaultValue.length);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const formatOption = (option: string) =>
    stripNumericSuffix
      ? option.replace(/\s*[\[{]\s*\+?\d+\s*[\]}]\s*$/, "").trim()
      : option;
  const displayOption = (option: string) =>
    preserveOptionText ? option : titleCaseValue(formatOption(option));
  const filteredOptions = searchable
    ? options.filter((option) =>
        displayOption(option)
          .toLocaleLowerCase()
          .includes(search.trim().toLocaleLowerCase()),
      )
    : options;
  const allSelected =
    options.length > 0 && options.every((option) => selected.includes(option));
  const visibleSelections = selected.slice(0, visibleCount);
  const hiddenSelectionCount = selected.length - visibleSelections.length;

  const updateSelection = useCallback(
    (next: string[]) => {
      if (selectedValues === undefined) setInternalSelected(next);
      setVisibleCount(next.length);
      onSelectionChange?.(next);
    },
    [onSelectionChange, selectedValues],
  );

  useEffect(() => {
    const trigger = triggerRef.current;
    const measure = measureRef.current;
    if (!trigger || !measure) return;
    const triggerElement = trigger;
    const measureElement = measure;

    function updateVisibleSelections() {
      const availableWidth = triggerElement.clientWidth;
      const chips = Array.from(measureElement.children) as HTMLElement[];
      const selectedChipWidths = chips
        .slice(0, selected.length)
        .map((chip) => chip.getBoundingClientRect().width);
      const moreChipWidth =
        chips[selected.length]?.getBoundingClientRect().width ?? 0;
      const gap = 4;
      const totalWidth =
        selectedChipWidths.reduce((total, width) => total + width, 0) +
        Math.max(0, selectedChipWidths.length - 1) * gap;

      if (totalWidth <= availableWidth) {
        setVisibleCount(selected.length);
        return;
      }

      let visible = 0;
      let usedWidth = 0;
      for (const chipWidth of selectedChipWidths) {
        const nextWidth = usedWidth + (visible > 0 ? gap : 0) + chipWidth;
        const withMoreChip = nextWidth + gap + moreChipWidth;
        if (withMoreChip > availableWidth) break;
        usedWidth = nextWidth;
        visible += 1;
      }
      setVisibleCount(visible);
    }

    updateVisibleSelections();
    const observer = new ResizeObserver(updateVisibleSelections);
    observer.observe(triggerElement);
    observer.observe(measureElement);
    return () => observer.disconnect();
  }, [selected]);

  useEffect(() => {
    const form = rootRef.current?.closest("form");
    if (!form) return;

    function clearSelection() {
      updateSelection([]);
      setSearch("");
      setOpen(false);
    }

    form.addEventListener("reset", clearSelection);
    return () => form.removeEventListener("reset", clearSelection);
  }, [updateSelection]);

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

  function toggleOption(option: string) {
    updateSelection(
      selected.includes(option)
        ? selected.filter((value) => value !== option)
        : [...selected, option],
    );
  }

  function toggleAll() {
    updateSelection(allSelected ? [] : [...options]);
  }

  return (
    <div className="multi-select-combobox" ref={rootRef}>
      <div className="multi-select-combobox__control">
        <button
          ref={triggerRef}
          aria-controls={listId}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={`${label}: ${selected.length} selected`}
          className="multi-select-combobox__trigger"
          disabled={disabled}
          type="button"
          onClick={() => setOpen((current) => !current)}
        >
          {visibleSelections.length ? (
            visibleSelections.map((option) => (
              <span className="multi-select-combobox__chip" key={option}>
                {displayOption(option)}
              </span>
            ))
          ) : (
            <span className="multi-select-combobox__placeholder">
              {placeholder}
            </span>
          )}
          {hiddenSelectionCount > 0 ? (
            <span className="multi-select-combobox__chip multi-select-combobox__more">
              +{hiddenSelectionCount} more
            </span>
          ) : null}
        </button>
        <span
          aria-hidden="true"
          className="multi-select-combobox__measure"
          ref={measureRef}
        >
          {selected.map((option) => (
            <span className="multi-select-combobox__chip" key={option}>
              {displayOption(option)}
            </span>
          ))}
          {selected.length > 0 ? (
            <span className="multi-select-combobox__chip multi-select-combobox__more">
              +{selected.length} more
            </span>
          ) : null}
        </span>
        {selected.length > 0 ? (
          <button
            aria-label={`Clear ${label} selections`}
            className="multi-select-combobox__clear-icon"
            title={`Clear ${label} selections`}
            disabled={disabled}
            type="button"
            onClick={() => updateSelection([])}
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
          {searchable ? (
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
                    toggleOption(filteredOptions[0]);
                  }
                }}
              />
            </label>
          ) : null}
          <div
            className="multi-select-combobox__options"
            id={listId}
            role="listbox"
            aria-label={label}
            aria-multiselectable="true"
          >
            <button
              aria-selected={allSelected}
              className="multi-select-combobox__option multi-select-combobox__select-all"
              disabled={options.length === 0}
              role="option"
              type="button"
              onClick={toggleAll}
            >
              <span className="multi-select-combobox__check" aria-hidden="true">
                {allSelected ? "✓" : ""}
              </span>
              <span>(Select All)</span>
            </button>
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
                    <span>{displayOption(option)}</span>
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
        <input
          disabled={disabled}
          key={option}
          name={name}
          type="hidden"
          value={option}
        />
      ))}
    </div>
  );
}
