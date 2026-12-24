import { PerformerProfilePage } from "@/components/performer-profile-page";

export default function PornstarProfile({
  params,
}: PageProps<"/pornstar/[slug]">) {
  return <PerformerProfilePage params={params} expectedCategory="pornstars" />;
}
