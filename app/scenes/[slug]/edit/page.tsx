import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { FormPageSkeleton } from "@/components/form-page-skeleton";

export default function EditScenePage(props: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<FormPageSkeleton kind="scene" action="update" />}>
      <LegacyEditSceneContent params={props.params} />
    </Suspense>
  );
}

async function LegacyEditSceneContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<never> {
  const { slug } = await params;
  if (!slug) notFound();
  redirect(`/scene/${slug}/edit`);
}
