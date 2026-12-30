import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SceneDetailBack } from "@/components/scene-detail-back";
import { SceneForm } from "@/components/create-scene-form";
import { FormPageSkeleton } from "@/components/form-page-skeleton";
import { requireEditor } from "@/lib/auth/roles";
import { getSceneDropdownOptions } from "@/lib/scene-options";
import { getSceneByTitleSlug, sceneTitleSlug } from "@/lib/scenes";
import type { SceneFormValues } from "@/lib/scene-form-schema";
import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await getSceneByTitleSlug(slug);
  return { title: resolved ? `Edit ${resolved.scene.title}` : "Edit Scene" };
}

export default function EditSceneByTitlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<FormPageSkeleton kind="scene" action="update" />}>
      <EditSceneByTitleContent params={params} />
    </Suspense>
  );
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

async function EditSceneByTitleContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await requireEditor();
  const { slug } = await params;
  const resolved = await getSceneByTitleSlug(slug);
  if (!resolved || sceneTitleSlug(resolved.scene.title) !== slug) notFound();
  const { scene, performer } = resolved;
  const options = await getSceneDropdownOptions();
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
  const detailHref = `/scene/${slug}`;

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
        sceneId={scene.id}
        cancelHref={detailHref}
        distributors={options.distributors}
        studiosByDistributor={options.studiosByDistributor}
        initialValues={initialValues}
      />
    </main>
  );
}
