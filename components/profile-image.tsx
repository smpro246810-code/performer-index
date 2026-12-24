"use client";

import Image from "next/image";
import { useState } from "react";

export function ProfileImage({
  src,
  alt,
  label,
  fallbackSources = [],
  eager = false,
  onImageLoad,
  onImageError,
}: {
  src: string;
  alt: string;
  label: string;
  fallbackSources?: string[];
  eager?: boolean;
  onImageLoad?: (src: string) => void;
  onImageError?: (src: string) => void;
}) {
  const [sourceIndex, setSourceIndex] = useState(0);
  const sources = [src, ...fallbackSources.filter((source) => source !== src)];
  const currentSource = sources[sourceIndex];
  const failed = sourceIndex >= sources.length;

  if (failed) {
    return (
      <div className="image-placeholder">
        <span className="image-placeholder__mark" aria-hidden="true">
          {label.slice(0, 1).toUpperCase()}
        </span>
        <span>Image unavailable</span>
      </div>
    );
  }

  return (
    <Image
      className="profile-image"
      src={currentSource}
      alt={alt}
      fill
      unoptimized
      sizes="(max-width: 640px) 48vw, (max-width: 1024px) 30vw, 240px"
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      referrerPolicy="no-referrer"
      onLoad={() => onImageLoad?.(currentSource)}
      onError={() => {
        onImageError?.(currentSource);
        setSourceIndex((index) => index + 1);
      }}
    />
  );
}
