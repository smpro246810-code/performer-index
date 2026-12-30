import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SceneGrid } from "@/components/scene-grid";
import { GridLoadingProvider } from "@/components/grid-loading";
import { SceneCollectionSkeleton } from "@/components/scene-collection-skeleton";
import { CollectionBackButton } from "@/components/collection-navigation";
import {
  getScenesForCollection,
  resolveSceneCollectionValue,
  sceneTitleSlug,
  type SceneFilters,
} from "@/lib/scenes";
import { getCurrentRole } from "@/lib/auth/roles";
import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ site: string }>;
}): Promise<Metadata> {
  const { site } = await params;
  const value = await resolveSceneCollectionValue("site", site);
  return { title: value ? `${value} Scenes` : "Site Scenes" };
}

type SearchParams = Record<string, string | string[] | undefined>;

export default function SiteScenePage({
  params,
  searchParams,
}: {
  params: Promise<{ site: string }>;
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<SceneCollectionSkeleton />}>
      <SiteSceneContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function SiteSceneContent({
  params,
  searchParams,
}: {
  params: Promise<{ site: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ site }, query] = await Promise.all([params, searchParams]);
  const value = await resolveSceneCollectionValue("site", site);
  if (!value || sceneTitleSlug(value) !== site) notFound();
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
  const all = (value: string | string[] | undefined) =>
    (Array.isArray(value) ? value : value ? [value] : []).filter(Boolean);
  const filters: SceneFilters = {
    q: first(query.q).trim(),
    maleTagPartner: all(query.maleTagPartner),
    femaleTagPartner: all(query.femaleTagPartner),
    networkStudio: all(query.networkStudio),
    siteWebserie: [value],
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
  const result = await getScenesForCollection("site", value, filters);
  const role = await getCurrentRole();
  const path = `/scenes/site/${site}`;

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
          <p className="eyebrow eyebrow--muted">SITE/WEBSERIE</p>
          <div className="scene-collection-title-row">
            <h1>{value}</h1>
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
          collectionFilterMode="site"
          showStudio={false}
          showSite={false}
          canFavorite={role === "editor"}
        />
      </main>
    </GridLoadingProvider>
  );
}
