import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SceneGrid } from "@/components/scene-grid";
import { GridLoadingProvider } from "@/components/grid-loading";
import { SceneCollectionSkeleton } from "@/components/scene-collection-skeleton";
import { getPerformerBySlug } from "@/lib/performers";
import {
  getScenesForPairing,
  resolvePairingPartnerName,
  type SceneFilters,
} from "@/lib/scenes";
import { getCurrentRole } from "@/lib/auth/roles";
import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ pair: string }>;
}): Promise<Metadata> {
  const { pair } = await params;
  let decodedPair = pair;
  try {
    decodedPair = decodeURIComponent(pair);
  } catch {
    // Use the route parameter as supplied when it is already decoded.
  }
  const slugs = decodedPair.includes("_")
    ? decodedPair.split("_")
    : decodedPair.split("&");
  if (slugs.length !== 2 || !slugs[0] || !slugs[1]) {
    return { title: "Performer Pairing" };
  }
  const first = await getPerformerBySlug(slugs[0]);
  if (!first) return { title: "Performer Pairing" };
  const second = await getPerformerBySlug(slugs[1]);
  const partnerName =
    second?.name ??
    (await resolvePairingPartnerName(first.name, first.category, slugs[1]));
  return {
    title: partnerName
      ? `${first.name} & ${partnerName} Scenes`
      : "Performer Pairing",
  };
}

type SearchParams = Record<string, string | string[] | undefined>;

export default async function ScenePairingPage({
  params,
  searchParams,
}: {
  params: Promise<{ pair: string }>;
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<SceneCollectionSkeleton />}>
      <ScenePairingContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ScenePairingContent({
  params,
  searchParams,
}: {
  params: Promise<{ pair: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ pair }, query] = await Promise.all([params, searchParams]);
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
  const all = (value: string | string[] | undefined) =>
    (Array.isArray(value) ? value : value ? [value] : []).filter(Boolean);
  let decodedPair = pair;
  try {
    decodedPair = decodeURIComponent(pair);
  } catch {
    // The route parameter remains usable if it is already decoded.
  }
  const slugs = decodedPair.includes("_")
    ? decodedPair.split("_")
    : decodedPair.split("&");
  if (slugs.length !== 2 || !slugs[0] || !slugs[1]) notFound();

  const mainPerformer = await getPerformerBySlug(slugs[0]);
  if (!mainPerformer) notFound();
  const partnerPerformer = await getPerformerBySlug(slugs[1]);
  const partnerName =
    partnerPerformer?.name ??
    (await resolvePairingPartnerName(
      mainPerformer.name,
      mainPerformer.category,
      slugs[1],
    ));
  if (!partnerName) notFound();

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
  const result = await getScenesForPairing(
    mainPerformer.name,
    mainPerformer.category,
    partnerName,
    filters,
    mainPerformer.fields.Gender,
  );
  const role = await getCurrentRole();
  const path = `/scenes/pairings/${pair}`;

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
        </header>
        <section className="scene-collection-heading">
          <p className="eyebrow eyebrow--muted">PERFORMER PAIRING</p>
          <div className="scene-collection-title-row">
            <h1>
              {mainPerformer.name} &amp; {partnerName}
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
          performerName={mainPerformer.name}
          category={mainPerformer.category}
          path={path}
          heading={null}
          showCount={false}
          showData18Sort={false}
          collectionFilterMode="performer"
          excludedPerformerNames={[mainPerformer.name, partnerName]}
          showExtraCounts={false}
          canFavorite={role === "editor"}
        />
      </main>
    </GridLoadingProvider>
  );
}
