import { PerformerProfilePage } from "@/components/performer-profile-page";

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
