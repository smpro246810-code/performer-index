"use client";

import Image from "next/image";
import { useState } from "react";

export function ProfileImage({
  src,
  alt,
  label,
  onImageLoad,
}: {
  src: string;
  alt: string;
  label: string;
  onImageLoad?: () => void;
}) {
  const [failed, setFailed] = useState(false);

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
      src={src}
      alt={alt}
      fill
      unoptimized
      sizes="(max-width: 640px) 48vw, (max-width: 1024px) 30vw, 240px"
      loading="lazy"
      referrerPolicy="no-referrer"
      onLoad={onImageLoad}
      onError={() => setFailed(true)}
    />
  );
}
