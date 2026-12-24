import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Database, Json } from "@/lib/supabase/database.types";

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

type DirectoryRow = Database["public"]["Views"]["performer_directory"]["Row"];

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

function isJsonRecord(
  value: Json,
): value is { [key: string]: Json | undefined } {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toFieldStrings(value: Json): Record<string, string> {
  if (!isJsonRecord(value)) return {};

  return Object.fromEntries(
    Object.entries(value).map(([key, field]) => [
      key,
      field === null || field === undefined
        ? ""
        : typeof field === "string"
          ? field
          : JSON.stringify(field),
    ]),
  );
}

function toPerformer(row: DirectoryRow): Performer {
  const category: Category =
    row.category === "of-models" || row.category === "celebrities"
      ? row.category
      : "pornstars";
  const imageUrls =
    row.image_url
      ?.split(/\r?\n/)
      .map((url) => url.trim())
      .filter(Boolean) ?? [];

  return {
    id: row.id,
    category,
    name: row.name,
    imageUrls,
    fields: toFieldStrings(row.fields),
  };
}

function normalizeFilter(value: string | undefined): string {
  return (
    value
      ?.normalize("NFKC")
      .replace(/[^\p{L}\p{N}\s-]/gu, " ")
      .trim()
      .slice(0, 100) ?? ""
  );
}

function normalizeValues(values: string[] | undefined): string[] {
  return [
    ...new Set((values ?? []).map((value) => value.trim()).filter(Boolean)),
  ];
}

async function getAuthenticatedClient() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/login");
  return supabase;
}

export async function listPerformers(input: ListPerformersInput = {}) {
  const supabase = await getAuthenticatedClient();
  const requestedPage = Math.max(1, Math.floor(input.page ?? 1));
  const pageSize = Math.min(pageSizeLimit, Math.max(1, input.pageSize ?? 24));
  const query = normalizeFilter(input.q);
  const nationality = normalizeValues(input.nationality);
  const ethnicity = normalizeValues(input.ethnicity);
  const bodyType = normalizeValues(input.bodyType);
  const bodyShape = normalizeValues(input.bodyShape);
  const breastType = normalizeValues(input.breastType);
  const breastImplantType = normalizeValues(input.breastImplantType);
  const breastSize = normalizeValues(input.breastSize);
  const breastShape = normalizeValues(input.breastShape);
  const bootyType = normalizeValues(input.bootyType);
  const bootySize = normalizeValues(input.bootySize);
  const bootyShape = normalizeValues(input.bootyShape);
  const ageGroup = normalizeValues(input.ageGroup);
  const sort = input.sort === "age" ? "age" : "name";
  const sortAscending = input.direction !== "desc";

  const fetchPage = (page: number) => {
    let request = query
      ? supabase.rpc(
          "search_performers",
          { search_term: query },
          { count: "exact" },
        )
      : supabase.from("performer_directory").select("*", { count: "exact" });

    if (input.category && input.category !== "all") {
      request = request.eq("category", input.category);
    }
    if (nationality.length) request = request.in("nationality", nationality);
    if (ethnicity.length) request = request.in("ethnicity", ethnicity);
    if (bodyType.length) request = request.in("body_type", bodyType);
    if (bodyShape.length) request = request.in("body_shape", bodyShape);
    if (breastType.length) request = request.in("breast_type", breastType);
    if (breastImplantType.length) {
      request = request.in("breast_implant_type", breastImplantType);
    }
    if (breastSize.length) request = request.in("breast_size", breastSize);
    if (breastShape.length) request = request.in("breast_shape", breastShape);
    if (bootyType.length) request = request.in("booty_type", bootyType);
    if (bootySize.length) request = request.in("booty_size", bootySize);
    if (bootyShape.length) request = request.in("booty_shape", bootyShape);
    if (ageGroup.length) request = request.in("age_group", ageGroup);

    const orderColumn = sort === "age" ? "age_sort" : "name";
    return request
      .order(orderColumn, { ascending: sortAscending })
      .order("id", { ascending: true })
      .range((page - 1) * pageSize, page * pageSize - 1);
  };

  const [
    pageResponse,
    countResponse,
    pornstarsCount,
    ofModelsCount,
    celebsCount,
  ] = await Promise.all([
    fetchPage(requestedPage),
    supabase
      .from("performer_directory")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("performer_directory")
      .select("id", { count: "exact", head: true })
      .eq("category", "pornstars"),
    supabase
      .from("performer_directory")
      .select("id", { count: "exact", head: true })
      .eq("category", "of-models"),
    supabase
      .from("performer_directory")
      .select("id", { count: "exact", head: true })
      .eq("category", "celebrities"),
  ]);
  if (pageResponse.error) {
    throw new Error(`Could not load performers: ${pageResponse.error.message}`);
  }
  if (countResponse.error) {
    throw new Error(
      `Could not count performers: ${countResponse.error.message}`,
    );
  }
  if (pornstarsCount.error) {
    throw new Error(
      `Could not count Pornstars: ${pornstarsCount.error.message}`,
    );
  }
  if (ofModelsCount.error) {
    throw new Error(
      `Could not count OF Models: ${ofModelsCount.error.message}`,
    );
  }
  if (celebsCount.error) {
    throw new Error(`Could not count Celebs: ${celebsCount.error.message}`);
  }

  const total = pageResponse.count ?? 0;
  const totalPages = Math.ceil(total / pageSize);
  const page = Math.min(requestedPage, Math.max(1, totalPages));
  let rows = pageResponse.data;

  if (page !== requestedPage) {
    const correctedResponse = await fetchPage(page);
    if (correctedResponse.error) {
      throw new Error(
        `Could not load performers: ${correctedResponse.error.message}`,
      );
    }
    rows = correctedResponse.data;
  }

  return {
    records: rows.map(toPerformer),
    total,
    page,
    pageSize,
    totalPages,
    categoryCounts: {
      pornstars: pornstarsCount.count ?? 0,
      "of-models": ofModelsCount.count ?? 0,
      celebrities: celebsCount.count ?? 0,
    } satisfies Record<Category, number>,
  };
}

export async function getPerformerById(
  id: string,
): Promise<Performer | undefined> {
  const supabase = await getAuthenticatedClient();
  const { data, error } = await supabase
    .from("performer_directory")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load performer profile: ${error.message}`);
  }
  return data ? toPerformer(data) : undefined;
}

export async function getPerformerBySlug(
  slug: string,
): Promise<Performer | undefined> {
  const normalizedSlug = slug.toLowerCase();
  if (!/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(normalizedSlug)) {
    return undefined;
  }

  const supabase = await getAuthenticatedClient();
  const { data, error } = await supabase
    .from("performer_directory")
    .select("*")
    .ilike("name", normalizedSlug.split("-").join("%"))
    .order("id", { ascending: true });

  if (error) {
    throw new Error(`Could not load performer profile: ${error.message}`);
  }

  const match = data?.find((row) => performerSlug(row.name) === normalizedSlug);
  return match ? toPerformer(match) : undefined;
}

export async function findPerformerDirectoryEntries(names: string[]) {
  const requestedNames = new Set(
    names.map((name) => name.trim().toLocaleLowerCase()).filter(Boolean),
  );
  if (!requestedNames.size) return [];

  const supabase = await getAuthenticatedClient();
  const { data, error } = await supabase
    .from("performer_directory")
    .select("name, category");

  if (error) {
    throw new Error(`Could not find scene performers: ${error.message}`);
  }

  return (data ?? []).filter((entry) =>
    requestedNames.has(entry.name.trim().toLocaleLowerCase()),
  );
}
