import { PerformerProfilePage } from "@/components/performer-profile-page";
import { performerPageMetadata } from "@/lib/page-metadata";

export async function generateMetadata({
  params,
}: PageProps<"/pornstar/[slug]">) {
  const { slug } = await params;
  return performerPageMetadata(slug, "pornstars");
}

export default function PornstarProfile({
  params,
  searchParams,
}: PageProps<"/pornstar/[slug]">) {
  return (
    <PerformerProfilePage
      params={params}
      searchParams={searchParams}
      expectedCategory="pornstars"
    />
  );
}
