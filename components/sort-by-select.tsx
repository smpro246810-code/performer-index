"use client";

import { useRouter } from "next/navigation";
import { useGridLoading } from "@/components/grid-loading";

type SortBySelectProps = {
  value: string;
  direction: string;
};

export function SortBySelect({ value, direction }: SortBySelectProps) {
  const router = useRouter();
  const { setPending } = useGridLoading();

  function updateSort(sort: string, nextDirection = direction) {
    const url = new URL(window.location.href);
    url.searchParams.set("sort", sort);
    url.searchParams.set("direction", nextDirection);
    url.searchParams.delete("page");
    url.hash = "profile-grid";
    setPending(true);
    router.push(`${url.pathname}${url.search}${url.hash}`, {
      scroll: false,
    });
  }

  return (
    <div className="scene-sort-controls">
      <select
        aria-label="Sort by"
        className="filter-group__sort-select"
        value={value}
        onChange={(event) => updateSort(event.currentTarget.value)}
      >
        <option value="created_at">Created At</option>
        <option value="updated_at">Updated At</option>
        <option value="name">Name</option>
        <option value="rating">Rating</option>
        <option value="rank">Rank</option>
        <option value="age">Age</option>
        <option value="years-active">Years Active</option>
        <option value="started-year">Started Year</option>
        <option value="started-age">Started Age</option>
        <option value="height">Height</option>
        <option value="weight">Weight</option>
        <option value="bra-size">Bra Size</option>
        <option value="cup-size">Cup Size</option>
      </select>
      <button
        className="scene-sort-direction"
        type="button"
        aria-label={`Sort ${direction === "asc" ? "ascending" : "descending"}; switch to ${direction === "asc" ? "descending" : "ascending"}`}
        title={`Sort ${direction === "asc" ? "ascending" : "descending"}`}
        onClick={() => updateSort(value, direction === "asc" ? "desc" : "asc")}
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
  );
}
