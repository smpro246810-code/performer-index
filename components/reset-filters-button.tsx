"use client";

import { useRouter } from "next/navigation";
import { useGridLoading } from "@/components/grid-loading";

type ResetFiltersButtonProps = {
  className: string;
};

export function ResetFiltersButton({ className }: ResetFiltersButtonProps) {
  const router = useRouter();
  const { setPending } = useGridLoading();

  return (
    <button
      className={className}
      type="button"
      onClick={(event) => {
        const currentUrl = new URL(window.location.href);
        const category = currentUrl.searchParams.get("category");
        const resetUrl = new URL("/", currentUrl.origin);

        if (category && category !== "all") {
          resetUrl.searchParams.set("category", category);
        }

        event.currentTarget.form?.reset();
        if (
          currentUrl.pathname !== resetUrl.pathname ||
          currentUrl.search !== resetUrl.search
        ) {
          setPending(true);
        }
        router.replace(`${resetUrl.pathname}${resetUrl.search}`, {
          scroll: false,
        });
      }}
    >
      Reset
    </button>
  );
}
