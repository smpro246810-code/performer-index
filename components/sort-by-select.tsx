"use client";

import { useRouter } from "next/navigation";
import { useGridLoading } from "@/components/grid-loading";

type SortBySelectProps = {
  value: string;
};

export function SortBySelect({ value }: SortBySelectProps) {
  const router = useRouter();
  const { setPending } = useGridLoading();

  return (
    <select
      aria-label="Sort by"
      className="filter-group__sort-select"
      value={value}
      onChange={(event) => {
        const url = new URL(window.location.href);
        url.searchParams.set("sort", event.currentTarget.value);
        url.searchParams.delete("page");
        url.hash = "profile-grid";
        setPending(true);
        router.push(`${url.pathname}${url.search}${url.hash}`, {
          scroll: false,
        });
      }}
    >
      <option value="name-asc">Name A-Z</option>
      <option value="name-desc">Name Z-A</option>
      <option value="age">Age</option>
    </select>
  );
}
