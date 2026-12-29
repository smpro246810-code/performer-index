"use client";

import Link from "next/link";
import { useLayoutEffect, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";

const collectionReturnKey = "scene-collection-return-performer";
const profileScrollRestoreKey = "scene-collection-profile-scroll-restore";

function subscribeToCollectionReturn(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getCollectionReturnSnapshot() {
  try {
    return sessionStorage.getItem(collectionReturnKey) ?? "";
  } catch {
    return "";
  }
}

function getServerCollectionReturnSnapshot() {
  return "";
}

export function CollectionValueLink({
  href,
  value,
  returnLabel,
  returnHref,
}: {
  href: string;
  value: string;
  returnLabel: string;
  returnHref: string;
}) {
  return (
    <Link
      className="scene-card__detail-value scene-card__collection-link"
      href={href}
      onClick={() => {
        try {
          const currentUrl = new URL(window.location.href);
          const targetUrl = new URL(returnHref, window.location.origin);
          const currentReturnHref =
            currentUrl.pathname === targetUrl.pathname
              ? `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`
              : returnHref;
          sessionStorage.setItem(
            collectionReturnKey,
            JSON.stringify({
              returnLabel,
              returnHref: currentReturnHref,
              scrollY: window.scrollY,
            }),
          );
        } catch {
          // Navigation still works if storage is unavailable.
        }
      }}
    >
      {value}
    </Link>
  );
}

export function CollectionBackButton() {
  const router = useRouter();
  const savedReturn = useSyncExternalStore(
    subscribeToCollectionReturn,
    getCollectionReturnSnapshot,
    getServerCollectionReturnSnapshot,
  );

  let returnLabel = "";
  let returnHref = "";
  try {
    const saved = JSON.parse(savedReturn || "{}") as {
      returnLabel?: unknown;
      returnHref?: unknown;
    };
    if (typeof saved.returnLabel === "string") returnLabel = saved.returnLabel;
    if (
      typeof saved.returnHref === "string" &&
      saved.returnHref.startsWith("/") &&
      !saved.returnHref.startsWith("//")
    )
      returnHref = saved.returnHref;
  } catch {
    // Invalid stored navigation data falls back to the browser back action.
  }

  return (
    <button
      className="text-link browser-back-button"
      type="button"
      onClick={() => {
        if (!returnHref) {
          router.back();
          return;
        }
        try {
          const saved = JSON.parse(
            sessionStorage.getItem(collectionReturnKey) ?? "{}",
          ) as { scrollY?: unknown };
          if (typeof saved.scrollY === "number")
            sessionStorage.setItem(
              profileScrollRestoreKey,
              JSON.stringify({
                pathname: new URL(returnHref, window.location.origin).pathname,
                scrollY: saved.scrollY,
              }),
            );
        } catch {
          // The profile navigation still works if storage is unavailable.
        }
        router.push(returnHref, { scroll: false });
      }}
    >
      <span aria-hidden="true">←</span> {returnLabel || "Back"}
    </button>
  );
}

export function RestoreReturnScrollPosition() {
  const pathname = usePathname();

  useLayoutEffect(() => {
    try {
      const raw = sessionStorage.getItem(profileScrollRestoreKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as {
        pathname?: unknown;
        scrollY?: unknown;
      };
      if (saved.pathname !== pathname || typeof saved.scrollY !== "number")
        return;
      sessionStorage.removeItem(profileScrollRestoreKey);
      window.scrollTo({ top: saved.scrollY, behavior: "auto" });
    } catch {
      sessionStorage.removeItem(profileScrollRestoreKey);
    }
  }, [pathname]);

  return null;
}
