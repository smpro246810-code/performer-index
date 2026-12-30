import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SceneForm } from "@/components/create-scene-form";
import { FormPageSkeleton } from "@/components/form-page-skeleton";
import { requireEditor } from "@/lib/auth/roles";
import { getPerformerById, performerSlug } from "@/lib/performers";
import { getSceneDropdownOptions } from "@/lib/scene-options";
import { SceneDetailBack } from "@/components/scene-detail-back";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Create Scene" };

export default function NewScenePage(props: {
  searchParams: Promise<{ performerId?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<FormPageSkeleton kind="scene" action="create" />}>
      <NewSceneContent searchParams={props.searchParams} />
    </Suspense>
  );
}

async function NewSceneContent({
  searchParams,
}: {
  searchParams: Promise<{ performerId?: string | string[] }>;
}) {
  await requireEditor();
  const params = await searchParams;
  const performerId = Array.isArray(params.performerId)
    ? params.performerId[0]
    : params.performerId;
  if (!performerId) notFound();
  const performer = await getPerformerById(performerId);
  if (!performer) notFound();
  const sceneOptions = await getSceneDropdownOptions();

  const categoryPath = {
    pornstars: "pornstar",
    "of-models": "model",
    celebrities: "celeb",
  }[performer.category];
  const profilePath = `/${categoryPath}/${performerSlug(performer.name)}`;
  return (
    <main className="site-shell scene-create-page">
      <header className="scene-create-heading">
        <SceneDetailBack
          className="scene-create-back"
          href={`${profilePath}#scenes`}
        >
          ← Back to {performer.name}’s scenes
        </SceneDetailBack>
        {/* <p className="eyebrow eyebrow--muted">SCENE WORKSPACE</p> */}
        <h1>Create Scene</h1>
        <p>
          Enter the scene details below. {performer.name} will be linked as the
          main performer automatically.
        </p>
      </header>
      <SceneForm
        performerId={performer.id}
        cancelHref={`${profilePath}#scenes`}
        distributors={sceneOptions.distributors}
        studiosByDistributor={sceneOptions.studiosByDistributor}
      />
    </main>
  );
}
