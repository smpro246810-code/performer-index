import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getPerformerById, performerSlug } from "@/lib/performers";

async function LegacyPerformerContent({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<never> {
  const { id } = await params;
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
    <Suspense
      fallback={
        <div className="detail-loading" role="status">
          Loading profile…
        </div>
      }
    >
      <LegacyPerformerContent params={params} />
    </Suspense>
  );
}
