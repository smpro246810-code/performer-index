import { redirect } from "next/navigation";

export default async function LegacySceneTagPage({
  params,
}: {
  params: Promise<{ category: string; tag: string }>;
}): Promise<never> {
  const { category, tag } = await params;
  redirect(`/scenes/tags/${category}/${tag}`);
}
