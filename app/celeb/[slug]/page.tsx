import { PerformerProfilePage } from "@/components/performer-profile-page";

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
