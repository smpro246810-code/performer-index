import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import {
  SceneDetailBack,
  SceneReturnLink,
  SceneScrollRestoration,
} from "@/components/scene-detail-back";
import { DeleteSceneButton } from "@/components/delete-scene-button";
import { CopyToClipboardButton } from "@/components/copy-to-clipboard-button";
import { SceneDetailSkeleton } from "@/components/scene-detail-skeleton";
import { SceneThumbnail } from "@/components/scene-thumbnail";
import { FavoriteToggle } from "@/components/favorite-toggle";
import { SceneVideoStills } from "@/components/scene-video-stills";
import {
  CollectionValueLink,
  RestoreReturnScrollPosition,
} from "@/components/collection-navigation";
import {
  findPerformerDirectoryEntries,
  performerSlug as createPerformerSlug,
} from "@/lib/performers";
import {
  getExtraSceneCountsForCollections,
  getExtraSceneCountsForPartners,
  getSceneByTitleSlug,
  sceneTitleSlug,
} from "@/lib/scenes";
import { isHttpUrl } from "@/lib/image-urls";
import { getCurrentRole } from "@/lib/auth/roles";
import type { Category } from "@/lib/performers";
import type { Metadata } from "next";

type SearchParams = Record<string, string | string[] | undefined>;
type SceneDetailPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
};

export async function generateMetadata({
  params,
}: SceneDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await getSceneByTitleSlug(slug);
  return { title: resolved?.scene.title ?? "Scene" };
}

function displayValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.map(displayValue).filter(Boolean).join(", ");
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function formatReleaseDate(value: string): string {
  if (/^\d{4}$/.test(value.trim())) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatDuration(value: unknown): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "";
  const totalSeconds = Math.max(0, Math.floor(value));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const parts = [
    hours ? `${hours} hr` : "",
    minutes ? `${minutes} min` : "",
    seconds ? `${seconds} sec` : "",
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "0 sec";
}

function sceneCategoryEntries(value: unknown): Array<[string, string[]]> {
  let categories = value;
  if (typeof categories === "string") {
    try {
      categories = JSON.parse(categories) as unknown;
    } catch {
      return [];
    }
  }
  if (
    !categories ||
    typeof categories !== "object" ||
    Array.isArray(categories)
  )
    return [];
  return Object.entries(categories).flatMap(([label, categoryValue]) => {
    if (typeof categoryValue === "string" && categoryValue.trim())
      return [
        [
          label,
          categoryValue
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
        ] as [string, string[]],
      ];
    if (typeof categoryValue === "number" || typeof categoryValue === "boolean")
      return [[label, [String(categoryValue)]] as [string, string[]]];
    return [];
  });
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeTagPartnerName(value: string): string {
  return value
    .replace(/\s*\{\d+\}/g, "")
    .replace(/\s*\(Trans\)\s*$/i, "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase();
}

const categoryPaths: Record<Category, string> = {
  pornstars: "pornstar",
  "of-models": "model",
  celebrities: "celeb",
};

export default function SceneDetailPage(props: SceneDetailPageProps) {
  return (
    <Suspense fallback={<SceneDetailSkeleton />}>
      <SceneDetailContent {...props} />
    </Suspense>
  );
}

async function SceneDetailContent({
  params,
  searchParams,
}: SceneDetailPageProps) {
  await io();
  const query = await searchParams;
  const { slug } = await params;
  const requestedPerformerId = Array.isArray(query.performerId)
    ? query.performerId[0]
    : query.performerId;
  const resolved = await getSceneByTitleSlug(slug, requestedPerformerId);
  if (!resolved) notFound();
  const { scene, performer, primaryPerformer } = resolved;
  if (sceneTitleSlug(scene.title) !== slug) notFound();
  const category = performer.category;
  const performerSlug = createPerformerSlug(performer.name);
  const sceneId = scene.id;
  const sceneDetailHref = requestedPerformerId
    ? `/scene/${slug}?performerId=${encodeURIComponent(requestedPerformerId)}`
    : `/scene/${slug}`;
  const detailDuration = formatDuration(scene.metadata?.Duration);
  const role = await getCurrentRole();
  const backHref = `/${categoryPaths[category]}/${performerSlug}`;

  const tagPartnerNames = [...scene.femalePerformers, ...scene.malePerformers];
  const pagePerformerDisplayName =
    tagPartnerNames.find(
      (name) =>
        normalizeTagPartnerName(name) ===
        normalizeTagPartnerName(performer.name),
    ) ?? performer.name;
  const scenePerformers = [
    pagePerformerDisplayName,
    primaryPerformer.name,
    ...tagPartnerNames,
  ];
  const listedPerformers = [
    ...new Map(
      scenePerformers
        .filter(Boolean)
        .map((name) => [normalizeTagPartnerName(name), name] as const),
    ).values(),
  ];
  const directoryPerformers = await findPerformerDirectoryEntries(
    listedPerformers.map(normalizeTagPartnerName),
  );
  const directoryPerformersByName = new Map(
    directoryPerformers.map((entry) => [
      entry.name.trim().toLocaleLowerCase(),
      entry,
    ]),
  );
  const countablePartnerNames = [
    primaryPerformer.name,
    ...tagPartnerNames,
  ].filter(
    (name) =>
      normalizeTagPartnerName(name) !== normalizeTagPartnerName(performer.name),
  );
  const extraSceneCounts = await getExtraSceneCountsForPartners(
    performer.name,
    category,
    sceneId,
    countablePartnerNames,
  );
  const collectionExtraCountsByScene = await getExtraSceneCountsForCollections([
    {
      sceneId,
      studio: scene.studio,
      site: scene.site,
      mainPerformer: performer.name,
      category,
    },
  ]);
  const collectionExtraCounts = collectionExtraCountsByScene.get(sceneId) ?? {
    studio: 0,
    site: 0,
  };
  const countablePartnerKeys = new Set(
    countablePartnerNames.map(normalizeTagPartnerName).filter(Boolean),
  );
  const categoryEntries = sceneCategoryEntries(scene.metadata?.Categories);
  const story = displayValue(scene.metadata?.Story).trim();
  const storyPerformerNames = directoryPerformers
    .map((entry) => entry.name.trim())
    .filter(Boolean)
    .sort((first, second) => second.length - first.length);
  const storyParts =
    story && storyPerformerNames.length
      ? story.split(
          new RegExp(
            `(${storyPerformerNames.map(escapeRegExp).join("|")})`,
            "gi",
          ),
        )
      : [story];
  const urlArrayMetadataLabels = new Set([
    "Video Links",
    "Picture Sets",
    "Thumbnail URLs",
    "Data18/IAFD URL",
  ]);
  const metadataValue = (label: string) => {
    const value = scene.metadata?.[label];
    if (urlArrayMetadataLabels.has(label) && Array.isArray(value))
      return value.map(displayValue).filter(Boolean).join("\n");
    return displayValue(value);
  };
  const teleLabel = metadataValue("TeleLabel");
  const leftMetadataLabels = ["Video Links", "Picture Sets", "Thumbnail URLs"];
  const rightMetadataLabels = [
    "Source URL",
    "Data18/IAFD URL",
    "Telegram Link",
  ];
  const renderMetadataField = (label: string) => {
    const value = metadataValue(label);
    const lines = value
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    return (
      <div className="scene-detail__metadata-row" key={label}>
        <dt>{label}</dt>
        <dd>
          {lines.length === 0
            ? "—"
            : lines.map((line, index) => (
                <span
                  className="scene-detail__metadata-value-line"
                  key={`${label}-${index}`}
                >
                  {isHttpUrl(line) ? (
                    <a href={line} target="_blank" rel="noreferrer">
                      {line}
                    </a>
                  ) : (
                    line
                  )}
                </span>
              ))}
        </dd>
      </div>
    );
  };
  const renderSceneActions = (placement: "toolbar" | "mobile") => (
    <div
      className={`scene-detail__actions scene-detail__actions--${placement}`}
    >
      <SceneReturnLink
        className="scene-detail__action-button scene-detail__action-button--edit"
        href={`/scene/${slug}/edit`}
      >
        Edit Scene
      </SceneReturnLink>
      <DeleteSceneButton
        sceneId={sceneId}
        performerId={primaryPerformer.id}
        sceneTitle={scene.title}
      />
    </div>
  );

  return (
    <main className="site-shell scene-detail-page">
      <RestoreReturnScrollPosition />
      <SceneScrollRestoration />
      <div className="scene-detail__toolbar">
        <SceneDetailBack href={backHref}>
          <span aria-hidden="true">←</span> Back to {performer.name}&apos;s
          scenes
        </SceneDetailBack>
        {role === "editor" ? renderSceneActions("toolbar") : null}
      </div>

      <article className="scene-detail">
        <header className="scene-detail__heading">
          <p className="eyebrow eyebrow--muted">SCENE</p>
          <h1>{scene.title}</h1>
          <p className="scene-detail__performers">
            {listedPerformers.map((name, index) => {
              const directoryEntry = directoryPerformersByName.get(
                normalizeTagPartnerName(name),
              );
              const partnerKey = normalizeTagPartnerName(name);
              const extraCount = extraSceneCounts.get(partnerKey);
              return (
                <span key={`${name}-${index}`}>
                  {index > 0 ? ", " : ""}
                  {directoryEntry ? (
                    <Link
                      href={`/${categoryPaths[directoryEntry.category as Category]}/${createPerformerSlug(directoryEntry.name)}`}
                    >
                      {name}
                    </Link>
                  ) : (
                    name
                  )}
                  {countablePartnerKeys.has(partnerKey) && extraCount ? (
                    <Link
                      className="scene-detail__extra-count"
                      href={`/scenes/pairings/${createPerformerSlug(performer.name)}_${createPerformerSlug(directoryEntry?.name ?? name)}`}
                      aria-label={`${extraCount} extra scenes with this partner`}
                    >
                      [+{extraCount}]
                    </Link>
                  ) : null}
                </span>
              );
            })}
          </p>
        </header>

        <div className="scene-detail__media">
          <div className="scene-detail__thumbnail">
            <SceneThumbnail
              directSources={scene.thumbnailCandidates}
              pageSources={[scene.originalUrl, scene.data18Url]}
              title={scene.title}
              performerName={performer.name}
            />
            <FavoriteToggle
              entity="scene"
              id={scene.id}
              favorite={scene.favorite}
              enabled={role === "editor"}
              label={`${scene.title} scene`}
            />
            {scene.isVrVideo ? (
              <span className="scene-card__vr-badge" aria-label="VR Video">
                VR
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
          </div>
          <div className="scene-detail__below">
            {detailDuration ||
            scene.releaseDate ||
            scene.studio ||
            scene.site ? (
              <div className="scene-detail__facts">
                {detailDuration ? (
                  <span className="scene-detail__fact">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7v5l3.5 2" />
                    </svg>
                    <span className="scene-detail__fact-copy">
                      {detailDuration}
                    </span>
                  </span>
                ) : null}
                {scene.releaseDate ? (
                  <span className="scene-detail__fact">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <rect x="3.5" y="5" width="17" height="16" rx="2" />
                      <path d="M7.5 3v4M16.5 3v4M4 9.5h16" />
                    </svg>
                    <span className="scene-detail__fact-copy">
                      {formatReleaseDate(scene.releaseDate)}
                    </span>
                  </span>
                ) : null}
                {scene.studio ? (
                  <span className="scene-detail__fact scene-detail__fact--text">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <rect x="2.5" y="5" width="13.5" height="14" rx="2" />
                      <path d="m16 9 5-3v12l-5-3" />
                    </svg>
                    <span className="scene-detail__fact-copy">
                      <strong>Studio:</strong>
                      <Link
                        href={`/scenes/studio/${sceneTitleSlug(scene.studio)}`}
                      >
                        {scene.studio}
                      </Link>
                      {collectionExtraCounts.studio ? (
                        <Link
                          className="scene-detail__extra-count"
                          href={`/scenes/studio/${sceneTitleSlug(scene.studio)}/${createPerformerSlug(performer.name)}`}
                          aria-label={`${collectionExtraCounts.studio} extra scenes under this Network/Studio`}
                        >
                          [+{collectionExtraCounts.studio}]
                        </Link>
                      ) : null}
                    </span>
                  </span>
                ) : null}
                {scene.site ? (
                  <span className="scene-detail__fact scene-detail__fact--text">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3Z" />
                    </svg>
                    <span className="scene-detail__fact-copy">
                      <strong>Site:</strong>
                      <Link href={`/scenes/site/${sceneTitleSlug(scene.site)}`}>
                        {scene.site}
                      </Link>
                      {collectionExtraCounts.site ? (
                        <Link
                          className="scene-detail__extra-count"
                          href={`/scenes/site/${sceneTitleSlug(scene.site)}/${createPerformerSlug(performer.name)}`}
                          aria-label={`${collectionExtraCounts.site} extra scenes under this Site/Webserie`}
                        >
                          [+{collectionExtraCounts.site}]
                        </Link>
                      ) : null}
                    </span>
                  </span>
                ) : null}
              </div>
            ) : null}
            {categoryEntries.length ? (
              <div className="scene-detail__text-row scene-detail__categories-row">
                <span className="scene-detail__categories">
                  {categoryEntries.map(([label, tags]) => (
                    <span key={label}>
                      <strong>{label}:</strong>{" "}
                      {tags.map((tag, tagIndex) => (
                        <span key={`${label}-${tag}-${tagIndex}`}>
                          {tagIndex > 0 ? ", " : null}
                          <CollectionValueLink
                            href={`/scenes/tags/${sceneTitleSlug(label)}/${sceneTitleSlug(tag)}`}
                            value={tag}
                            returnLabel="Back to scene"
                            returnHref={sceneDetailHref}
                          />
                        </span>
                      ))}
                    </span>
                  ))}
                </span>
              </div>
            ) : null}
            {story ? (
              <div className="scene-detail__text-row scene-detail__story-row">
                <span>
                  {storyParts.map((part, index) => {
                    const directoryPerformer = directoryPerformersByName.get(
                      part.toLocaleLowerCase(),
                    );
                    return directoryPerformer ? (
                      <Link
                        key={`story-${index}`}
                        href={`/${categoryPaths[directoryPerformer.category as Category]}/${createPerformerSlug(directoryPerformer.name)}`}
                      >
                        {part}
                      </Link>
                    ) : (
                      <span key={`story-${index}`}>{part}</span>
                    );
                  })}
                </span>
              </div>
            ) : null}
            {/* <button className="scene-detail__watch" type="button">
              Open full-length video <span aria-hidden="true">↗</span>
            </button> */}
          </div>
        </div>

        {role === "editor" ? renderSceneActions("mobile") : null}

        <SceneVideoStills images={scene.videoStills} title={scene.title} />

        <section
          className="scene-detail__metadata"
          aria-labelledby="scene-metadata-title"
        >
          <h2 id="scene-metadata-title">Scene Metadata</h2>
          <dl>
            <div className="scene-detail__metadata-column">
              {leftMetadataLabels.map(renderMetadataField)}
            </div>
            <div className="scene-detail__metadata-column">
              {rightMetadataLabels.map(renderMetadataField)}
            </div>
            <div className="scene-detail__metadata-row scene-detail__metadata-row--full">
              <dt>TeleLabel</dt>
              <dd className="scene-detail__telelabel-value">
                <span>{teleLabel || "—"}</span>
                {teleLabel ? <CopyToClipboardButton value={teleLabel} /> : null}
              </dd>
            </div>
          </dl>
        </section>
      </article>
    </main>
  );
}
