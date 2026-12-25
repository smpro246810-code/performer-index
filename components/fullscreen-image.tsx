"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent } from "react";
import { createPortal } from "react-dom";
import { ProfileImage } from "@/components/profile-image";

export function FullscreenImage({
  source,
  fallbackSources = [],
  alt,
  label,
  eager = false,
  className = "",
  children,
  stopLinkNavigation = false,
}: {
  source: string;
  fallbackSources?: string[];
  alt: string;
  label: string;
  eager?: boolean;
  className?: string;
  children: ReactNode;
  stopLinkNavigation?: boolean;
}) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsFullscreen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, []);

  const openFullscreen = (event: MouseEvent<HTMLDivElement>) => {
    if (stopLinkNavigation) {
      event.preventDefault();
      event.stopPropagation();
    }
    setIsFullscreen(true);
  };

  return (
    <>
      <div
        className={`fullscreen-image-trigger ${className}`}
        role="button"
        tabIndex={0}
        aria-label={`View ${alt} fullscreen`}
        onClick={openFullscreen}
        onKeyDown={(event: ReactKeyboardEvent<HTMLDivElement>) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (stopLinkNavigation) event.stopPropagation();
            setIsFullscreen(true);
          }
        }}
      >
        {children}
      </div>
      {isFullscreen
        ? createPortal(
            <div
              className="detail-gallery__fullscreen"
              role="dialog"
              aria-modal="true"
              aria-label={alt}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                setIsFullscreen(false);
              }}
            >
              <ProfileImage
                src={source}
                fallbackSources={fallbackSources}
                alt={alt}
                label={label}
                eager={eager}
              />
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
