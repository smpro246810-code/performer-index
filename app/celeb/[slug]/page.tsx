import { PerformerProfilePage } from "@/components/performer-profile-page";

export default function CelebProfile({ params }: PageProps<"/celeb/[slug]">) {
  return (
    <PerformerProfilePage params={params} expectedCategory="celebrities" />
  );
}
