import type { Metadata } from "next";
import { getPerformerBySlug, type Category } from "@/lib/performers";

export async function performerPageMetadata(
  slug: string,
  category: Category,
): Promise<Metadata> {
  return { title: await performerPageTitle(slug, category) };
}

export async function performerPageTitle(
  slug: string,
  category: Category,
): Promise<string> {
  const performer = await getPerformerBySlug(slug);
  return performer?.category === category
    ? performer.name
    : category === "celebrities"
      ? "Celebrity Profile"
      : category === "of-models"
        ? "Model Profile"
        : "Pornstar Profile";
}
