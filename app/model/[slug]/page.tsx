import { PerformerProfilePage } from "@/components/performer-profile-page";
import { performerPageMetadata } from "@/lib/page-metadata";

export async function generateMetadata({ params }: PageProps<"/model/[slug]">) {
  const { slug } = await params;
  return performerPageMetadata(slug, "of-models");
}

export default function ModelProfile({
  params,
  searchParams,
}: PageProps<"/model/[slug]">) {
  return (
    <PerformerProfilePage
      params={params}
      searchParams={searchParams}
      expectedCategory="of-models"
    />
  );
}
