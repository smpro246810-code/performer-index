import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getPerformerById, performerSlug } from "@/lib/performers";
import { FormPageSkeleton } from "@/components/form-page-skeleton";
import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const performer = await getPerformerById(id);
  return {
    title: performer
      ? `Edit ${performer.name} Profile`
      : "Edit Performer Profile",
  };
}

export default function EditPerformerPage(props: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<FormPageSkeleton kind="profile" action="update" />}>
      <EditPerformerContent params={props.params} />
    </Suspense>
  );
}

async function EditPerformerContent({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<never> {
  const { id } = await params;
  const performer = await getPerformerById(id);
  if (!performer) notFound();
  const segment =
    performer.category === "of-models"
      ? "model"
      : performer.category === "celebrities"
        ? "celeb"
        : "pornstar";
  redirect(`/${segment}/edit/${performerSlug(performer.name)}`);
}
