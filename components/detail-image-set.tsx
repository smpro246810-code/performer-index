"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { FullscreenImage } from "@/components/fullscreen-image";
import { ProfileGallery } from "@/components/profile-gallery";
import { ProfileImage } from "@/components/profile-image";

export function DetailImageSet({
  name,
  sources,
  badge,
  children,
}: {
  name: string;
  sources: string[];
  badge: string;
  children: ReactNode;
}) {
  const [heroSource, setHeroSource] = useState<string | null>(null);
  const [failedSources, setFailedSources] = useState<Set<string>>(
    () => new Set(),
  );

  const gallerySources = sources
    .filter((source) => source !== heroSource)
    .sort(
      (left, right) =>
        Number(failedSources.has(left)) - Number(failedSources.has(right)),
    );

  return (
    <>
      <div className="detail-hero">
        <div className="detail-hero__image">
          {sources.length > 0 ? (
            <FullscreenImage
              source={sources[0]}
              fallbackSources={sources.slice(1)}
              alt={`${name} profile`}
              label={name}
              eager
            >
              <ProfileImage
                src={sources[0]}
                fallbackSources={sources.slice(1)}
                alt={`${name} profile`}
                label={name}
                eager
                onImageLoad={setHeroSource}
                onImageError={(source) => {
                  setFailedSources((current) => new Set(current).add(source));
                }}
              />
            </FullscreenImage>
          ) : (
            <div className="image-placeholder">
              <span className="image-placeholder__mark" aria-hidden="true">
                {name.slice(0, 1).toUpperCase()}
              </span>
              <span>Image unavailable</span>
            </div>
          )}
          <span className="profile-card__category detail-hero__category">
            {badge}
          </span>
        </div>
        {children}
      </div>
      {gallerySources.length > 0 ? (
        <ProfileGallery
          images={gallerySources.map((source, index) => ({
            src: source,
            alt: `${name} image ${index + 1}`,
            label: name,
          }))}
        />
      ) : null}
    </>
  );
}
