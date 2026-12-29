"use client";

import { useState } from "react";
import { FullscreenImage } from "@/components/fullscreen-image";
import { ProfileImage } from "@/components/profile-image";

type GalleryImage = {
  src: string;
  alt: string;
  label: string;
};

export function ProfileGallery({
  images,
  pictureSetImages = [],
  showPictureSetsByDefault = false,
}: {
  images: GalleryImage[];
  pictureSetImages?: GalleryImage[];
  showPictureSetsByDefault?: boolean;
}) {
  const [loadedImages, setLoadedImages] = useState<Set<string>>(
    () => new Set(),
  );
  const [showPictureSets, setShowPictureSets] = useState(
    showPictureSetsByDefault,
  );
  const visibleImages = showPictureSets
    ? [...images, ...pictureSetImages]
    : images;
  const visibleLoadedCount = visibleImages.filter((image) =>
    loadedImages.has(image.src),
  ).length;

  return (
    <section className="detail-gallery" aria-labelledby="gallery-title">
      <div className="detail-section-heading">
        <div>
          <h2 id="gallery-title">More images</h2>
        </div>
        <div className="detail-gallery__heading-actions">
          <span aria-live="polite">
            <strong>{visibleLoadedCount}</strong> images
          </span>
          {pictureSetImages.length > 0 && !showPictureSetsByDefault ? (
            <button
              aria-expanded={showPictureSets}
              className="detail-gallery__toggle"
              onClick={() => setShowPictureSets((shown) => !shown)}
              type="button"
            >
              {showPictureSets ? "Hide" : "Show More"}
            </button>
          ) : null}
        </div>
      </div>
      <div className="detail-gallery__grid">
        {visibleImages.map((image) => (
          <FullscreenImage
            key={image.src}
            source={image.src}
            alt={image.alt}
            label={image.label}
            className="detail-gallery__image"
          >
            <ProfileImage
              src={image.src}
              alt={image.alt}
              label={image.label}
              onImageLoad={() => {
                setLoadedImages((current) => {
                  if (current.has(image.src)) return current;
                  const loaded = new Set(current);
                  loaded.add(image.src);
                  return loaded;
                });
              }}
            />
          </FullscreenImage>
        ))}
      </div>
    </section>
  );
}
