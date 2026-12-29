import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SceneDetailBack } from "@/components/scene-detail-back";
import { SceneForm } from "@/components/create-scene-form";
import { FormPageSkeleton } from "@/components/form-page-skeleton";
import { requireEditor } from "@/lib/auth/roles";
import {
  getPerformerBySlug,
  performerSlug,
  type Category,
} from "@/lib/performers";
import { getSceneDropdownOptions } from "@/lib/scene-options";
import { getSceneForPerformer, sceneTitleSlug } from "@/lib/scenes";
import type { SceneFormValues } from "@/lib/scene-form-schema";

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function lines(value: unknown): string {
  return Array.isArray(value)
    ? value
        .filter((item): item is string => typeof item === "string")
        .join("\n")
    : typeof value === "string"
      ? value
      : "";
}

export default function EditScenePage(props: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<FormPageSkeleton kind="scene" action="update" />}>
      <EditSceneContent
        params={props.params}
        searchParams={props.searchParams}
      />
    </Suspense>
  );
}

async function EditSceneContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  await requireEditor();
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const performerNameSlug = firstValue(query.performer);
  const categoryValue = firstValue(query.category);
  const sceneId = firstValue(query.id);
  if (
    !performerNameSlug ||
    !sceneId ||
    !["pornstars", "of-models", "celebrities"].includes(categoryValue)
  )
    notFound();

  const category = categoryValue as Category;
  const performer = await getPerformerBySlug(performerNameSlug);
  if (!performer || performer.category !== category) notFound();
  const [scene, options] = await Promise.all([
    getSceneForPerformer(performer.name, category, sceneId),
    getSceneDropdownOptions(),
  ]);
  if (!scene || sceneTitleSlug(scene.title) !== slug) notFound();

  const row = scene.metadata ?? {};
  const duration = typeof row.Duration === "number" ? row.Duration : null;
  const initialValues: Partial<SceneFormValues> = {
    title: scene.title,
    releaseDate: scene.releaseDate.slice(0, 10),
    durationHours: duration === null ? "" : String(Math.floor(duration / 3600)),
    durationMinutes:
      duration === null ? "" : String(Math.floor((duration % 3600) / 60)),
    durationSeconds: duration === null ? "" : String(duration % 60),
    studio: scene.studio,
    site: scene.site,
    thumbnailUrls: lines(row["Thumbnail URLs"]),
    videoStillUrls: lines(row["Video Stills URLs"]),
    pictureSets: lines(row["Picture Sets"]),
    sourceUrl: typeof row["Source URL"] === "string" ? row["Source URL"] : "",
    videoLinks: lines(row["Video Links"]),
    data18Urls: lines(row["Data18/IAFD URL"]),
    telegramLink:
      typeof row["Telegram Link"] === "string" ? row["Telegram Link"] : "",
    isVrVideo:
      row["Is VR Video?"] === true
        ? "true"
        : row["Is VR Video?"] === false
          ? "false"
          : "",
    teleSave:
      row["TeleSave?"] === true
        ? "true"
        : row["TeleSave?"] === false
          ? "false"
          : "",
    maleTagPartners: lines(row["Male Tag Partners"]),
    femaleTagPartners: lines(row["Female Tag Partners"]),
    transTagPartners: lines(row["Trans Tag Partners"]),
  };

  const detailParams = new URLSearchParams({
    performer: performerSlug(performer.name),
    category,
    id: sceneId,
  });
  const detailHref = `/scenes/${slug}?${detailParams.toString()}`;

  return (
    <main className="site-shell scene-create-page">
      <header className="scene-create-heading">
        <SceneDetailBack className="scene-create-back" href={detailHref}>
          ← Back to scene
        </SceneDetailBack>
        <h1>Edit Scene</h1>
        <p>
          Update this scene&apos;s details. {performer.name} will remain linked
          as the main performer.
        </p>
      </header>
      <SceneForm
        performerId={performer.id}
        sceneId={sceneId}
        cancelHref={detailHref}
        distributors={options.distributors}
        studiosByDistributor={options.studiosByDistributor}
        initialValues={initialValues}
      />
    </main>
  );
}
