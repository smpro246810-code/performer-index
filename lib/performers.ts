import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { extractImageSources } from "@/lib/image-urls";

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

export type PerformerSort =
  | "created_at"
  | "updated_at"
  | "name"
  | "rating"
  | "rank"
  | "age"
  | "years-active"
  | "started-year"
  | "started-age"
  | "height"
  | "weight"
  | "bra-size"
  | "cup-size";

export const performerSortOptions: PerformerSort[] = [
  "created_at",
  "updated_at",
  "name",
  "rating",
  "rank",
  "age",
  "years-active",
  "started-year",
  "started-age",
  "height",
  "weight",
  "bra-size",
  "cup-size",
];

export const profileDataFilterOptions = [
  "Favorite",
  "Active?",
  "Retired?",
  "Dead?",
  "TeleSave?",
  "SimpCity?",
  "Last Simp Seen?",
  "Profile Image URLs",
  "Babepedia",
  "Boobpedia",
  "Porn Pics",
  "Leakshaven",
  "Bunkr",
  "WatchPorn",
  "FoxPrn",
  "HQporner",
  "WhoresHub",
  "Eporner",
  "Perverzija",
  "PornTrex",
  "TNAFlix",
] as const;

const cupSizeOrder = [
  "AA",
  "A",
  "B",
  "C",
  "D",
  "DD",
  "E",
  "F",
  "FF",
  "G",
  "GG",
  "H",
  "HH",
  "J",
  "JJ",
  "K",
];

function braSize(value: string | null): number | null {
  const match = value?.match(/\d+/);
  return match ? Number(match[0]) : null;
}

function cupSize(value: string | null): number | null {
  if (!value) return null;
  const normalized = value.toUpperCase();
  const cup = [...cupSizeOrder]
    .sort((first, second) => second.length - first.length)
    .find((size) =>
      new RegExp(`(?:^|[^A-Z])${size}(?=$|[^A-Z])`).test(normalized),
    );
  return cup ? cupSizeOrder.indexOf(cup) : null;
}
export type Performer = {
  id: string;
  category: Category;
  name: string;
  favorite: boolean;
  imageUrls: string[];
  fields: Record<string, string>;
};

type PerformerRow =
  import("@/lib/supabase/database.types").Database["public"]["Tables"]["Performers"]["Row"];
const simpCityFields: Record<string, keyof PerformerRow> = {
  xxx: "SimpCity(XXX)",
  of: "SimpCity(OF)",
  insta: "SimpCity(Insta)",
  celeb: "SimpCity(Celeb)",
};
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
  professions?: string[];
  sexuality?: string[];
  hairColor?: string[];
  eyeColor?: string[];
  pubicHair?: string[];
  performances?: string[];
  birthplace?: string[];
  simpCity?: string[];
  dataColumns?: string[];
  dataMode?: "has" | "missing";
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
    favorite: row.Favorite,
    imageUrls: extractImageSources(row["Profile Image URLs"]),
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

function countryFromBirthplace(value: string | null): string | null {
  if (!value) return null;
  const parts = value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.at(-1) ?? null;
}

function performanceCategory(value: string): string {
  return value.split(":", 1)[0].trim();
}

function uniqueOptionValues(
  values: Array<string | null | undefined>,
  sortAlphabetically = false,
): string[] {
  const seen = new Set<string>();
  const options: string[] = [];
  for (const value of values) {
    if (value == null || !value.trim() || seen.has(value)) continue;
    seen.add(value);
    options.push(value);
  }
  if (sortAlphabetically) {
    options.sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: "base" }),
    );
  }
  return options;
}

function yearsActive(value: string | null) {
  const match = value?.match(/(\d+(?:\.\d+)?)\s+years?\s+active/i);
  return match ? Number(match[1]) : null;
}

function startedYear(value: string | null) {
  const match = value?.match(/\b(\d{4})\b/);
  return match ? Number(match[1]) : null;
}

function startedAge(value: string | null) {
  const match = value?.match(/started(?:\s+around)?\s+(\d+(?:\.\d+)?)/i);
  return match ? Number(match[1]) : null;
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
  const selectedPerformances = normalizeValues(input.performances);
  const selectedBirthplaces = normalizeValues(input.birthplace);
  const selectedSimpCity = normalizeValues(input.simpCity);
  const selectedDataColumns = normalizeValues(input.dataColumns);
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
    ["Professions", normalizeValues(input.professions)],
    ["Sexuality", normalizeValues(input.sexuality)],
    ["Hair Color", normalizeValues(input.hairColor)],
    ["Eye Color", normalizeValues(input.eyeColor)],
    ["Pubic Hair", normalizeValues(input.pubicHair)],
  ];
  let rows = data.filter((row) => {
    const performer = toPerformer(row);
    if (
      input.category &&
      input.category !== "all" &&
      (input.category === "female-pornstars"
        ? performer.category !== "pornstars" ||
          row.Gender?.trim().toLocaleLowerCase() !== "female"
        : input.category === "male-pornstars"
          ? performer.category !== "pornstars" ||
            row.Gender?.trim().toLocaleLowerCase() !== "male"
          : input.category === "trans"
            ? row.Gender?.trim().toLocaleLowerCase() !== "trans"
            : performer.category !== input.category)
    )
      return false;
    if (
      query &&
      ![row.Name, ...(row.Aliases ?? [])].some((text) =>
        text.toLocaleLowerCase().includes(query),
      )
    )
      return false;
    const matchesStandardFilters = filters.every(
      ([key, selected]) =>
        !selected.length ||
        selected.some((value) => {
          const rowValue = row[key as keyof PerformerRow];
          return (Array.isArray(rowValue) ? rowValue : [rowValue]).some(
            (item) =>
              typeof item === "string" &&
              item.trim().toLocaleLowerCase() === value,
          );
        }),
    );
    if (!matchesStandardFilters) return false;

    if (
      selectedPerformances.length &&
      !selectedPerformances.some((selected) =>
        (row.Performances ?? []).some(
          (performance) =>
            performanceCategory(performance).toLocaleLowerCase() === selected,
        ),
      )
    )
      return false;

    if (
      selectedBirthplaces.length &&
      !selectedBirthplaces.includes(
        countryFromBirthplace(row.Birthplace)?.toLocaleLowerCase() ?? "",
      )
    )
      return false;

    if (
      selectedSimpCity.length &&
      !selectedSimpCity.some((site) => {
        const field = simpCityFields[site];
        const value = field ? row[field] : null;
        return typeof value === "string" && Boolean(value.trim());
      })
    )
      return false;

    if (selectedDataColumns.length) {
      const hasSelectedValue = (selectedColumn: string) => {
        const column = profileDataFilterOptions.find(
          (option) => option.toLocaleLowerCase() === selectedColumn,
        );
        if (!column) return false;
        if (column === "Retired?") {
          const yearsActive = row["Years active"] ?? "";
          return (
            /\b\d{4}\s*-\s*\d{4}\b/.test(yearsActive) &&
            !/\bpresent\b/i.test(yearsActive)
          );
        }
        if (column === "Active?")
          return /\bpresent\b/i.test(row["Years active"] ?? "");
        if (column === "Dead?")
          return row.Died !== null && row.Died !== undefined;
        if (column === "Favorite") return row.Favorite === true;

        const value = (row as unknown as Record<string, unknown>)[column];
        if (column === "TeleSave?")
          return (
            value === true ||
            (typeof value === "string" &&
              value.trim().toLocaleLowerCase() === "yes")
          );
        if (column === "SimpCity?")
          return Object.values(simpCityFields).some((field) => {
            const simpcityValue = row[field];
            return (
              typeof simpcityValue === "string" && Boolean(simpcityValue.trim())
            );
          });
        if (typeof value === "string") return Boolean(value.trim());
        if (Array.isArray(value))
          return value.some(
            (item) => typeof item === "string" && Boolean(item.trim()),
          );
        return value !== null && value !== undefined;
      };
      const matchesDataColumns =
        input.dataMode === "missing"
          ? selectedDataColumns.every((column) => !hasSelectedValue(column))
          : selectedDataColumns.some(hasSelectedValue);
      if (!matchesDataColumns) return false;
    }

    return true;
  });

  const categoryCounts = {
    pornstars: 0,
    "of-models": 0,
    celebrities: 0,
    "female-pornstars": 0,
    "male-pornstars": 0,
    trans: 0,
  } satisfies Record<
    Category | "female-pornstars" | "male-pornstars" | "trans",
    number
  >;
  for (const row of data) {
    const category = categoryFromValue(row.Category);
    const gender = row.Gender?.trim().toLocaleLowerCase();
    categoryCounts[category]++;
    if (category === "pornstars" && gender === "female")
      categoryCounts["female-pornstars"]++;
    if (category === "pornstars" && gender === "male")
      categoryCounts["male-pornstars"]++;
    if (gender === "trans") categoryCounts.trans++;
  }
  const sort = performerSortOptions.includes(input.sort as PerformerSort)
    ? (input.sort as PerformerSort)
    : "created_at";
  const direction = input.direction === "desc" ? -1 : 1;
  function compareNullable<T>(
    first: T | null,
    second: T | null,
    compare: (left: T, right: T) => number,
  ) {
    if (first === null && second === null) return 0;
    if (first === null) return 1;
    if (second === null) return -1;
    return compare(first, second) * direction;
  }

  rows.sort((first, second) => {
    const firstYearsActive = first["Years active"];
    const secondYearsActive = second["Years active"];
    let comparison = 0;

    switch (sort) {
      case "created_at":
        comparison = compareNullable(
          first.created_at,
          second.created_at,
          (a, b) => a.localeCompare(b),
        );
        break;
      case "updated_at":
        comparison = compareNullable(
          first.updated_at,
          second.updated_at,
          (a, b) => a.localeCompare(b),
        );
        break;
      case "name":
        comparison = first.Name.localeCompare(second.Name) * direction;
        break;
      case "rating":
        comparison = compareNullable(
          first.Rating,
          second.Rating,
          (a, b) => a - b,
        );
        break;
      case "rank":
        comparison = compareNullable(first.Rank, second.Rank, (a, b) => a - b);
        break;
      case "age":
        comparison = compareNullable(first.Age, second.Age, (a, b) => a - b);
        break;
      case "years-active":
        comparison = compareNullable(
          yearsActive(firstYearsActive),
          yearsActive(secondYearsActive),
          (a, b) => a - b,
        );
        break;
      case "started-year":
        comparison = compareNullable(
          startedYear(firstYearsActive),
          startedYear(secondYearsActive),
          (a, b) => a - b,
        );
        break;
      case "started-age":
        comparison = compareNullable(
          startedAge(firstYearsActive),
          startedAge(secondYearsActive),
          (a, b) => a - b,
        );
        break;
      case "height":
        comparison = compareNullable(
          first.Height,
          second.Height,
          (a, b) => a - b,
        );
        break;
      case "weight":
        comparison = compareNullable(
          first.Weight,
          second.Weight,
          (a, b) => a - b,
        );
        break;
      case "bra-size":
        comparison = compareNullable(
          braSize(first["Bra/Cup Size"]),
          braSize(second["Bra/Cup Size"]),
          (a, b) => a - b,
        );
        if (comparison === 0) {
          comparison = compareNullable(
            cupSize(first["Bra/Cup Size"]),
            cupSize(second["Bra/Cup Size"]),
            (a, b) => a - b,
          );
        }
        break;
      case "cup-size":
        comparison = compareNullable(
          cupSize(first["Bra/Cup Size"]),
          cupSize(second["Bra/Cup Size"]),
          (a, b) => a - b,
        );
        if (comparison === 0) {
          comparison = compareNullable(
            braSize(first["Bra/Cup Size"]),
            braSize(second["Bra/Cup Size"]),
            (a, b) => a - b,
          );
        }
        break;
    }

    return comparison || first.Name.localeCompare(second.Name);
  });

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
    filterOptions: {
      professions: uniqueOptionValues(
        data.flatMap((row) => row.Professions ?? []),
        true,
      ),
      sexuality: uniqueOptionValues(
        data.map((row) => row.Sexuality),
        true,
      ),
      hairColor: uniqueOptionValues(
        data.flatMap((row) => row["Hair Color"] ?? []),
        true,
      ),
      eyeColor: uniqueOptionValues(
        data.map((row) => row["Eye Color"]),
        true,
      ),
      pubicHair: uniqueOptionValues(
        data.flatMap((row) => row["Pubic Hair"] ?? []),
        true,
      ),
      performances: uniqueOptionValues(
        data.flatMap((row) =>
          (row.Performances ?? []).map(performanceCategory),
        ),
      ),
      birthplace: uniqueOptionValues(
        data.map((row) => countryFromBirthplace(row.Birthplace)),
        true,
      ),
      simpCity: ["XXX", "OF", "Insta", "Celeb"],
    },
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
