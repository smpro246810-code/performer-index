import Link from "next/link";
import Image from "next/image";
import {
  SceneCardLink,
  SceneReturnLink,
  SceneScrollRestoration,
} from "@/components/scene-detail-back";
import { SceneFiltersBar, ScenePageJump } from "@/components/scene-filters-bar";
import {
  SceneGridLoadingSkeleton,
  TrackLinkPending,
} from "@/components/grid-loading";
import { SceneThumbnail } from "@/components/scene-thumbnail";
import { FavoriteToggle } from "@/components/favorite-toggle";
import { CollectionValueLink } from "@/components/collection-navigation";
import { performerSlug, type Category } from "@/lib/performers";
import type {
  Scene,
  SceneFilterOptions,
  SceneFilters,
  SceneSort,
} from "@/lib/scenes";
import { sceneTitleSlug } from "@/lib/scenes";

function formatReleaseDate(value: string) {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = dateOnly
    ? new Date(
        Date.UTC(
          Number(dateOnly[1]),
          Number(dateOnly[2]) - 1,
          Number(dateOnly[3]),
        ),
      )
    : new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function SceneCard({
  scene,
  performerName,
  category,
  canFavorite,
  returnHref,
}: {
  scene: Scene;
  performerName: string;
  category: Category;
  canFavorite: boolean;
  returnHref?: string;
}) {
  const cardPerformer = scene.detailPerformer || performerName;
  const cardCategory = scene.detailCategory || category;
  const currentName = cardPerformer
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase();
  const otherParticipants = [
    scene.mainPerformer,
    ...scene.femalePerformers,
    ...scene.malePerformers,
  ].filter(
    (name) =>
      name &&
      name.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase() !==
        currentName,
  );
  const withPerformers = [
    ...new Map(
      otherParticipants.map(
        (name) =>
          [
            name
              .normalize("NFKC")
              .trim()
              .replace(/\s+/g, " ")
              .toLocaleLowerCase(),
            name.trim(),
          ] as const,
      ),
    ).values(),
  ].join(", ");
  const hasLastDetail = Boolean(scene.site || scene.studio || withPerformers);
  const releaseDate = scene.releaseDate ? (
    <time className="scene-card__release-date" dateTime={scene.releaseDate}>
      {formatReleaseDate(scene.releaseDate)}
    </time>
  ) : null;
  const detailParams = new URLSearchParams({
    performer: performerSlug(cardPerformer),
    category: cardCategory,
    id: scene.id,
  });
  if (returnHref) detailParams.set("return", returnHref);
  const cardHref = `/scenes/${sceneTitleSlug(scene.title)}?${detailParams.toString()}`;
  const collectionHref = (kind: "studio" | "site", value: string) =>
    `/scenes/by/${kind}/${sceneTitleSlug(value)}`;
  const categoryPath = {
    pornstars: "pornstar",
    "of-models": "model",
    celebrities: "celeb",
  }[cardCategory];
  const performerHref = `/${categoryPath}/${performerSlug(cardPerformer)}`;
  return (
    <article className="scene-card scene-card-wrap">
      <SceneCardLink className="scene-card__primary-link" href={cardHref}>
        <div className="scene-card__thumbnail">
          <SceneThumbnail
            directSources={scene.thumbnailCandidates}
            pageSources={[scene.originalUrl, scene.data18Url]}
            title={scene.title}
            performerName={cardPerformer}
            stopLinkNavigation
          />
          {scene.sceneTypes.length ? (
            <div className="scene-card__badge-row">
              <span
                className="scene-card__type-badge"
                title={`Scene Type: ${scene.sceneTypes.join(", ")}`}
                aria-label={`Scene Type: ${scene.sceneTypes.join(", ")}`}
              >
                {scene.sceneTypes[0]}
              </span>
            </div>
          ) : null}
          {scene.isVrVideo ? (
            <span
              className={`scene-card__vr-badge${scene.duration ? " scene-card__vr-badge--with-duration" : ""}`}
              title="VR Format on Naughty America"
            >
              <Image
                src="https://sm.naughtycdn.com/images/newTour/flags/VR.png"
                alt="VR Format"
                width={51}
                height={35}
                unoptimized
              />
            </span>
          ) : null}
          {scene.teleSave ? (
            <span
              className="scene-card__telegram-badge"
              aria-label="Saved in Telegram"
              title="Saved in Telegram"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="12" fill="#2aabee" />
                <path
                  d="m20.6 5.2-2.7 13c-.2.9-.8 1.1-1.5.7l-4.2-3.1-2 1.9c-.2.2-.4.4-.8.4l.3-4.3 7.9-7.1c.3-.3-.1-.5-.5-.2L7.3 12.8l-4.1-1.3c-.9-.3-.9-.9.2-1.3L19 4.6c.8-.3 1.4.2 1.2.6Z"
                  fill="white"
                />
              </svg>
            </span>
          ) : null}
          {scene.duration ? (
            <span className="scene-card__duration">{scene.duration}</span>
          ) : null}
        </div>
        <h3 className="scene-card__title">{scene.title}</h3>
      </SceneCardLink>
      <div className="scene-card__body">
        {withPerformers ? (
          <p
            className={`scene-card__detail scene-card__detail--with${!scene.studio && !scene.site && releaseDate ? " scene-card__detail--with-date" : ""}`}
          >
            <strong>With:</strong>
            <span className="scene-card__detail-value">{withPerformers}</span>
            {!scene.studio && !scene.site ? releaseDate : null}
          </p>
        ) : null}
        {scene.studio ? (
          <p
            className={`scene-card__detail${!scene.site && releaseDate ? " scene-card__detail--with-date" : ""}`}
          >
            <strong>Studio:</strong>
            <CollectionValueLink
              href={collectionHref("studio", scene.studio)}
              value={scene.studio}
              returnLabel={`Back to ${cardPerformer}'s Profile`}
              returnHref={performerHref}
            />
            {!scene.site ? releaseDate : null}
          </p>
        ) : null}
        {scene.site ? (
          <p
            className={`scene-card__detail${releaseDate ? " scene-card__detail--with-date" : ""}`}
          >
            <strong>Site:</strong>
            <CollectionValueLink
              href={collectionHref("site", scene.site)}
              value={scene.site}
              returnLabel={`Back to ${cardPerformer}'s Profile`}
              returnHref={performerHref}
            />
            {releaseDate}
          </p>
        ) : null}
        {!hasLastDetail ? releaseDate : null}
      </div>
      <FavoriteToggle
        entity="scene"
        id={scene.id}
        favorite={scene.favorite}
        enabled={canFavorite}
        label={`${scene.title} scene`}
      />
    </article>
  );
}

function pageHref(path: string, filters: SceneFilters, page: number): string {
  const params = new URLSearchParams(path.split("?")[1] ?? "");
  if (filters.q) params.set("q", filters.q);
  if (filters.sort && filters.sort !== "id") params.set("sort", filters.sort);
  if (filters.direction === "desc") params.set("direction", "desc");
  if (filters.dataColumns?.length && filters.dataMode === "missing")
    params.set("dataMode", "missing");
  for (const [key, values] of [
    ["maleTagPartner", filters.maleTagPartner],
    ["femaleTagPartner", filters.femaleTagPartner],
    ["networkStudio", filters.networkStudio],
    ["siteWebserie", filters.siteWebserie],
    ["sceneTag", filters.sceneTags],
    ["sceneType", filters.sceneType],
    ["dataColumns", filters.dataColumns],
  ] as const) {
    for (const value of values ?? []) params.append(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const pathname = path.split("?")[0];
  const query = params.toString();
  return `${pathname}${query ? `?${query}` : ""}#scenes`;
}

function ScenePagination({
  path,
  filters,
  page,
  totalPages,
}: {
  path: string;
  filters: SceneFilters;
  page: number;
  totalPages: number;
}) {
  const visiblePages = [...new Set([1, page - 1, page, page + 1, totalPages])]
    .filter((item) => item >= 1 && item <= totalPages)
    .sort((first, second) => first - second);

  return (
    <nav className="pagination" aria-label="Scene pages">
      <span className="pagination__status">
        Page {page} of {totalPages}
      </span>
      <div className="pagination__actions">
        {page > 1 ? (
          <Link
            className="pagination__button"
            href={pageHref(path, filters, page - 1)}
            rel="prev"
          >
            <TrackLinkPending scrollToId="scenes" />← Previous
          </Link>
        ) : null}
        {visiblePages.map((item, index) => (
          <span className="pagination__item" key={item}>
            {index > 0 && item - visiblePages[index - 1] > 1 ? (
              <span className="pagination__ellipsis" aria-hidden="true">
                …
              </span>
            ) : null}
            <Link
              aria-current={item === page ? "page" : undefined}
              className={`pagination__button pagination__number${item === page ? " pagination__number--current" : ""}`}
              href={pageHref(path, filters, item)}
            >
              <TrackLinkPending scrollToId="scenes" />
              {item}
            </Link>
          </span>
        ))}
        {page < totalPages ? (
          <Link
            className="pagination__button pagination__button--next"
            href={pageHref(path, filters, page + 1)}
            rel="next"
          >
            <TrackLinkPending scrollToId="scenes" />
            Next →
          </Link>
        ) : null}
      </div>
      <ScenePageJump
        path={path}
        filters={filters}
        page={page}
        totalPages={totalPages}
      />
    </nav>
  );
}

export function SceneGrid({
  result,
  filters,
  performerName = "",
  category = "pornstars",
  path,
  performerId,
  heading = "Scenes",
  showCount = true,
  showData18Sort = true,
  collectionFilterMode = "performer",
  tagCategory,
  tagValue,
  canCreate = false,
  canFavorite = false,
}: {
  result: {
    records: Scene[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
    sort: SceneSort;
    available: boolean;
    filterOptions: SceneFilterOptions;
  };
  filters: SceneFilters;
  performerName?: string;
  category?: Category;
  path: string;
  performerId?: string;
  heading?: string | null;
  showCount?: boolean;
  showData18Sort?: boolean;
  collectionFilterMode?: "performer" | "studio" | "site" | "tag";
  tagCategory?: string;
  tagValue?: string;
  canCreate?: boolean;
  canFavorite?: boolean;
}) {
  return (
    <section
      className="detail-scenes"
      aria-label={heading ?? "Scenes"}
      id="scenes"
    >
      <SceneScrollRestoration />
      {heading || showCount || canCreate ? (
        <div className="detail-section-heading">
          {heading ? <h2>{heading}</h2> : null}
          <div className="scene-section-actions">
            {showCount ? (
              <span>
                <strong>{result.total.toLocaleString()}</strong>{" "}
                {result.total === 1 ? "scene" : "scenes"}
              </span>
            ) : null}
            {canCreate ? (
              <SceneReturnLink
                className="filter-submit scene-create-link"
                href={`/scenes/new?performerId=${encodeURIComponent(performerId ?? "")}`}
              >
                Create Scene
              </SceneReturnLink>
            ) : null}
          </div>
        </div>
      ) : null}
      <SceneFiltersBar
        path={path}
        performerSlug={performerName ? performerSlug(performerName) : undefined}
        category={performerName ? category : undefined}
        filters={{ ...filters, sort: result.sort }}
        options={result.filterOptions}
        showData18Sort={showData18Sort}
        collectionFilterMode={collectionFilterMode}
        tagCategory={tagCategory}
        tagValue={tagValue}
      />
      <div className="scene-grid-container">
        <SceneGridLoadingSkeleton count={Math.max(6, result.records.length)} />
        {result.records.length ? (
          <div className="scene-grid">
            {result.records.map((scene) => (
              <SceneCard
                key={scene.id}
                scene={scene}
                performerName={performerName}
                category={category}
                canFavorite={canFavorite}
                returnHref={pageHref(path, filters, result.page)}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state empty-state--small">
            <p className="eyebrow eyebrow--muted">
              {result.available ? "NO MATCHES" : "NO SCENES"}
            </p>
            <h3>
              {result.available ? "No scenes found." : "No scenes available."}
            </h3>
            <p>
              {result.available
                ? "Try a different search or clear one of the filters."
                : "This performer does not have any scenes available yet."}
            </p>
            {result.available ? (
              <Link className="text-link" href={`${path}#scenes`}>
                Clear all filters <span aria-hidden="true">→</span>
              </Link>
            ) : null}
          </div>
        )}
      </div>
      {result.totalPages > 1 ? (
        <ScenePagination
          path={path}
          filters={{ ...filters, sort: result.sort }}
          page={result.page}
          totalPages={result.totalPages}
        />
      ) : null}
    </section>
  );
}
