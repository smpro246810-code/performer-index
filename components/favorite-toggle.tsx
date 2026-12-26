"use client";

import { useState, useTransition } from "react";
import { setFavorite, type FavoriteEntity } from "@/app/actions/favorites";

export function FavoriteToggle({
  entity,
  id,
  favorite,
  enabled,
  label,
}: {
  entity: FavoriteEntity;
  id: string;
  favorite: boolean;
  enabled: boolean;
  label: string;
}) {
  const [isFavorite, setIsFavorite] = useState(favorite);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function toggle(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!enabled || isPending) return;

    const nextFavorite = !isFavorite;
    setError("");
    startTransition(async () => {
      const result = await setFavorite(entity, id, nextFavorite);
      if (result.success) setIsFavorite(nextFavorite);
      else setError(result.error);
    });
  }

  return (
    <button
      aria-label={`${isFavorite ? "Remove" : "Add"} ${label} ${isFavorite ? "from" : "to"} favorites`}
      aria-pressed={isFavorite}
      className={`favorite-toggle${isFavorite ? " is-favorite" : ""}`}
      disabled={!enabled || isPending}
      onClick={toggle}
      title={
        error ||
        (enabled
          ? isFavorite
            ? "Remove favorite"
            : "Add favorite"
          : "Only the editor can change favorites")
      }
      type="button"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20.8 4.9a5.5 5.5 0 0 0-7.8 0L12 5.9l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.3 1-1a5.5 5.5 0 0 0 0-7.8Z" />
      </svg>
      {error ? <span className="sr-only">{error}</span> : null}
    </button>
  );
}
