"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, type MouseEvent, type ReactNode } from "react";

const sceneReturnStorageKey = "scene-detail-return-position";

type SceneReturnPosition = {
  href: string;
  scrollY: number;
};

export function readSceneReturnPosition(): SceneReturnPosition | null {
  try {
    const value = sessionStorage.getItem(sceneReturnStorageKey);
    if (!value) return null;
    const parsed = JSON.parse(value) as Partial<SceneReturnPosition>;
    if (typeof parsed.href !== "string" || typeof parsed.scrollY !== "number") {
      return null;
    }
    return { href: parsed.href, scrollY: parsed.scrollY };
  } catch {
    return null;
  }
}

export function SceneCardLink({
  href,
  children,
  className = "scene-card",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  function rememberPosition(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    try {
      sessionStorage.setItem(
        sceneReturnStorageKey,
        JSON.stringify({
          href: `${window.location.pathname}${window.location.search}${window.location.hash}`,
          scrollY: window.scrollY,
        } satisfies SceneReturnPosition),
      );
    } catch {
      // Navigation still works if the browser blocks session storage.
    }
  }

  return (
    <Link className={className} href={href} onClick={rememberPosition}>
      {children}
    </Link>
  );
}

export function SceneDetailBack({
  href,
  children,
  className = "scene-detail__back text-link",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  const router = useRouter();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    const savedPosition = readSceneReturnPosition();
    if (!savedPosition) return;

    try {
      const savedUrl = new URL(savedPosition.href, window.location.origin);
      const fallbackUrl = new URL(href, window.location.origin);
      if (
        savedUrl.origin === window.location.origin &&
        savedUrl.pathname === fallbackUrl.pathname
      ) {
        event.preventDefault();
        router.push(savedPosition.href, { scroll: false });
      }
    } catch {
      // Keep the Link fallback when the saved return URL is malformed.
    }
  }

  return (
    <Link className={className} href={href} onClick={handleClick}>
      {children}
    </Link>
  );
}

export function SceneReturnLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: ReactNode;
}) {
  function rememberPosition(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;

    try {
      sessionStorage.setItem(
        sceneReturnStorageKey,
        JSON.stringify({
          href: `${window.location.pathname}${window.location.search}${window.location.hash}`,
          scrollY: window.scrollY,
        } satisfies SceneReturnPosition),
      );
    } catch {
      // Navigation still works if the browser blocks session storage.
    }
  }

  return (
    <Link className={className} href={href} onClick={rememberPosition}>
      {children}
    </Link>
  );
}

export function SceneScrollRestoration() {
  useLayoutEffect(() => {
    const savedPosition = readSceneReturnPosition();
    if (!savedPosition) return;

    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    let sameScene = false;
    try {
      const savedUrl = new URL(savedPosition.href, window.location.origin);
      const activeUrl = new URL(currentUrl, window.location.origin);
      sameScene =
        (savedUrl.pathname.startsWith("/scene/") ||
          savedUrl.pathname.startsWith("/scenes/")) &&
        (activeUrl.pathname.startsWith("/scene/") ||
          activeUrl.pathname.startsWith("/scenes/")) &&
        Boolean(savedUrl.searchParams.get("id")) &&
        savedUrl.searchParams.get("id") === activeUrl.searchParams.get("id") &&
        savedUrl.searchParams.get("performer") ===
          activeUrl.searchParams.get("performer") &&
        savedUrl.searchParams.get("category") ===
          activeUrl.searchParams.get("category");
    } catch {
      // Ignore malformed stored URLs and retain the normal exact URL check.
    }
    if (savedPosition.href !== currentUrl && !sameScene) return;

    sessionStorage.removeItem(sceneReturnStorageKey);
    window.scrollTo(0, savedPosition.scrollY);
  }, []);

  return null;
}
