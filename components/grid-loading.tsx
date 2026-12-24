"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useFormStatus } from "react-dom";
import { useLinkStatus } from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

type GridLoadingContextValue = {
  pending: boolean;
  setPending: (pending: boolean) => void;
};

const GridLoadingContext = createContext<GridLoadingContextValue | null>(null);

export function GridLoadingProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;
  const [pending, setPending] = useState(false);

  useEffect(() => {
    // Reset loading after the URL has changed.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPending(false);
  }, [routeKey]);

  return (
    <GridLoadingContext.Provider value={{ pending, setPending }}>
      {children}
    </GridLoadingContext.Provider>
  );
}

export function useGridLoading() {
  const context = useContext(GridLoadingContext);
  if (!context) {
    throw new Error(
      "Grid loading components must be inside GridLoadingProvider.",
    );
  }
  return context;
}

export function TrackFormPending() {
  const { pending } = useFormStatus();
  const { setPending } = useGridLoading();

  useEffect(() => {
    setPending(pending);
  }, [pending, setPending]);

  return null;
}

export function TrackLinkPending() {
  const { pending } = useLinkStatus();
  const { setPending } = useGridLoading();

  useEffect(() => {
    setPending(pending);
  }, [pending, setPending]);

  return null;
}

export function GridLoadingSkeleton({ count = 8 }: { count?: number }) {
  const { pending } = useGridLoading();

  return (
    <>
      <p className="sr-only" aria-live="polite" role="status">
        {pending ? "Updating profiles" : ""}
      </p>
      <div
        aria-hidden="true"
        className={`profile-grid profile-grid--skeleton${pending ? " is-visible" : ""}`}
      >
        {Array.from({ length: count }, (_, index) => (
          <div className="profile-skeleton" key={index}>
            <div className="profile-skeleton__image" />
            <div className="profile-skeleton__line" />
            <div className="profile-skeleton__line profile-skeleton__line--short" />
          </div>
        ))}
      </div>
    </>
  );
}
