import { PerformerProfilePage } from "@/components/performer-profile-page";

export default function ModelProfile({ params }: PageProps<"/model/[slug]">) {
  return <PerformerProfilePage params={params} expectedCategory="of-models" />;
}
