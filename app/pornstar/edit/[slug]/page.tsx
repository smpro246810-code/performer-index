import { notFound } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { CreatePerformerForm } from "@/components/create-performer-form";
import { FormPageSkeleton } from "@/components/form-page-skeleton";
import { getPerformerCustomOptions } from "@/lib/custom-options";
import { performerPageTitle } from "@/lib/page-metadata";

export async function generateMetadata({
  params,
}: PageProps<"/pornstar/edit/[slug]">) {
  const { slug } = await params;
  return {
    title: `Edit ${await performerPageTitle(slug, "pornstars")} Profile`,
  };
}
import { requireEditor } from "@/lib/auth/roles";
import { getPerformerBySlug, performerSlug } from "@/lib/performers";
import type { PerformerFormValues } from "@/lib/performer-form-schema";

export default function EditPornstarPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<FormPageSkeleton kind="profile" action="update" />}>
      <EditPornstarContent params={params} />
    </Suspense>
  );
}

async function EditPornstarContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await requireEditor();
  const { slug } = await params;
  const performer = await getPerformerBySlug(slug);
  if (!performer || performer.category !== "pornstars") notFound();
  const options = await getPerformerCustomOptions();
  const profilePath = `/pornstar/${performerSlug(performer.name)}`;
  return (
    <main className="site-shell performer-create-page">
      <div className="performer-create-page__heading">
        <Link className="performer-create-page__back" href={profilePath}>
          ← Back to profile
        </Link>
        <h1>Edit Profile</h1>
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
