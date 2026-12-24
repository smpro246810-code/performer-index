import { PerformerProfilePage } from "@/components/performer-profile-page";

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
