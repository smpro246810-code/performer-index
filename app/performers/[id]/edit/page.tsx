import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CreatePerformerForm } from "@/components/create-performer-form";
import { getPerformerCustomOptions } from "@/lib/custom-options";
import { requireEditor } from "@/lib/auth/roles";
import { getPerformerById, performerSlug } from "@/lib/performers";
import type { PerformerFormValues } from "@/lib/performer-form-schema";

export default function EditPerformerPage(props: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="site-shell performer-create-page">
          <p role="status">Loading performer form…</p>
        </main>
      }
    >
      <EditPerformerContent params={props.params} />
    </Suspense>
  );
}

async function EditPerformerContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireEditor();
  const { id } = await params;
  const [performer, options] = await Promise.all([
    getPerformerById(id),
    getPerformerCustomOptions(),
  ]);
  if (!performer) notFound();

  const profilePath = `/${performer.category === "of-models" ? "model" : performer.category === "celebrities" ? "celeb" : "pornstar"}/${encodeURIComponent(performerSlug(performer.name))}`;

  return (
    <main className="site-shell performer-create-page">
      <div className="performer-create-page__heading">
        <Link className="performer-create-page__back" href={profilePath}>
          ← Back to profile
        </Link>
        <h1>Update performer</h1>
        <p>Update {performer.name}&apos;s profile information.</p>
      </div>
      <CreatePerformerForm
        options={options}
        performerId={performer.id}
        cancelHref={profilePath}
        initialValues={performer.fields as Partial<PerformerFormValues>}
      />
    </main>
  );
}
