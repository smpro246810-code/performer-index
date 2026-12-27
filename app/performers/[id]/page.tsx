import { Suspense } from "react";
import { io } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { getPerformerById, performerSlug } from "@/lib/performers";
import { ProfileDetailSkeleton } from "@/components/profile-detail-skeleton";

async function LegacyPerformerContent({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<never> {
  const { id } = await params;
  await io();
  const performer = await getPerformerById(id);
  if (!performer) notFound();

  const routeSegment =
    performer.category === "of-models"
      ? "model"
      : performer.category === "celebrities"
        ? "celeb"
        : "pornstar";
  redirect(
    `/${routeSegment}/${encodeURIComponent(performerSlug(performer.name))}`,
  );
}

export default function LegacyPerformerProfile({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ProfileDetailSkeleton />}>
      <LegacyPerformerContent params={params} />
    </Suspense>
  );
}
