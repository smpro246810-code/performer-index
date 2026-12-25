import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Category = "pornstars" | "of-models" | "celebrities";

export const categoryLabels = {
  pornstars: "Pornstars",
  "of-models": "OF Models",
  celebrities: "Celebs",
} as const;

export const categoryBadgeLabels = {
  pornstars: "Pornstar",
  "of-models": "OF Model",
  celebrities: "Celeb",
} as const;

export function performerSlug(name: string): string {
  return name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
}

export type PerformerSort = "age" | "name";
export type Performer = {
  id: string;
  category: Category;
  name: string;
  imageUrls: string[];
  fields: Record<string, string>;
};

type PerformerRow =
  import("@/lib/supabase/database.types").Database["public"]["Tables"]["Performers"]["Row"];
type ListPerformersInput = {
  q?: string;
  category?: string;
  nationality?: string[];
  ethnicity?: string[];
  bodyType?: string[];
  bodyShape?: string[];
  breastType?: string[];
  breastImplantType?: string[];
  breastSize?: string[];
  breastShape?: string[];
  bootyType?: string[];
  bootySize?: string[];
  bootyShape?: string[];
  ageGroup?: string[];
  sort?: string;
  direction?: string;
  page?: number;
  pageSize?: number;
};

const pageSizeLimit = 100;

function categoryFromValue(value: string): Category {
  const normalized = value.toLocaleLowerCase().replace(/[\s_]+/g, "-");
  if (normalized.includes("celeb")) return "celebrities";
  if (
    normalized.includes("model") ||
    normalized.includes("onlyfans") ||
    normalized === "of"
  )
    return "of-models";
  return "pornstars";
}

function toFieldStrings(row: PerformerRow): Record<string, string> {
  const fields = Object.fromEntries(
    Object.entries(row).map(([key, value]) => [
      key,
      value == null
        ? ""
        : Array.isArray(value)
          ? value.join("\n")
          : String(value),
    ]),
  );
  fields["Other Names"] = (row.Aliases ?? []).join("\n");
  fields.Category = categoryFromValue(row.Category);
  fields["Image URL"] = (row["Profile Image URLs"] ?? []).join("\n");
  fields.Others = (row["Other Sites"] ?? []).join("\n");
  return fields;
}

function toPerformer(row: PerformerRow): Performer {
  return {
    id: row.id,
    category: categoryFromValue(row.Category),
    name: row.Name,
    imageUrls: row["Profile Image URLs"] ?? [],
    fields: toFieldStrings(row),
  };
}

function normalizeValues(values: string[] | undefined) {
  return [
    ...new Set(
      (values ?? [])
        .map((value) => value.trim().toLocaleLowerCase())
        .filter(Boolean),
    ),
  ];
}

async function getAuthenticatedClient() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/login");
  return supabase;
}

async function allPerformers() {
  const supabase = await getAuthenticatedClient();
  const batchSize = 500;
  const rows: PerformerRow[] = [];
  for (let from = 0; ; from += batchSize) {
    const { data, error } = await supabase
      .from("Performers")
      .select("*")
      .order("id")
      .range(from, from + batchSize - 1);
    if (error) throw new Error(`Could not load performers: ${error.message}`);
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < batchSize) break;
  }
  return rows;
}

export async function listPerformers(input: ListPerformersInput = {}) {
  const data = await allPerformers();

  const query = input.q?.trim().toLocaleLowerCase() ?? "";
  const filters: Array<[string, string[]]> = [
    ["Nationality", normalizeValues(input.nationality)],
    ["Ethnicity", normalizeValues(input.ethnicity)],
    ["Body Type", normalizeValues(input.bodyType)],
    ["Body Shape", normalizeValues(input.bodyShape)],
    ["Breast Type", normalizeValues(input.breastType)],
    ["Breast Implant Type", normalizeValues(input.breastImplantType)],
    ["Breast Size", normalizeValues(input.breastSize)],
    ["Breast Shape", normalizeValues(input.breastShape)],
    ["Booty Type", normalizeValues(input.bootyType)],
    ["Booty Size", normalizeValues(input.bootySize)],
    ["Booty Shape", normalizeValues(input.bootyShape)],
    ["Age Group", normalizeValues(input.ageGroup)],
  ];
  let rows = data.filter((row) => {
    const performer = toPerformer(row);
    if (
      input.category &&
      input.category !== "all" &&
      performer.category !== input.category
    )
      return false;
    if (
      query &&
      ![row.Name, ...(row.Aliases ?? [])].some((text) =>
        text.toLocaleLowerCase().includes(query),
      )
    )
      return false;
    return filters.every(
      ([key, selected]) =>
        !selected.length ||
        selected.some((value) => {
          const rowValue = row[key as keyof PerformerRow];
          return (Array.isArray(rowValue) ? rowValue : [rowValue]).some(
            (item) =>
              typeof item === "string" && item.toLocaleLowerCase() === value,
          );
        }),
    );
  });

  const categoryCounts = {
    pornstars: 0,
    "of-models": 0,
    celebrities: 0,
  } satisfies Record<Category, number>;
  for (const row of data) categoryCounts[categoryFromValue(row.Category)]++;
  const sort = input.sort === "age" ? "age" : "name";
  const direction = input.direction === "desc" ? -1 : 1;
  rows.sort((a, b) =>
    sort === "age"
      ? ((a.Age ?? Number.MAX_SAFE_INTEGER) -
          (b.Age ?? Number.MAX_SAFE_INTEGER)) *
          direction || a.Name.localeCompare(b.Name)
      : a.Name.localeCompare(b.Name) * direction,
  );

  const pageSize = Math.min(pageSizeLimit, Math.max(1, input.pageSize ?? 24));
  const total = rows.length;
  const totalPages = Math.ceil(total / pageSize);
  const page = Math.min(
    Math.max(1, Math.floor(input.page ?? 1)),
    Math.max(1, totalPages),
  );
  rows = rows.slice((page - 1) * pageSize, page * pageSize);
  return {
    records: rows.map(toPerformer),
    total,
    page,
    pageSize,
    totalPages,
    categoryCounts,
  };
}

export async function getPerformerById(
  id: string,
): Promise<Performer | undefined> {
  const supabase = await getAuthenticatedClient();
  const { data, error } = await supabase
    .from("Performers")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error)
    throw new Error(`Could not load performer profile: ${error.message}`);
  return data ? toPerformer(data) : undefined;
}

export async function getPerformerBySlug(
  slug: string,
): Promise<Performer | undefined> {
  const normalizedSlug = slug.toLowerCase();
  if (!/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(normalizedSlug))
    return undefined;
  const data = await allPerformers();
  const match = data.find((row) =>
    [row.Name, ...(row.Aliases ?? [])].some(
      (name) => performerSlug(name) === normalizedSlug,
    ),
  );
  return match ? toPerformer(match) : undefined;
}

export async function findPerformerDirectoryEntries(names: string[]) {
  const requestedNames = new Set(
    names.map((name) => name.trim().toLocaleLowerCase()).filter(Boolean),
  );
  if (!requestedNames.size) return [];
  const supabase = await getAuthenticatedClient();
  const { data, error } = await supabase
    .from("Performers")
    .select("Name,Category");
  if (error)
    throw new Error(`Could not find scene performers: ${error.message}`);
  return (data ?? [])
    .filter((entry) =>
      requestedNames.has(entry.Name.trim().toLocaleLowerCase()),
    )
    .map((entry) => ({
      name: entry.Name,
      category: categoryFromValue(entry.Category),
    }));
}
