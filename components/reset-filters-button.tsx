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
        event.currentTarget.form?.reset();
        if (currentUrl.pathname !== "/" || currentUrl.search) {
          setPending(true);
        }
        router.replace("/", { scroll: false });
      }}
    >
      Reset
    </button>
  );
}
