"use client";

import { useState } from "react";
import { FullscreenImage } from "@/components/fullscreen-image";
import { ProfileImage } from "@/components/profile-image";

type GalleryImage = {
  src: string;
  alt: string;
  label: string;
};

export function ProfileGallery({ images }: { images: GalleryImage[] }) {
  const [loadedImages, setLoadedImages] = useState<Set<number>>(
    () => new Set(),
  );

  return (
    <section className="detail-gallery" aria-labelledby="gallery-title">
      <div className="detail-section-heading">
        <div>
          <h2 id="gallery-title">More images</h2>
        </div>
        <span aria-live="polite">
          <strong>{loadedImages.size}</strong> images
        </span>
      </div>
      <div className="detail-gallery__grid">
        {images.map((image, index) => (
          <FullscreenImage
            key={`${image.src}-${index}`}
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
                  if (current.has(index)) return current;
                  const loaded = new Set(current);
                  loaded.add(index);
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
