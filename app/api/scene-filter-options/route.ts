import { getPerformerBySlug, type Category } from "@/lib/performers";
import { getScenesForPerformer } from "@/lib/scenes";

const validCategories = new Set<Category>([
  "pornstars",
  "of-models",
  "celebrities",
]);

export async function GET(request: Request) {
  const url = new URL(request.url);
  const slug = url.searchParams.get("performer")?.trim() ?? "";
  const categoryValue = url.searchParams.get("category") ?? "";
  const networkStudio = url.searchParams
    .getAll("networkStudio")
    .map((value) => value.trim())
    .filter(Boolean)
    .slice(0, 100);

  if (
    !slug ||
    slug.length > 160 ||
    !validCategories.has(categoryValue as Category) ||
    networkStudio.length === 0
  ) {
    return Response.json({ siteWebserie: [] }, { status: 400 });
  }

  const category = categoryValue as Category;
  const performer = await getPerformerBySlug(slug);
  if (!performer || performer.category !== category) {
    return Response.json({ siteWebserie: [] }, { status: 404 });
  }

  const result = await getScenesForPerformer(performer.name, category, {
    networkStudio,
    pageSize: 1,
  });

  return Response.json(
    { siteWebserie: result.filterOptions.siteWebserie },
    { headers: { "Cache-Control": "no-store" } },
  );
}
