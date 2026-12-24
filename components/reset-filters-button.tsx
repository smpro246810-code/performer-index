"use client";

import { useRouter } from "next/navigation";

type ResetFiltersButtonProps = {
  className: string;
};

export function ResetFiltersButton({ className }: ResetFiltersButtonProps) {
  const router = useRouter();

  return (
    <button
      className={className}
      type="button"
      onClick={(event) => {
        event.currentTarget.form?.reset();
        router.replace("/", { scroll: false });
      }}
    >
      Reset
    </button>
  );
}
