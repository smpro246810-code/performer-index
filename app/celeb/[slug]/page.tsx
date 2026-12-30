import { PerformerProfilePage } from "@/components/performer-profile-page";
import { performerPageMetadata } from "@/lib/page-metadata";

export async function generateMetadata({ params }: PageProps<"/celeb/[slug]">) {
  const { slug } = await params;
  return performerPageMetadata(slug, "celebrities");
}

export default function CelebProfile({
  params,
  searchParams,
}: PageProps<"/celeb/[slug]">) {
  return (
    <PerformerProfilePage
      params={params}
      searchParams={searchParams}
      expectedCategory="celebrities"
    />
  );
}
