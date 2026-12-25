"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { FullscreenImage } from "@/components/fullscreen-image";
import { getImageSource } from "@/lib/image-urls";

export function SceneThumbnail({
  directSources,
  pageSources,
  title,
  performerName,
  stopLinkNavigation = false,
}: {
  directSources: string[];
  pageSources: string[];
  title: string;
  performerName: string;
  stopLinkNavigation?: boolean;
}) {
  const directImages = directSources.flatMap((source) => {
    const url = getImageSource(source);
    return url ? [url] : [];
  });
  const pageUrls = pageSources.flatMap((source) => {
    const url = getImageSource(source);
    return url ? [url] : [];
  });
  const [directIndex, setDirectIndex] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);
  const [resolvedPageImage, setResolvedPageImage] = useState<string | null>(
    null,
  );
  const [isResolving, setIsResolving] = useState(false);
  const [exhausted, setExhausted] = useState(false);
  const resolving = useRef(false);
  const directSource = directImages[directIndex] ?? null;

  async function tryPageSources(startAt = pageIndex) {
    if (resolving.current) return;
    resolving.current = true;
    setIsResolving(true);

    try {
      for (let index = startAt; index < pageUrls.length; index += 1) {
        setPageIndex(index + 1);
        try {
          const response = await fetch(
            `/api/scene-preview?url=${encodeURIComponent(pageUrls[index])}`,
            { credentials: "same-origin" },
          );
          if (!response.ok) continue;
          const result = (await response.json()) as { imageUrl?: string };
          const imageUrl = result.imageUrl
            ? getImageSource(result.imageUrl)
            : null;
          if (!imageUrl) continue;
          setResolvedPageImage(imageUrl);
          return;
        } catch {
          // Continue to the next page source when a site can't be reached or parsed.
        }
      }
      setExhausted(true);
    } finally {
      resolving.current = false;
      setIsResolving(false);
    }
  }

  useEffect(() => {
    if (!directImages.length && pageUrls.length) void tryPageSources(0);
    // Candidate URLs remain fixed for the lifetime of this card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const source = resolvedPageImage ?? directSource;
  const imageFailed = () => {
    if (resolvedPageImage) {
      setResolvedPageImage(null);
      void tryPageSources(pageIndex);
      return;
    }
    if (directIndex + 1 < directImages.length) {
      setDirectIndex((index) => index + 1);
      return;
    }
    setDirectIndex(directImages.length);
    void tryPageSources(0);
  };

  return source ? (
    <FullscreenImage
      source={source}
      alt={`${title} thumbnail`}
      label={performerName}
      stopLinkNavigation={stopLinkNavigation}
    >
      <Image
        className="profile-image"
        src={source}
        alt={`${title} thumbnail`}
        fill
        unoptimized
        sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 320px"
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={imageFailed}
      />
    </FullscreenImage>
  ) : (
    <div className="image-placeholder">
      <span className="image-placeholder__mark" aria-hidden="true">
        {performerName.slice(0, 1).toUpperCase()}
      </span>
      <span>
        {isResolving
          ? "Finding thumbnail"
          : exhausted
            ? "Image unavailable"
            : "No thumbnail"}
      </span>
    </div>
  );
}
