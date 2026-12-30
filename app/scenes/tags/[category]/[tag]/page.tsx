import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CollectionBackButton } from "@/components/collection-navigation";
import { GridLoadingProvider } from "@/components/grid-loading";
import { SceneCollectionSkeleton } from "@/components/scene-collection-skeleton";
import { SceneGrid } from "@/components/scene-grid";
import { getCurrentRole } from "@/lib/auth/roles";
import {
  getScenesForCollection,
  resolveSceneTag,
  sceneTitleSlug,
  type SceneFilters,
} from "@/lib/scenes";
import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; tag: string }>;
}): Promise<Metadata> {
  const { category, tag } = await params;
  const resolved = await resolveSceneTag(category, tag);
  return {
    title: resolved
      ? `${resolved.category}: ${resolved.tag} Scenes`
      : "Tagged Scenes",
  };
}

type SearchParams = Record<string, string | string[] | undefined>;

export default function SceneTagCollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string; tag: string }>;
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<SceneCollectionSkeleton />}>
      <SceneTagCollectionContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function SceneTagCollectionContent({
  params,
  searchParams,
}: {
  params: Promise<{ category: string; tag: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ category, tag }, query] = await Promise.all([params, searchParams]);
  const resolved = await resolveSceneTag(category, tag);
  if (
    !resolved ||
    sceneTitleSlug(resolved.category) !== category ||
    sceneTitleSlug(resolved.tag) !== tag
  )
    notFound();

  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
  const all = (value: string | string[] | undefined) =>
    (Array.isArray(value) ? value : value ? [value] : []).filter(Boolean);
  const filters: SceneFilters = {
    q: first(query.q).trim(),
    maleTagPartner: all(query.maleTagPartner),
    femaleTagPartner: all(query.femaleTagPartner),
    networkStudio: all(query.networkStudio),
    siteWebserie: all(query.siteWebserie),
    sceneTags: all(query.sceneTag),
    sceneType: all(query.sceneType),
    dataColumns: all(query.dataColumns),
    dataMode: all(query.dataMode).includes("missing") ? "missing" : "has",
    sort:
      first(query.sort) === "data18-id"
        ? "created_at"
        : first(query.sort) || "created_at",
    direction: first(query.direction) || "asc",
    page: Math.max(1, Number.parseInt(first(query.page), 10) || 1),
  };
  const result = await getScenesForCollection(
    "tag",
    resolved.tag,
    filters,
    resolved.category,
  );
  const role = await getCurrentRole();
  const path = `/scenes/tags/${category}/${tag}`;

  return (
    <GridLoadingProvider>
      <main className="site-shell scene-collection-page">
        <header className="site-header">
          <Link className="brand" href="/" aria-label="Performer Index home">
            <span className="brand__mark" aria-hidden="true">
              pi
            </span>
            <span className="brand__name">
              performer<span>index</span>
            </span>
          </Link>
          <CollectionBackButton />
        </header>
        <section className="scene-collection-heading">
          <p className="eyebrow eyebrow--muted">SCENE COLLECTION</p>
          <div className="scene-collection-title-row">
            <h1>
              {resolved.category}: {resolved.tag}
            </h1>
            <span className="scene-collection-count">
              <strong>{result.total.toLocaleString()}</strong>{" "}
              {result.total === 1 ? "scene" : "scenes"}
            </span>
          </div>
        </section>
        <SceneGrid
          result={result}
          filters={filters}
          path={path}
          heading={null}
          showCount={false}
          showData18Sort={false}
          showExtraCounts={false}
          collectionFilterMode="tag"
          tagCategory={resolved.category}
          tagValue={resolved.tag}
          canFavorite={role === "editor"}
        />
      </main>
    </GridLoadingProvider>
  );
}
