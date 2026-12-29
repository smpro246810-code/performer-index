"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { FullscreenImage } from "@/components/fullscreen-image";
import { ProfileGallery } from "@/components/profile-gallery";
import { ProfileImage } from "@/components/profile-image";
import { FavoriteToggle } from "@/components/favorite-toggle";

export function DetailImageSet({
  name,
  sources,
  pictureSetSources,
  badge,
  performerId,
  favorite,
  canFavorite,
  children,
}: {
  name: string;
  sources: string[];
  pictureSetSources: string[];
  badge: string;
  performerId: string;
  favorite: boolean;
  canFavorite: boolean;
  children: ReactNode;
}) {
  const heroSources = sources.length > 0 ? sources : pictureSetSources;
  const galleryPictureSetSources =
    sources.length > 0 ? pictureSetSources : pictureSetSources.slice(1);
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
          {heroSources.length > 0 ? (
            <FullscreenImage
              source={heroSources[0]}
              fallbackSources={heroSources.slice(1)}
              alt={`${name} profile`}
              label={name}
              eager
            >
              <ProfileImage
                src={heroSources[0]}
                fallbackSources={heroSources.slice(1)}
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
          <FavoriteToggle
            entity="performer"
            id={performerId}
            favorite={favorite}
            enabled={canFavorite}
            label={`${name} profile`}
          />
          <span className="profile-card__category detail-hero__category">
            {badge}
          </span>
        </div>
        {children}
      </div>
      {gallerySources.length > 0 || galleryPictureSetSources.length > 0 ? (
        <ProfileGallery
          images={gallerySources.map((source, index) => ({
            src: source,
            alt: `${name} image ${index + 1}`,
            label: name,
          }))}
          pictureSetImages={galleryPictureSetSources.map((source, index) => ({
            src: source,
            alt: `${name} picture set image ${index + 1}`,
            label: name,
          }))}
          showPictureSetsByDefault={sources.length === 0}
        />
      ) : null}
    </>
  );
}
