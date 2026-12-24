"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useGridLoading } from "@/components/grid-loading";

type DebouncedSearchInputProps = {
  value: string;
};

const searchDebounceMs = 400;

export function DebouncedSearchInput({
  value: initialValue,
}: DebouncedSearchInputProps) {
  const [value, setValue] = useState(initialValue);
  const router = useRouter();
  const { setPending } = useGridLoading();

  useEffect(() => {
    // The input mirrors the server-rendered query after navigation.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValue(initialValue);
  }, [initialValue]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const url = new URL(window.location.href);
      const query = value.trim();
      const currentQuery = url.searchParams.get("q")?.trim() ?? "";

      if (query === currentQuery) return;

      if (query) {
        url.searchParams.set("q", query);
      } else {
        url.searchParams.delete("q");
      }
      url.searchParams.delete("page");
      url.hash = "profile-grid";

      setPending(true);
      router.replace(`${url.pathname}${url.search}${url.hash}`, {
        scroll: false,
      });
    }, searchDebounceMs);

    return () => window.clearTimeout(timeout);
  }, [router, setPending, value]);

  useEffect(() => {
    const form = document.getElementById("profile-filter-form");
    if (!(form instanceof HTMLFormElement)) return;

    function clearSearch() {
      setValue("");
    }

    form.addEventListener("reset", clearSearch);
    return () => form.removeEventListener("reset", clearSearch);
  }, []);

  return (
    <input
      type="search"
      name="q"
      value={value}
      onChange={(event) => setValue(event.currentTarget.value)}
      placeholder="Search names and aliases..."
      aria-label="Search performer names and other names"
    />
  );
}
