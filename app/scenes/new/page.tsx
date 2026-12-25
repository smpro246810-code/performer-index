import Link from "next/link";
import { notFound } from "next/navigation";
import { CreateSceneForm } from "@/components/create-scene-form";
import { requireEditor } from "@/lib/auth/roles";
import { getPerformerById, performerSlug } from "@/lib/performers";

export default async function NewScenePage({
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

  const categoryPath = {
    pornstars: "pornstar",
    "of-models": "model",
    celebrities: "celeb",
  }[performer.category];
  const profilePath = `/${categoryPath}/${performerSlug(performer.name)}`;
  return (
    <main className="site-shell scene-create-page">
      <header className="scene-create-heading">
        <Link className="scene-create-back" href={`${profilePath}#scenes`}>
          ← Back to {performer.name}’s scenes
        </Link>
        {/* <p className="eyebrow eyebrow--muted">SCENE WORKSPACE</p> */}
        <h1>Create scene</h1>
        <p>Enter the scene details below. {performer.name} will be linked as the main performer automatically.</p>
      </header>
      <CreateSceneForm
        performerId={performer.id}
        cancelHref={`${profilePath}#scenes`}
      />
    </main>
  );
}
