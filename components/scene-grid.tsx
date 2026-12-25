import Link from "next/link";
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
import { performerSlug, type Category } from "@/lib/performers";
import type {
  Scene,
  SceneFilterOptions,
  SceneFilters,
  SceneSort,
} from "@/lib/scenes";
import { sceneTitleSlug } from "@/lib/scenes";

function SceneCard({
  scene,
  performerName,
  category,
}: {
  scene: Scene;
  performerName: string;
  category: Category;
}) {
  const currentName = performerName.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase();
  const otherParticipants = [
    scene.mainPerformer,
    ...scene.femalePerformers,
    ...scene.malePerformers,
  ].filter((name) => name && name.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase() !== currentName);
  const withPerformers = [...new Map(
    otherParticipants.map((name) => [name.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase(), name.trim()] as const),
  ).values()].join(", ");
  const content = (
    <>
      <div className="scene-card__topline">
        <span>{scene.sceneNumber ? `#${scene.sceneNumber}` : "Scene"}</span>
        {scene.releaseDate ? <time>{scene.releaseDate}</time> : null}
        {/* <span className="scene-card__indicators">
          {isHttpUrl(scene.videoUrl) ? (
            <span aria-label="Video available">▶</span>
          ) : null}
          {scene.screenCapsCount !== null ? (
            <span aria-label={`${scene.screenCapsCount} screen captures`}>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M5 3.5 6 2h4l1 1.5h2A1.5 1.5 0 0 1 14.5 5v7A1.5 1.5 0 0 1 13 13.5H3A1.5 1.5 0 0 1 1.5 12V5A1.5 1.5 0 0 1 3 3.5h2Z" />
                <circle cx="8" cy="8.5" r="2.5" />
              </svg>
              {scene.screenCapsCount}
            </span>
          ) : null}
        </span> */}
      </div>
      <div className="scene-card__thumbnail">
        <SceneThumbnail
          directSources={scene.thumbnailCandidates}
          pageSources={[scene.originalUrl, scene.data18Url]}
          title={scene.title}
          performerName={performerName}
          stopLinkNavigation
        />
        {scene.duration ? (
          <span className="scene-card__duration">{scene.duration}</span>
        ) : null}
      </div>
      <h3 className="scene-card__title">{scene.title}</h3>
      <div className="scene-card__body">
        {withPerformers ? (
          <p className="scene-card__detail">
            <strong>With:</strong> <span>{withPerformers}</span>
          </p>
        ) : null}
        {scene.studio ? (
          <p className="scene-card__detail">
            <strong>Studio:</strong> <span>{scene.studio}</span>
          </p>
        ) : null}
        {scene.site ? (
          <p className="scene-card__detail">
            <strong>Site:</strong> <span>{scene.site}</span>
          </p>
        ) : null}
      </div>
    </>
  );

  const detailParams = new URLSearchParams({
    performer: performerSlug(performerName),
    category,
    id: scene.id,
  });

  return (
    <SceneCardLink
      href={`/scenes/${sceneTitleSlug(scene.title)}?${detailParams.toString()}`}
    >
      {content}
    </SceneCardLink>
  );
}

function pageHref(path: string, filters: SceneFilters, page: number): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.sort && filters.sort !== "id") params.set("sort", filters.sort);
  if (filters.direction === "desc") params.set("direction", "desc");
  for (const [key, values] of [
    ["maleTagPartner", filters.maleTagPartner],
    ["femaleTagPartner", filters.femaleTagPartner],
    ["networkStudio", filters.networkStudio],
    ["siteWebserie", filters.siteWebserie],
  ] as const) {
    for (const value of values ?? []) params.append(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return `${path}${query ? `?${query}` : ""}#scenes`;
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
  performerName,
  category,
  path,
  performerId,
  canCreate = false,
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
  performerName: string;
  category: Category;
  path: string;
  performerId?: string;
  canCreate?: boolean;
}) {
  return (
    <section
      className="detail-scenes"
      aria-labelledby="scenes-title"
      id="scenes"
    >
      <SceneScrollRestoration />
      <div className="detail-section-heading">
        <h2 id="scenes-title">Scenes</h2>
        <div className="scene-section-actions">
          <span>
            <strong>{result.total.toLocaleString()}</strong>{" "}
            {result.total === 1 ? "scene" : "scenes"}
          </span>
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
      <SceneFiltersBar
        path={path}
        performerSlug={performerSlug(performerName)}
        category={category}
        filters={{ ...filters, sort: result.sort }}
        options={result.filterOptions}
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
