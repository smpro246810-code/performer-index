import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SceneGrid } from "@/components/scene-grid";
import { GridLoadingProvider } from "@/components/grid-loading";
import { SceneCollectionSkeleton } from "@/components/scene-collection-skeleton";
import { CollectionBackButton } from "@/components/collection-navigation";
import { getPerformerBySlug } from "@/lib/performers";
import {
  getScenesForPerformer,
  resolvePerformerCollectionValue,
  type SceneFilters,
} from "@/lib/scenes";
import { getCurrentRole } from "@/lib/auth/roles";
import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ site: string; performer: string }>;
}): Promise<Metadata> {
  const { site, performer: slug } = await params;
  const performer = await getPerformerBySlug(slug);
  const value = performer
    ? await resolvePerformerCollectionValue(
        "site",
        performer.name,
        performer.category,
        site,
      )
    : null;
  return {
    title:
      value && performer
        ? `${value} - ${performer.name} Scenes`
        : "Site Performer Scenes",
  };
}

type SearchParams = Record<string, string | string[] | undefined>;

export default function SitePerformerScenePage({
  params,
  searchParams,
}: {
  params: Promise<{ site: string; performer: string }>;
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<SceneCollectionSkeleton />}>
      <SitePerformerSceneContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function SitePerformerSceneContent({
  params,
  searchParams,
}: {
  params: Promise<{ site: string; performer: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ site, performer: performerSlug }, query] = await Promise.all([
    params,
    searchParams,
  ]);
  const performer = await getPerformerBySlug(performerSlug);
  if (!performer) notFound();
  const value = await resolvePerformerCollectionValue(
    "site",
    performer.name,
    performer.category,
    site,
  );
  if (!value) notFound();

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
  const result = await getScenesForPerformer(
    performer.name,
    performer.category,
    filters,
  );
  const role = await getCurrentRole();
  const path = `/scenes/site/${site}/${performerSlug}`;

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
          <p className="eyebrow eyebrow--muted">SITE/WEBSERIE PAIRING</p>
          <div className="scene-collection-title-row">
            <h1>
              {value} - {performer.name}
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
          performerName={performer.name}
          category={performer.category}
          path={path}
          heading={null}
          showCount={false}
          showData18Sort={false}
          collectionFilterMode="site"
          showSite={false}
          canFavorite={role === "editor"}
        />
      </main>
    </GridLoadingProvider>
  );
}
