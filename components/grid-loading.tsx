"use client";

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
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

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({
    block: "start",
    behavior: "auto",
  });
}

export function TrackFormPending({
  scrollToGridOnPending = false,
}: {
  scrollToGridOnPending?: boolean;
}) {
  const { pending } = useFormStatus();
  const { setPending } = useGridLoading();

  useLayoutEffect(() => {
    if (pending && scrollToGridOnPending) scrollToSection("profile-grid");
    setPending(pending);
  }, [pending, scrollToGridOnPending, setPending]);

  return null;
}

export function TrackLinkPending({
  scrollToGridOnPending = false,
  scrollToId,
}: {
  scrollToGridOnPending?: boolean;
  scrollToId?: string;
}) {
  const { pending } = useLinkStatus();
  const { setPending } = useGridLoading();

  useLayoutEffect(() => {
    if (pending && scrollToGridOnPending) scrollToSection("profile-grid");
    if (pending && scrollToId) scrollToSection(scrollToId);
    setPending(pending);
  }, [pending, scrollToGridOnPending, scrollToId, setPending]);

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

export function SceneGridLoadingSkeleton({ count = 6 }: { count?: number }) {
  const { pending } = useGridLoading();

  return (
    <>
      <p className="sr-only" aria-live="polite" role="status">
        {pending ? "Updating scenes" : ""}
      </p>
      <div
        aria-hidden="true"
        className={`scene-grid scene-grid--skeleton${pending ? " is-visible" : ""}`}
      >
        {Array.from({ length: count }, (_, index) => (
          <div className="scene-skeleton" key={index}>
            <div className="scene-skeleton__topline" />
            <div className="scene-skeleton__image" />
            <div className="scene-skeleton__title" />
            <div className="scene-skeleton__line" />
            <div className="scene-skeleton__line scene-skeleton__line--short" />
          </div>
        ))}
      </div>
    </>
  );
}
