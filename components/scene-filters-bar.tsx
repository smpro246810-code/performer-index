"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { useGridLoading } from "@/components/grid-loading";
import { MobileFilterPanel } from "@/components/mobile-filter-panel";
import { MultiSelectCombobox } from "@/components/multi-select-combobox";
import type { Category } from "@/lib/performers";
import type { SceneFilterOptions, SceneFilters, SceneSort } from "@/lib/scenes";

const sortLabels: Record<SceneSort, string> = {
  created_at: "Created At",
  updated_at: "Updated At",
  "release-date": "Release Date",
  "data18-id": "Data18 Scene Id",
  duration: "Duration",
  title: "Title",
};

const searchDebounceMs = 400;

export function SceneFiltersBar({
  path,
  performerSlug,
  category,
  filters,
  options,
}: {
  path: string;
  performerSlug: string;
  category: Category;
  filters: SceneFilters;
  options: SceneFilterOptions;
}) {
  const router = useRouter();
  const { setPending } = useGridLoading();
  const formKey = JSON.stringify(filters);
  const formRef = useRef<HTMLFormElement>(null);
  const [query, setQuery] = useState(filters.q ?? "");
  const [direction, setDirection] = useState(filters.direction ?? "asc");
  const [networkSelection, setNetworkSelection] = useState(
    filters.networkStudio ?? [],
  );
  const [siteSelection, setSiteSelection] = useState(
    filters.networkStudio?.length ? (filters.siteWebserie ?? []) : [],
  );
  const [siteOptions, setSiteOptions] = useState(options.siteWebserie);
  const [loadedNetworkKey, setLoadedNetworkKey] = useState("");
  const networkKey = JSON.stringify(networkSelection);
  const availableSiteOptions = networkSelection.length ? siteOptions : [];
  const isSiteOptionsLoading =
    networkSelection.length > 0 && loadedNetworkKey !== networkKey;

  const updateNetworkSelection = useCallback((values: string[]) => {
    setNetworkSelection(values);
    setSiteSelection([]);
    setSiteOptions([]);
    setLoadedNetworkKey("");
  }, []);

  useEffect(() => {
    // Keep the input in sync with the server-rendered query after navigation.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuery(filters.q ?? "");
    setDirection(filters.direction ?? "asc");
    setNetworkSelection(filters.networkStudio ?? []);
    setSiteSelection(
      filters.networkStudio?.length ? (filters.siteWebserie ?? []) : [],
    );
    setSiteOptions(options.siteWebserie);
  }, [
    filters.direction,
    filters.networkStudio,
    filters.q,
    filters.siteWebserie,
    options.siteWebserie,
  ]);

  useEffect(() => {
    if (!networkSelection.length) return;

    const controller = new AbortController();
    const params = new URLSearchParams({ performer: performerSlug, category });
    for (const studio of networkSelection)
      params.append("networkStudio", studio);

    void fetch(`/api/scene-filter-options?${params.toString()}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load matching sites.");
        return (await response.json()) as { siteWebserie?: unknown };
      })
      .then((result) => {
        if (!Array.isArray(result.siteWebserie)) {
          setSiteOptions([]);
          setLoadedNetworkKey(networkKey);
          return;
        }
        setSiteOptions(
          result.siteWebserie.filter(
            (value): value is string => typeof value === "string",
          ),
        );
        setLoadedNetworkKey(networkKey);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setSiteOptions([]);
        setLoadedNetworkKey(networkKey);
      });

    return () => controller.abort();
  }, [category, networkKey, networkSelection, performerSlug]);

  const navigateWithForm = useCallback(
    (form: HTMLFormElement, overrides?: Record<string, string>) => {
      const formData = new FormData(form);
      const params = new URLSearchParams();
      for (const [key, value] of formData.entries()) {
        if (typeof value === "string" && value.trim())
          params.append(key, value.trim());
      }
      for (const [key, value] of Object.entries(overrides ?? {}))
        params.set(key, value);
      params.delete("page");
      const queryString = params.toString();
      const destination = `${path}${queryString ? `?${queryString}` : ""}#scenes`;
      const current = new URL(window.location.href);
      const next = new URL(destination, current.origin);
      if (current.pathname === next.pathname && current.search === next.search)
        return;
      document.getElementById("scenes")?.scrollIntoView({
        block: "start",
        behavior: "auto",
      });
      setPending(true);
      router.push(destination, { scroll: false });
    },
    [path, router, setPending],
  );

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const form = formRef.current;
      if (!form) return;
      const currentQuery =
        new URL(window.location.href).searchParams.get("q")?.trim() ?? "";
      if (query.trim() === currentQuery) return;
      navigateWithForm(form);
    }, searchDebounceMs);
    return () => window.clearTimeout(timeout);
  }, [navigateWithForm, query]);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateWithForm(event.currentTarget);
  }

  return (
    <MobileFilterPanel>
      <form
        ref={formRef}
        key={formKey}
        className="filter-bar scene-filter-bar"
        action={path}
        method="get"
        onSubmit={applyFilters}
      >
        <label className="search-field filter-search">
          <span className="sr-only">Search scene titles</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="search-field__icon"
          >
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 5 5" />
          </svg>
          <input
            type="search"
            name="q"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder="Search scene titles..."
          />
        </label>
        <fieldset className="filter-group filter-group--sort">
          <legend>Sort by</legend>
          <div className="scene-sort-controls">
            <select
              className="filter-group__sort-select"
              name="sort"
              defaultValue={filters.sort ?? "created_at"}
              onChange={() => {
                if (formRef.current) navigateWithForm(formRef.current);
              }}
            >
              {Object.entries(sortLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <input type="hidden" name="direction" value={direction} />
            <button
              className="scene-sort-direction"
              type="button"
              aria-label={`Sort ${direction === "asc" ? "ascending" : "descending"}; switch to ${direction === "asc" ? "descending" : "ascending"}`}
              title={`Sort ${direction === "asc" ? "ascending" : "descending"}`}
              onClick={() => {
                const nextDirection = direction === "asc" ? "desc" : "asc";
                setDirection(nextDirection);
                if (formRef.current)
                  navigateWithForm(formRef.current, {
                    direction: nextDirection,
                  });
              }}
            >
              <svg viewBox="0 0 40 36" fill="none" aria-hidden="true">
                {direction === "asc" ? (
                  <path d="M2 6h5M2 11h9M2 16h13M2 21h17M27 24V5m-4 4 4-4 4 4" />
                ) : (
                  <path d="M2 6h17M2 11h13M2 16h9M2 21h5M27 5v19m-4-4 4 4 4-4" />
                )}
              </svg>
            </button>
          </div>
        </fieldset>
        <fieldset className="filter-group filter-group--others filter-group--scene-pair">
          <legend>Studio &amp; Site</legend>
          <div className="filter-group__fields scene-filter-bar__fields">
            <MultiSelectCombobox
              label="Network/Studio"
              name="networkStudio"
              options={options.networkStudio}
              placeholder="Network/Studio"
              defaultValue={filters.networkStudio ?? []}
              selectedValues={networkSelection}
              onSelectionChange={updateNetworkSelection}
            />
            <MultiSelectCombobox
              label="Site/Webserie"
              name="siteWebserie"
              options={availableSiteOptions}
              placeholder={
                networkSelection.length
                  ? isSiteOptionsLoading
                    ? "Loading matching options..."
                    : "Site/Webserie"
                  : "Select Network/Studio first"
              }
              defaultValue={siteSelection}
              selectedValues={siteSelection}
              onSelectionChange={setSiteSelection}
              disabled={!networkSelection.length || isSiteOptionsLoading}
            />
          </div>
        </fieldset>
        <fieldset className="filter-group filter-group--others filter-group--scene-pair">
          <legend>Tag Partners</legend>
          <div className="filter-group__fields scene-filter-bar__fields">
            <MultiSelectCombobox
              label="Female Tag Partner"
              name="femaleTagPartner"
              options={options.femaleTagPartner}
              placeholder="Female Tag Partner"
              defaultValue={filters.femaleTagPartner ?? []}
              stripNumericSuffix
            />
            <MultiSelectCombobox
              label="Male Tag Partner"
              name="maleTagPartner"
              options={options.maleTagPartner}
              placeholder="Male Tag Partner"
              defaultValue={filters.maleTagPartner ?? []}
              stripNumericSuffix
            />
          </div>
        </fieldset>
        <div className="scene-filter-bar__data-actions">
          <fieldset className="filter-group filter-group--others filter-group--scene-data">
            <legend>Scene Data</legend>
            <div className="filter-group__fields scene-filter-bar__scene-data-fields">
              <div className="profile-data-mode">
                <div className="profile-data-mode__switch">
                  <span>Missing value</span>
                  <label className="toggle-switch">
                    <input
                      aria-label="Match scenes missing the selected fields"
                      name="dataMode"
                      type="checkbox"
                      role="switch"
                      value="has"
                      defaultChecked={filters.dataMode !== "missing"}
                    />
                    <span className="toggle-switch__track" aria-hidden="true" />
                  </label>
                  <span>Has value</span>
                </div>
                <input type="hidden" name="dataMode" value="missing" />
              </div>
              <MultiSelectCombobox
                label="Scene fields"
                name="dataColumns"
                options={options.dataColumns}
                preserveOptionText
                searchable={false}
                placeholder="Select fields"
                defaultValue={filters.dataColumns ?? []}
              />
            </div>
          </fieldset>
          <div className="filter-bar__actions scene-filter-bar__actions--scene-data">
            <button
              className="filter-reset"
              type="button"
              onClick={() => {
                const form = formRef.current;
                form?.reset();
                setQuery("");
                setDirection("asc");
                const sortControl = form?.elements.namedItem("sort");
                if (sortControl instanceof HTMLSelectElement) {
                  sortControl.value = "created_at";
                }

                const current = new URL(window.location.href);
                if (current.pathname === path && !current.search) return;
                setPending(true);
                router.push(`${path}#scenes`, { scroll: false });
              }}
            >
              Reset
            </button>
            <button className="filter-submit" type="submit">
              Apply
            </button>
          </div>
        </div>
      </form>
    </MobileFilterPanel>
  );
}

export function ScenePageJump({
  path,
  filters,
  page,
  totalPages,
}: {
  path: string;
  filters: SceneFilters;
  page: number;
  totalPages: number;
}) {
  const router = useRouter();
  const { setPending } = useGridLoading();

  function goToPage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const [key, value] of formData.entries()) {
      if (typeof value === "string" && value.trim())
        params.append(key, value.trim());
    }
    const destination = `${path}?${params.toString()}#scenes`;
    const current = new URL(window.location.href);
    const next = new URL(destination, current.origin);
    if (current.pathname === next.pathname && current.search === next.search)
      return;
    document.getElementById("scenes")?.scrollIntoView({
      block: "start",
      behavior: "auto",
    });
    setPending(true);
    router.push(destination, { scroll: false });
  }

  const values = [
    ["q", filters.q],
    ["sort", filters.sort === "created_at" ? "" : filters.sort],
    ["direction", filters.direction === "desc" ? "desc" : ""],
    ...[
      "maleTagPartner",
      "femaleTagPartner",
      "networkStudio",
      "siteWebserie",
    ].flatMap((name) => {
      const filterValue = filters[name as keyof SceneFilters];
      return Array.isArray(filterValue)
        ? filterValue.map((value) => [name, value] as const)
        : [];
    }),
  ] as Array<readonly [string, string | undefined]>;

  return (
    <form
      className="pagination__jump"
      action={path}
      method="get"
      onSubmit={goToPage}
    >
      {values.map(([name, value], index) =>
        value ? (
          <input
            key={`${name}-${index}`}
            type="hidden"
            name={name}
            value={value}
          />
        ) : null,
      )}
      <label htmlFor="scene-pagination-page">Go to page</label>
      <input
        id="scene-pagination-page"
        aria-label="Go to scene page number"
        className="pagination__page-input"
        type="number"
        name="page"
        min={1}
        max={totalPages}
        defaultValue={page}
        required
      />
      <button className="pagination__button" type="submit">
        Go
      </button>
    </form>
  );
}
