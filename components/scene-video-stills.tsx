"use client";

import Image from "next/image";
import {
  useRef,
  useState,
  type KeyboardEvent,
  type TouchEvent,
  type WheelEvent,
} from "react";
import { extractImageSources } from "@/lib/image-urls";

export function SceneVideoStills({
  images: sourceImages,
  title,
}: {
  images: string[];
  title: string;
}) {
  const images = extractImageSources(sourceImages);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isVerticalImage, setIsVerticalImage] = useState(false);
  const [fitVerticalImage, setFitVerticalImage] = useState(false);
  const [failedImages, setFailedImages] = useState<Set<number>>(
    () => new Set(),
  );
  const thumbnailRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lastHorizontalWheelAt = useRef(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  if (images.length === 0) return null;

  function selectImage(index: number) {
    const nextIndex = Math.min(Math.max(index, 0), images.length - 1);
    setIsVerticalImage(false);
    setActiveIndex(nextIndex);
    thumbnailRefs.current[nextIndex]?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: "smooth",
    });
  }

  function handleCarouselKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      selectImage(activeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      selectImage(activeIndex + 1);
    }
  }

  function handleMainWheel(event: WheelEvent<HTMLDivElement>) {
    const horizontalDelta = event.deltaX;
    if (
      Math.abs(horizontalDelta) < 18 ||
      Math.abs(horizontalDelta) < Math.abs(event.deltaY)
    ) {
      return;
    }

    event.preventDefault();
    const now = Date.now();
    if (now - lastHorizontalWheelAt.current < 240) return;
    lastHorizontalWheelAt.current = now;
    selectImage(activeIndex + (horizontalDelta > 0 ? 1 : -1));
  }

  function handleMainTouchStart(event: TouchEvent<HTMLDivElement>) {
    const touch = event.changedTouches[0];
    if (touch) touchStart.current = { x: touch.clientX, y: touch.clientY };
  }

  function handleMainTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const start = touchStart.current;
    const touch = event.changedTouches[0];
    touchStart.current = null;
    if (!start || !touch) return;

    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (Math.abs(deltaX) < 40 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
    selectImage(activeIndex + (deltaX < 0 ? 1 : -1));
  }

  const currentImageFailed = failedImages.has(activeIndex);

  return (
    <section className="scene-stills" aria-labelledby="scene-stills-title">
      <div className="scene-stills__heading">
        <h2 id="scene-stills-title">Video Stills</h2>
        <span className="scene-stills__count">
          <strong>{images.length}</strong>
          <span>{images.length === 1 ? "still" : "stills"}</span>
        </span>
      </div>

      <div
        aria-label="Video still carousel. Use the left and right arrow keys to navigate."
        className="scene-stills__viewer"
        onKeyDown={handleCarouselKeyDown}
        role="region"
        tabIndex={0}
      >
        <div className="scene-stills__toolbar">
          <span aria-live="polite">
            Image {String(activeIndex + 1).padStart(2, "0")} of {images.length}
          </span>
          <label className="scene-stills__fit-toggle" hidden={!isVerticalImage}>
            <input
              checked={fitVerticalImage}
              onChange={(event) => setFitVerticalImage(event.target.checked)}
              type="checkbox"
            />
            <span>Fit Vertical Image</span>
          </label>
          <div className="scene-stills__navigation">
            <button
              aria-label="Previous video still"
              disabled={activeIndex === 0}
              onClick={() => selectImage(activeIndex - 1)}
              type="button"
            >
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="m12.5 4.5-5.5 5.5 5.5 5.5" />
              </svg>
              Prev
            </button>
            <button
              aria-label="Next video still"
              disabled={activeIndex === images.length - 1}
              onClick={() => selectImage(activeIndex + 1)}
              type="button"
            >
              Next
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="m7.5 4.5 5.5 5.5-5.5 5.5" />
              </svg>
            </button>
          </div>
        </div>

        <div
          className={`scene-stills__main${isVerticalImage ? " is-vertical-image" : ""}${fitVerticalImage && isVerticalImage ? " is-fit-vertical" : ""}`}
          onTouchCancel={() => {
            touchStart.current = null;
          }}
          onTouchEnd={handleMainTouchEnd}
          onTouchStart={handleMainTouchStart}
          onWheel={handleMainWheel}
        >
          {currentImageFailed ? (
            <div className="scene-stills__unavailable">Still unavailable</div>
          ) : (
            <Image
              key={activeIndex}
              alt={`${title} video still ${activeIndex + 1}`}
              className="scene-stills__main-image"
              fill
              onLoad={(event) =>
                setIsVerticalImage(
                  event.currentTarget.naturalHeight >
                    event.currentTarget.naturalWidth,
                )
              }
              onError={() => {
                setIsVerticalImage(false);
                setFailedImages((current) => new Set(current).add(activeIndex));
              }}
              referrerPolicy="no-referrer"
              sizes="(max-width: 640px) 100vw, (max-width: 1100px) 90vw, 1050px"
              src={images[activeIndex]}
              unoptimized
            />
          )}
        </div>

        <div className="scene-stills__rail" aria-label="Choose a video still">
          {images.map((image, index) => (
            <button
              aria-label={`Show image ${index + 1} of ${images.length}`}
              aria-pressed={activeIndex === index}
              className={`scene-stills__thumbnail${activeIndex === index ? " is-active" : ""}`}
              key={`${image}-${index}`}
              onClick={() => selectImage(index)}
              ref={(node) => {
                thumbnailRefs.current[index] = node;
              }}
              type="button"
            >
              {failedImages.has(index) ? (
                <span className="scene-stills__thumbnail-unavailable">
                  Unavailable
                </span>
              ) : (
                <Image
                  alt=""
                  fill
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  sizes="(max-width: 640px) 25vw, 120px"
                  src={image}
                  unoptimized
                  onError={() =>
                    setFailedImages((current) => new Set(current).add(index))
                  }
                />
              )}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
