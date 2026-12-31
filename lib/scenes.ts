import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/performers";
import { extractImageSources } from "@/lib/image-urls";
import { sceneTagFilterValue, type SceneTagOption } from "@/lib/scene-tags";

export type Scene = {
  id: string;
  title: string;
  favorite: boolean;
  thumbnailCandidates: string[];
  videoStills: string[];
  originalUrl: string;
  data18Url: string;
  videoUrl: string;
  duration: string;
  isVrVideo: boolean;
  sceneTypes: string[];
  teleSave: boolean;
  releaseDate: string;
  studio: string;
  site: string;
  mainPerformer: string;
  detailPerformer?: string;
  detailCategory?: Category;
  malePerformers: string[];
  femalePerformers: string[];
  screenCapsCount: number | null;
  metadata?: Record<string, unknown>;
};
export type SceneSort =
  | "created_at"
  | "updated_at"
  | "release-date"
  | "data18-id"
  | "duration"
  | "title";
export type SceneFilterOptions = {
  maleTagPartner: string[];
  femaleTagPartner: string[];
  networkStudio: string[];
  siteWebserie: string[];
  sceneType: string[];
  tags: SceneTagOption[];
  dataColumns: readonly string[];
};
export type SceneFilters = {
  q?: string;
  maleTagPartner?: string[];
  femaleTagPartner?: string[];
  networkStudio?: string[];
  siteWebserie?: string[];
  sceneTags?: string[];
  sceneType?: string[];
  dataColumns?: string[];
  dataMode?: "has" | "missing";
  sort?: string;
  direction?: string;
  page?: number;
  pageSize?: number;
};
type SceneRow =
  import("@/lib/supabase/database.types").Database["public"]["Tables"]["Scenes"]["Row"];

function hasSceneDataValue(row: SceneRow, selectedColumn: string): boolean {
  const column = sceneDataFilterOptions.find(
    (option) => option.toLocaleLowerCase() === selectedColumn,
  );
  if (!column) return false;
  if (column === "Favorite") return row.Favorite === true;
  if (column === "Is VR Video?") return row["Is VR Video?"] === true;
  if (column === "TeleSave?") return row["TeleSave?"] === true;
  const value = row[column as keyof SceneRow];
  if (typeof value === "string") return Boolean(value.trim());
  if (Array.isArray(value))
    return value.some(
      (item) => typeof item === "string" && Boolean(item.trim()),
    );
  return value !== null && value !== undefined;
}

export const sceneDataFilterOptions = [
  "Favorite",
  "Thumbnail URLs",
  "Video Stills URLs",
  "Picture Sets",
  "Video Links",
  "Source URL",
  "Data18/IAFD URL",
  "Is VR Video?",
  "TeleSave?",
] as const;

export function sceneTitleSlug(title: string): string {
  return (
    title
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "") || "scene"
  );
}

function values(items: string[] | null | undefined) {
  return (items ?? []).map((item) => item.trim()).filter(Boolean);
}

function data18SceneId(row: SceneRow): number | null {
  const value: unknown = row["Data18 Scene Id"];
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const match = /^#?\s*(\d+)$/.exec(
    typeof value === "string" ? value.trim() : "",
  );
  return match ? Number(match[1]) : null;
}

function durationLabel(value: number | null) {
  if (value == null) return "";
  const hours = Math.floor(value / 3600),
    minutes = Math.floor((value % 3600) / 60),
    seconds = value % 60;
  return hours
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    : `${minutes}:${String(seconds).padStart(2, "0")}`;
}
function normalizedPerformerName(value: string) {
  return value
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase();
}

function performerOptionName(value: string | null | undefined) {
  return (value ?? "").replace(/\s*\(Trans\)\s*$/i, "").trim();
}

function uniquePerformerOptions(items: Iterable<string>) {
  const unique = new Map<string, string>();
  for (const item of items) {
    const name = item.trim();
    const baseName = performerOptionName(name);
    const key = normalizedPerformerName(baseName);
    if (!key) continue;
    const existing = unique.get(key);
    if (
      !existing ||
      (/\(Trans\)\s*$/i.test(name) && !/\(Trans\)\s*$/i.test(existing))
    )
      unique.set(key, name);
  }
  return [...unique.values()].sort((a, b) => a.localeCompare(b));
}

export function combinedFemaleTagPartners(
  femaleTagPartners: string[] | null | undefined,
  transTagPartners: string[] | null | undefined,
) {
  const clean = (value: string) => value.replace(/\s*\{\d+\}/g, "").trim();
  const transNames = values(transTagPartners).map(clean).filter(Boolean);
  const transKeys = new Set(transNames.map(normalizedPerformerName));
  const femaleNames = values(femaleTagPartners)
    .map(clean)
    .filter((name) => !transKeys.has(normalizedPerformerName(name)));

  return [
    ...new Map(
      [...femaleNames, ...transNames.map((name) => `${name} (Trans)`)].map(
        (name) => [normalizedPerformerName(name), name],
      ),
    ).values(),
  ];
}

function selectedCombinedFemale(row: SceneRow, choices: string[]) {
  if (!choices.length) return true;
  const combined = combinedFemaleTagPartners(
    row["Female Tag Partners"],
    row["Trans Tag Partners"],
  ).map((name) => normalizedPerformerName(performerOptionName(name)));
  return choices.some((choice) => combined.includes(choice));
}

function toScene(
  row: SceneRow,
  mainPerformer: string,
  includeMetadata = false,
): Scene {
  const thumbnailCandidates = extractImageSources(row["Thumbnail URLs"]);
  const videoStills = extractImageSources(row["Video Stills URLs"]);
  return {
    id: row.id,
    title: row.Title || row.Name || "Untitled scene",
    favorite: row.Favorite,
    thumbnailCandidates,
    videoStills,
    originalUrl: row["Source URL"] ?? "",
    data18Url: values(row["Data18/IAFD URL"]).join("\n"),
    videoUrl: values(row["Video Links"])[0] ?? row["Source URL"] ?? "",
    duration: durationLabel(row.Duration),
    isVrVideo: row["Is VR Video?"] === true,
    sceneTypes: row["Scene Type"]?.trim() ? [row["Scene Type"].trim()] : [],
    teleSave: row["TeleSave?"] === true,
    releaseDate: row["Release Date"] ?? "",
    studio: row["Network/Studio"] ?? "",
    site: row["Site/Webserie"] ?? "",
    mainPerformer,
    malePerformers: values(row["Male Tag Partners"]),
    femalePerformers: combinedFemaleTagPartners(
      row["Female Tag Partners"],
      row["Trans Tag Partners"],
    ),
    screenCapsCount: videoStills.length || null,
    ...(includeMetadata
      ? { metadata: row as unknown as Record<string, unknown> }
      : {}),
  };
}

export type SceneCollectionKind = "studio" | "site" | "tag";

function sceneCategoryEntries(value: unknown): Array<[string, string[]]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  return Object.entries(value).flatMap(([label, categoryValue]) => {
    if (typeof categoryValue !== "string" || !categoryValue.trim()) return [];
    const tags = categoryValue
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
    return tags.length ? [[label, tags] as [string, string[]]] : [];
  });
}

function parseSceneTagFilterValue(value: string): SceneTagOption | null {
  const separator = value.indexOf("::");
  if (separator < 1) return null;
  const category = value.slice(0, separator).trim();
  const tag = value.slice(separator + 2).trim();
  return category && tag ? { category, value: tag } : null;
}

function sceneTagOptions(rows: SceneRow[]): SceneTagOption[] {
  const options = new Map<string, SceneTagOption>();
  for (const row of rows) {
    for (const [category, tags] of sceneCategoryEntries(row.Categories)) {
      for (const value of tags) {
        const key = sceneTagFilterValue(category, value)
          .normalize("NFKC")
          .toLocaleLowerCase();
        if (!options.has(key)) options.set(key, { category, value });
      }
    }
  }
  return [...options.values()].sort(
    (first, second) =>
      first.category.localeCompare(second.category) ||
      first.value.localeCompare(second.value),
  );
}

function sceneTypeOptions(rows: SceneRow[]): string[] {
  const values = new Map<string, string>();
  for (const row of rows) {
    const value = row["Scene Type"]?.trim();
    if (!value) continue;
    const key = value.normalize("NFKC").toLocaleLowerCase();
    if (!values.has(key)) values.set(key, value);
  }
  return [...values.values()].sort((first, second) =>
    first.localeCompare(second),
  );
}

function matchesSceneType(row: SceneRow, selectedTypes: string[]): boolean {
  if (!selectedTypes.length) return true;
  const sceneType = row["Scene Type"]
    ?.trim()
    .normalize("NFKC")
    .toLocaleLowerCase();
  const choices = normalizeValues(selectedTypes);
  return Boolean(sceneType && choices.includes(sceneType));
}

function matchesSceneTags(row: SceneRow, selectedTags: string[]): boolean {
  if (!selectedTags.length) return true;
  const groups = new Map<string, Set<string>>();
  for (const token of selectedTags) {
    const selected = parseSceneTagFilterValue(token);
    if (!selected) continue;
    const categoryKey = selected.category.normalize("NFKC").toLocaleLowerCase();
    const values = groups.get(categoryKey) ?? new Set<string>();
    values.add(selected.value.normalize("NFKC").toLocaleLowerCase());
    groups.set(categoryKey, values);
  }
  if (!groups.size) return true;
  const rowGroups = new Map(
    sceneCategoryEntries(row.Categories).map(([category, tags]) => [
      category.normalize("NFKC").toLocaleLowerCase(),
      new Set(tags.map((tag) => tag.normalize("NFKC").toLocaleLowerCase())),
    ]),
  );
  return [...groups].every(([category, choices]) => {
    const rowTags = rowGroups.get(category);
    return Boolean(
      rowTags && [...choices].some((choice) => rowTags.has(choice)),
    );
  });
}

export async function resolveSceneTag(
  categorySlug: string,
  tagSlug: string,
): Promise<{ category: string; tag: string } | null> {
  const supabase = await createClient();
  const quotedColumn = '"Categories"';
  const { data, error } = await supabase
    .from("Scenes")
    .select(quotedColumn)
    .not(quotedColumn as keyof SceneRow, "is", null);
  if (error) throw new Error(`Could not resolve scene tag: ${error.message}`);
  const rows = (data ?? []) as unknown as Array<Record<string, unknown>>;
  const matches: Array<{ category: string; tag: string }> = [];
  for (const row of rows) {
    for (const [category, tags] of sceneCategoryEntries(row.Categories)) {
      if (sceneTitleSlug(category) !== categorySlug) continue;
      for (const tag of tags) {
        if (sceneTitleSlug(tag) === tagSlug) matches.push({ category, tag });
      }
    }
  }
  return matches.sort((a, b) => a.tag.localeCompare(b.tag))[0] ?? null;
}

export async function resolveSceneCollectionValue(
  kind: "studio" | "site",
  slug: string,
): Promise<string | null> {
  const supabase = await createClient();
  const column = kind === "studio" ? "Network/Studio" : "Site/Webserie";
  const { data, error } = await supabase.from("Scenes").select("*");
  if (error)
    throw new Error(`Could not resolve scene collection: ${error.message}`);
  const rows = (data ?? []) as unknown as Array<Record<string, unknown>>;
  const values = new Set<string>();
  for (const row of rows) {
    const value = row[column];
    if (typeof value === "string" && sceneTitleSlug(value) === slug)
      values.add(value);
  }
  return [...values].sort((a, b) => a.localeCompare(b))[0] ?? null;
}

export async function resolvePerformerCollectionValue(
  kind: "studio" | "site",
  performerName: string,
  category: Category,
  slug: string,
): Promise<string | null> {
  const { scenes } = await scenesForPerformer(performerName, category);
  const column = kind === "studio" ? "Network/Studio" : "Site/Webserie";
  const values = new Set<string>();
  for (const row of scenes) {
    const value = row[column];
    if (typeof value === "string" && sceneTitleSlug(value) === slug)
      values.add(value);
  }
  return [...values].sort((a, b) => a.localeCompare(b))[0] ?? null;
}

export async function getScenesForCollection(
  kind: SceneCollectionKind,
  value: string,
  filters: SceneFilters = {},
  tagCategory?: string,
) {
  const supabase = await createClient();
  const column = kind === "studio" ? "Network/Studio" : "Site/Webserie";
  let query = supabase.from("Scenes").select("*");
  if (kind === "tag")
    query = query.not('"Categories"' as keyof SceneRow, "is", null);
  const { data, error } = await query;
  if (error)
    throw new Error(`Could not load collection scenes: ${error.message}`);
  const rows = ((data ?? []) as SceneRow[]).filter((row) =>
    kind === "tag"
      ? Boolean(
          tagCategory &&
          sceneCategoryEntries(row.Categories).some(
            ([category, tags]) =>
              category === tagCategory &&
              tags.some(
                (tag) =>
                  tag.normalize("NFKC").toLocaleLowerCase() ===
                  value.normalize("NFKC").toLocaleLowerCase(),
              ),
          ),
        )
      : typeof row[column as keyof SceneRow] === "string" &&
        (row[column as keyof SceneRow] as string)
          .normalize("NFKC")
          .trim()
          .toLocaleLowerCase() ===
          value.normalize("NFKC").trim().toLocaleLowerCase(),
  );
  const sceneIds = rows.map((row) => row.id);
  const links: Array<{ scene_id: string; performer_id: string }> = [];
  for (let start = 0; start < sceneIds.length; start += 500) {
    const { data: chunk, error: linkError } = await supabase
      .from("ScenePerformers")
      .select("scene_id, performer_id")
      .in("scene_id", sceneIds.slice(start, start + 500));
    if (linkError)
      throw new Error(`Could not load scene performers: ${linkError.message}`);
    links.push(...(chunk ?? []));
  }
  const performerIds = [...new Set(links.map((link) => link.performer_id))];
  const performers = new Map<
    string,
    { name: string; category: Category; gender: string }
  >();
  for (let start = 0; start < performerIds.length; start += 500) {
    const { data: chunk, error: performerError } = await supabase
      .from("Performers")
      .select("id, Name, Category, Gender")
      .in("id", performerIds.slice(start, start + 500));
    if (performerError)
      throw new Error(
        `Could not resolve performers: ${performerError.message}`,
      );
    for (const performer of chunk ?? []) {
      const rawCategory = performer.Category.toLocaleLowerCase().replace(
        /[\s_]+/g,
        "-",
      );
      const category: Category = rawCategory.includes("celeb")
        ? "celebrities"
        : rawCategory.includes("model") ||
            rawCategory.includes("onlyfans") ||
            rawCategory === "of"
          ? "of-models"
          : "pornstars";
      performers.set(performer.id, {
        name: performer.Name,
        category,
        gender: performer.Gender ?? "",
      });
    }
  }
  const linksByScene = new Map<string, string[]>();
  for (const link of links)
    linksByScene.set(link.scene_id, [
      ...(linksByScene.get(link.scene_id) ?? []),
      link.performer_id,
    ]);
  const primaryByScene = new Map<
    string,
    { name: string; category: Category; gender: string }
  >();
  for (const row of rows) {
    const tagged = new Set(
      [
        ...values(row["Female Tag Partners"]),
        ...values(row["Trans Tag Partners"]),
        ...values(row["Male Tag Partners"]),
      ].map(normalizedPerformerName),
    );
    const linked = (linksByScene.get(row.id) ?? [])
      .map((id) => performers.get(id))
      .filter(
        (item): item is { name: string; category: Category; gender: string } =>
          Boolean(item),
      );
    const primary =
      linked.find((item) => !tagged.has(normalizedPerformerName(item.name))) ??
      linked[0];
    if (primary) primaryByScene.set(row.id, primary);
  }
  const q = filters.q?.trim().toLocaleLowerCase() ?? "";
  const male = normalizeValues(filters.maleTagPartner),
    female = normalizeValues(filters.femaleTagPartner);
  const dataColumns = normalizeValues(filters.dataColumns);
  const networks = normalizeValues(filters.networkStudio);
  const sites = normalizeValues(filters.siteWebserie);
  const matching = rows.filter((row) => {
    const primaryName = primaryByScene.get(row.id)?.name;
    const primaryKey = primaryName ? normalizedPerformerName(primaryName) : "";
    const maleMatches =
      selected(row["Male Tag Partners"], male) ||
      !male.length ||
      (primaryKey && male.includes(primaryKey));
    const femaleMatches =
      selectedCombinedFemale(row, female) ||
      !female.length ||
      (primaryKey && female.includes(primaryKey));
    return (
      (!q || `${row.Title} ${row.Name}`.toLocaleLowerCase().includes(q)) &&
      maleMatches &&
      femaleMatches &&
      matchesSceneTags(row, filters.sceneTags ?? []) &&
      matchesSceneType(row, filters.sceneType ?? []) &&
      (!networks.length ||
        networks.includes((row["Network/Studio"] ?? "").toLocaleLowerCase())) &&
      (!sites.length ||
        sites.includes((row["Site/Webserie"] ?? "").toLocaleLowerCase())) &&
      (!dataColumns.length ||
        (filters.dataMode === "missing"
          ? dataColumns.every((column) => !hasSceneDataValue(row, column))
          : dataColumns.some((column) => hasSceneDataValue(row, column))))
    );
  });
  const availableSorts: SceneSort[] = [
    "created_at",
    "updated_at",
    "release-date",
    "data18-id",
    "duration",
    "title",
  ];
  const sort = availableSorts.includes(filters.sort as SceneSort)
    ? (filters.sort as SceneSort)
    : "created_at";
  const direction = filters.direction === "desc" ? -1 : 1;
  matching.sort((a, b) => {
    if (sort === "data18-id")
      return (
        ((data18SceneId(a) ?? Number.MAX_SAFE_INTEGER) -
          (data18SceneId(b) ?? Number.MAX_SAFE_INTEGER)) *
        direction
      );
    const result =
      sort === "created_at"
        ? a.created_at.localeCompare(b.created_at)
        : sort === "updated_at"
          ? a.updated_at.localeCompare(b.updated_at)
          : sort === "title"
            ? a.Title.localeCompare(b.Title)
            : sort === "release-date"
              ? (a["Release Date"] ?? "").localeCompare(b["Release Date"] ?? "")
              : (a.Duration ?? -1) - (b.Duration ?? -1);
    return result * direction;
  });
  const pageSize = Math.min(
    100,
    Math.max(1, Math.floor(filters.pageSize ?? 24)),
  );
  const total = matching.length,
    totalPages = Math.ceil(total / pageSize);
  const page = Math.min(
    Math.max(1, Math.floor(filters.page ?? 1)),
    Math.max(1, totalPages),
  );
  const pageRows = matching.slice((page - 1) * pageSize, page * pageSize);
  const availableTags = sceneTagOptions(rows).filter(
    (tag) =>
      kind !== "tag" ||
      tag.category.normalize("NFKC").toLocaleLowerCase() !==
        (tagCategory ?? "").normalize("NFKC").toLocaleLowerCase() ||
      tag.value.normalize("NFKC").toLocaleLowerCase() !==
        value.normalize("NFKC").toLocaleLowerCase(),
  );
  const optionSets = {
    maleTagPartner: new Set<string>(),
    femaleTagPartner: new Set<string>(),
    networkStudio: new Set<string>(),
    siteWebserie: new Set<string>(),
  };
  const siteOptionRows =
    kind === "tag" && networks.length
      ? rows.filter((row) =>
          networks.includes((row["Network/Studio"] ?? "").toLocaleLowerCase()),
        )
      : rows;
  for (const row of rows) {
    const primary = primaryByScene.get(row.id);
    if (primary) {
      const gender = primary.gender.toLocaleLowerCase();
      if (gender.includes("male") && !gender.includes("female"))
        optionSets.maleTagPartner.add(primary.name);
      else if (gender.includes("female") || gender.includes("trans"))
        optionSets.femaleTagPartner.add(primary.name);
    }
    values(row["Male Tag Partners"]).forEach((item) =>
      optionSets.maleTagPartner.add(item),
    );
    combinedFemaleTagPartners(
      row["Female Tag Partners"],
      row["Trans Tag Partners"],
    ).forEach((item) => optionSets.femaleTagPartner.add(item));
    if (row["Network/Studio"])
      optionSets.networkStudio.add(row["Network/Studio"]);
  }
  for (const row of siteOptionRows)
    if (row["Site/Webserie"]) optionSets.siteWebserie.add(row["Site/Webserie"]);
  return {
    records: pageRows.map((row) => {
      const primary = primaryByScene.get(row.id);
      return {
        ...toScene(row, primary?.name ?? ""),
        detailPerformer: primary?.name,
        detailCategory: primary?.category,
      };
    }),
    total,
    page,
    pageSize,
    totalPages,
    sort,
    available: true,
    filterOptions: {
      maleTagPartner: uniquePerformerOptions(optionSets.maleTagPartner),
      femaleTagPartner: uniquePerformerOptions(optionSets.femaleTagPartner),
      networkStudio: [...optionSets.networkStudio].sort((a, b) =>
        a.localeCompare(b),
      ),
      siteWebserie: [...optionSets.siteWebserie].sort((a, b) =>
        a.localeCompare(b),
      ),
      tags: availableTags,
      sceneType: sceneTypeOptions(rows),
      dataColumns: sceneDataFilterOptions,
    } satisfies SceneFilterOptions,
  };
}

async function scenesForPerformer(performerName: string, category: Category) {
  void category;
  const supabase = await createClient();
  const { data: performer, error: performerError } = await supabase
    .from("Performers")
    .select("id")
    .eq("Name", performerName)
    .maybeSingle();
  if (performerError)
    throw new Error(`Could not find performer: ${performerError.message}`);
  if (!performer)
    return {
      scenes: [] as SceneRow[],
      mainPerformersByScene: new Map<string, string>(),
    };
  const linkedIds: string[] = [];
  for (let from = 0; ; from += 500) {
    const { data: links, error } = await supabase
      .from("ScenePerformers")
      .select("scene_id")
      .eq("performer_id", performer.id)
      .range(from, from + 499);
    if (error)
      throw new Error(`Could not load performer scenes: ${error.message}`);
    linkedIds.push(...(links ?? []).map((link) => link.scene_id));
    if ((links?.length ?? 0) < 500) break;
  }
  const sceneIds = [...new Set(linkedIds)];
  if (!sceneIds.length)
    return {
      scenes: [] as SceneRow[],
      mainPerformersByScene: new Map<string, string>(),
    };
  const sceneRows: SceneRow[] = [];
  for (let start = 0; start < sceneIds.length; start += 100) {
    const { data, error } = await supabase
      .from("Scenes")
      .select("*")
      .in("id", sceneIds.slice(start, start + 100));
    if (error) throw new Error(`Could not load scenes: ${error.message}`);
    sceneRows.push(...(data ?? []));
  }
  const scenePerformerLinks: Array<{ scene_id: string; performer_id: string }> =
    [];
  for (let start = 0; start < sceneIds.length; start += 100) {
    const { data, error } = await supabase
      .from("ScenePerformers")
      .select("scene_id, performer_id")
      .in("scene_id", sceneIds.slice(start, start + 100));
    if (error)
      throw new Error(`Could not load scene performer links: ${error.message}`);
    scenePerformerLinks.push(...(data ?? []));
  }

  const performerIds = [
    ...new Set(scenePerformerLinks.map((link) => link.performer_id)),
  ];
  const performerNamesById = new Map<string, string>();
  for (let start = 0; start < performerIds.length; start += 100) {
    const { data, error } = await supabase
      .from("Performers")
      .select("id, Name")
      .in("id", performerIds.slice(start, start + 100));
    if (error)
      throw new Error(`Could not resolve scene performers: ${error.message}`);
    for (const linkedPerformer of data ?? [])
      performerNamesById.set(linkedPerformer.id, linkedPerformer.Name);
  }

  const linksByScene = new Map<string, string[]>();
  for (const link of scenePerformerLinks) {
    const ids = linksByScene.get(link.scene_id) ?? [];
    ids.push(link.performer_id);
    linksByScene.set(link.scene_id, ids);
  }

  const mainPerformersByScene = new Map<string, string>();
  for (const row of sceneRows) {
    const taggedNames = new Set(
      [
        ...values(row["Female Tag Partners"]),
        ...values(row["Trans Tag Partners"]),
        ...values(row["Male Tag Partners"]),
      ].map(normalizedPerformerName),
    );
    const linkedNames = (linksByScene.get(row.id) ?? [])
      .map((id) => performerNamesById.get(id))
      .filter((name): name is string => Boolean(name));
    const mainPerformer =
      linkedNames.find(
        (name) => !taggedNames.has(normalizedPerformerName(name)),
      ) ?? row.Name?.trim();
    if (mainPerformer) mainPerformersByScene.set(row.id, mainPerformer);
  }

  return { scenes: sceneRows, mainPerformersByScene };
}

export async function getSceneForPerformer(
  performerName: string,
  category: Category,
  sceneId: string,
): Promise<Scene | null> {
  const { scenes, mainPerformersByScene } = await scenesForPerformer(
    performerName,
    category,
  );
  const row = scenes.find((scene) => scene.id === sceneId);
  return row
    ? toScene(row, mainPerformersByScene.get(row.id) ?? performerName, true)
    : null;
}

export async function getSceneByTitleSlug(
  slug: string,
  requestedPerformerId?: string,
): Promise<{
  scene: Scene;
  performer: { id: string; name: string; category: Category };
  primaryPerformer: { id: string; name: string; category: Category };
} | null> {
  const supabase = await createClient();
  const { data: rows, error: scenesError } = await supabase
    .from("Scenes")
    .select("*");
  if (scenesError)
    throw new Error(`Could not load scenes: ${scenesError.message}`);

  const row = ((rows ?? []) as SceneRow[]).find(
    (item) =>
      sceneTitleSlug(item.Title || item.Name || "Untitled scene") === slug,
  );
  if (!row) return null;

  const { data: links, error: linksError } = await supabase
    .from("ScenePerformers")
    .select("performer_id")
    .eq("scene_id", row.id);
  if (linksError)
    throw new Error(`Could not load scene performers: ${linksError.message}`);

  const performerIds = [
    ...new Set((links ?? []).map((link) => link.performer_id)),
  ];
  const performers: Array<{
    id: string;
    name: string;
    category: Category;
  }> = [];
  if (performerIds.length) {
    const { data: performerRows, error: performersError } = await supabase
      .from("Performers")
      .select("id,Name,Category")
      .in("id", performerIds);
    if (performersError)
      throw new Error(
        `Could not resolve scene performers: ${performersError.message}`,
      );
    for (const performer of performerRows ?? []) {
      const rawCategory = performer.Category.toLocaleLowerCase().replace(
        /[\s_]+/g,
        "-",
      );
      const category: Category = rawCategory.includes("celeb")
        ? "celebrities"
        : rawCategory.includes("model") ||
            rawCategory.includes("onlyfans") ||
            rawCategory === "of"
          ? "of-models"
          : "pornstars";
      performers.push({
        id: performer.id,
        name: performer.Name,
        category,
      });
    }
  }

  const taggedNames = new Set(
    [
      ...values(row["Female Tag Partners"]),
      ...values(row["Trans Tag Partners"]),
      ...values(row["Male Tag Partners"]),
    ].map(normalizedPerformerName),
  );
  const linkedPrimaryPerformer =
    performers.find(
      (item) => !taggedNames.has(normalizedPerformerName(item.name)),
    ) ?? performers[0];
  // `Scenes.Name` stores the main performer even when they do not have a
  // corresponding Performers row (and therefore cannot have a ScenePerformers
  // link). Keep an available linked id for scene actions, but use that stored
  // name for cast display.
  const primaryPerformer = linkedPrimaryPerformer
    ? {
        ...linkedPrimaryPerformer,
        name: row.Name?.trim() || linkedPrimaryPerformer.name,
      }
    : undefined;
  if (!primaryPerformer) return null;
  const performer =
    performers.find((item) => item.id === requestedPerformerId) ??
    primaryPerformer;

  return {
    scene: toScene(row, performer.name, true),
    performer,
    primaryPerformer,
  };
}

export async function getExtraSceneCountsForPartners(
  performerName: string,
  category: Category,
  sceneId: string,
  partnerNames: string[],
): Promise<Map<string, number>> {
  const { scenes, mainPerformersByScene } = await scenesForPerformer(
    performerName,
    category,
  );
  const counts = new Map<string, number>();
  const cleanPartnerName = (value: string) =>
    normalizedPerformerName(
      value.replace(/\s*\{\d+\}/g, "").replace(/\s*\(Trans\)\s*$/i, ""),
    );
  for (const partnerName of partnerNames) {
    const partnerKey = cleanPartnerName(partnerName);
    if (!partnerKey) continue;
    const matchingSceneIds = new Set<string>();
    for (const row of scenes) {
      if (row.id === sceneId) continue;
      const tagPartners = [
        mainPerformersByScene.get(row.id) ?? "",
        ...values(row["Male Tag Partners"]),
        ...values(row["Female Tag Partners"]),
        ...values(row["Trans Tag Partners"]),
      ].map(cleanPartnerName);
      if (tagPartners.includes(partnerKey)) matchingSceneIds.add(row.id);
    }
    const count = matchingSceneIds.size;
    if (count > 0) counts.set(partnerKey, count);
  }

  return counts;
}

export async function getExtraSceneCountsForSceneCards(
  cards: Array<{
    sceneId: string;
    mainPerformer: string;
    category: Category;
    partnerNames: Array<{ name: string; category: Category }>;
    collectionMode?: "studio" | "site";
    collectionValue?: string;
  }>,
): Promise<Map<string, Map<string, number>>> {
  const normalizeCollectionValue = (value: string) =>
    value.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase();
  const cleanPartnerName = (value: string) =>
    normalizedPerformerName(
      value.replace(/\s*\{\d+\}/g, "").replace(/\s*\(Trans\)\s*$/i, ""),
    );
  const performerLookupName = (value: string) =>
    value
      .replace(/\s*\{\d+\}/g, "")
      .replace(/\s*\(Trans\)\s*$/i, "")
      .trim();
  const scenesByPerformer = new Map<
    string,
    Awaited<ReturnType<typeof scenesForPerformer>>
  >();
  const result = new Map<string, Map<string, number>>();

  for (const card of cards) {
    if (!card.mainPerformer) continue;
    const performerKey = `${card.category}:${normalizedPerformerName(card.mainPerformer)}`;
    let performerScenes = scenesByPerformer.get(performerKey);
    if (!performerScenes) {
      performerScenes = await scenesForPerformer(
        card.mainPerformer,
        card.category,
      );
      scenesByPerformer.set(performerKey, performerScenes);
    }

    const counts = new Map<string, number>();
    for (const partner of card.partnerNames) {
      const partnerName = partner.name;
      const partnerKey = cleanPartnerName(partnerName);
      if (!partnerKey) continue;
      const matchingSceneIds = new Set<string>();
      if (card.collectionMode) {
        const partnerPerformerKey = `${partner.category}:${partnerKey}`;
        let partnerScenes = scenesByPerformer.get(partnerPerformerKey);
        if (!partnerScenes) {
          partnerScenes = await scenesForPerformer(
            performerLookupName(partnerName),
            partner.category,
          );
          scenesByPerformer.set(partnerPerformerKey, partnerScenes);
        }
        for (const row of partnerScenes.scenes) {
          if (row.id === card.sceneId) continue;
          const collectionMatches =
            card.collectionMode === "studio"
              ? normalizeCollectionValue(row["Network/Studio"] ?? "") ===
                normalizeCollectionValue(card.collectionValue ?? "")
              : normalizeCollectionValue(row["Site/Webserie"] ?? "") ===
                normalizeCollectionValue(card.collectionValue ?? "");
          if (collectionMatches) matchingSceneIds.add(row.id);
        }
      } else {
        for (const row of performerScenes.scenes) {
          if (row.id === card.sceneId) continue;
          const tagPartners = [
            performerScenes.mainPerformersByScene.get(row.id) ?? "",
            ...values(row["Male Tag Partners"]),
            ...values(row["Female Tag Partners"]),
            ...values(row["Trans Tag Partners"]),
          ].map(cleanPartnerName);
          if (tagPartners.includes(partnerKey)) matchingSceneIds.add(row.id);
        }
      }
      const count = matchingSceneIds.size;
      if (count > 0) counts.set(partnerKey, count);
    }
    result.set(card.sceneId, counts);
  }

  return result;
}

export async function getExtraSceneCountsForCollections(
  scenes: Array<{
    sceneId: string;
    studio: string;
    site: string;
    mainPerformer: string;
    category: Category;
  }>,
): Promise<Map<string, { studio: number; site: number }>> {
  const normalizeCollectionValue = (value: string) =>
    value.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase();
  const counts = new Map<string, { studio: number; site: number }>();
  const scenesByPerformer = new Map<
    string,
    Awaited<ReturnType<typeof scenesForPerformer>>
  >();

  for (const scene of scenes) {
    if (!scene.mainPerformer) {
      counts.set(scene.sceneId, { studio: 0, site: 0 });
      continue;
    }
    const performerKey = `${scene.category}:${normalizeCollectionValue(scene.mainPerformer)}`;
    let performerScenes = scenesByPerformer.get(performerKey);
    if (!performerScenes) {
      performerScenes = await scenesForPerformer(
        scene.mainPerformer,
        scene.category,
      );
      scenesByPerformer.set(performerKey, performerScenes);
    }
    const studioKey = normalizeCollectionValue(scene.studio);
    const siteKey = normalizeCollectionValue(scene.site);
    const studioSceneIds = new Set<string>();
    const siteSceneIds = new Set<string>();
    for (const row of performerScenes.scenes) {
      if (row.id === scene.sceneId) continue;
      if (
        studioKey &&
        normalizeCollectionValue(row["Network/Studio"] ?? "") === studioKey
      )
        studioSceneIds.add(row.id);
      if (
        siteKey &&
        normalizeCollectionValue(row["Site/Webserie"] ?? "") === siteKey
      )
        siteSceneIds.add(row.id);
    }
    counts.set(scene.sceneId, {
      studio: studioSceneIds.size,
      site: siteSceneIds.size,
    });
  }

  return counts;
}

export async function resolvePairingPartnerName(
  mainPerformerName: string,
  category: Category,
  partnerSlug: string,
): Promise<string | null> {
  const { scenes } = await scenesForPerformer(mainPerformerName, category);
  for (const row of scenes) {
    const tagPartners = [
      ...values(row["Male Tag Partners"]),
      ...values(row["Female Tag Partners"]),
      ...values(row["Trans Tag Partners"]),
    ];
    for (const partnerName of tagPartners) {
      const cleanName = partnerName
        .replace(/\s*\{\d+\}/g, "")
        .replace(/\s*\(Trans\)\s*$/i, "")
        .trim();
      const cleanSlug = cleanName
        .normalize("NFKC")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-|-$/g, "");
      if (cleanSlug === partnerSlug) return cleanName;
    }
  }
  return null;
}

function normalizeValues(input: string[] | undefined) {
  return [
    ...new Set(
      (input ?? [])
        .map((item) => item.trim().toLocaleLowerCase())
        .filter(Boolean),
    ),
  ];
}
function selected(rowValues: string[] | null, choices: string[]) {
  return (
    !choices.length ||
    choices.some((choice) =>
      values(rowValues).some((value) => value.toLocaleLowerCase() === choice),
    )
  );
}

export async function getScenesForPerformer(
  performerName: string,
  category: Category,
  filters: SceneFilters = {},
) {
  const { scenes, mainPerformersByScene } = await scenesForPerformer(
    performerName,
    category,
  );
  const q = filters.q?.trim().toLocaleLowerCase() ?? "";
  const male = normalizeValues(filters.maleTagPartner),
    female = normalizeValues(filters.femaleTagPartner);
  const network = normalizeValues(filters.networkStudio),
    site = normalizeValues(filters.siteWebserie);
  const dataColumns = normalizeValues(filters.dataColumns);
  const rows = scenes.filter((row) => {
    const matchesDataColumns =
      !dataColumns.length ||
      (filters.dataMode === "missing"
        ? dataColumns.every((column) => !hasSceneDataValue(row, column))
        : dataColumns.some((column) => hasSceneDataValue(row, column)));
    return (
      (!q || `${row.Title} ${row.Name}`.toLocaleLowerCase().includes(q)) &&
      selected(row["Male Tag Partners"], male) &&
      selectedCombinedFemale(row, female) &&
      matchesSceneTags(row, filters.sceneTags ?? []) &&
      matchesSceneType(row, filters.sceneType ?? []) &&
      (!network.length ||
        network.includes((row["Network/Studio"] ?? "").toLocaleLowerCase())) &&
      (!site.length ||
        site.includes((row["Site/Webserie"] ?? "").toLocaleLowerCase())) &&
      matchesDataColumns
    );
  });
  const optionRows = scenes.filter(
    (row) =>
      (!network.length ||
        network.includes((row["Network/Studio"] ?? "").toLocaleLowerCase())) &&
      (!site.length ||
        site.includes((row["Site/Webserie"] ?? "").toLocaleLowerCase())),
  );

  const optionSets = {
    maleTagPartner: new Set<string>(),
    femaleTagPartner: new Set<string>(),
    networkStudio: new Set<string>(),
    siteWebserie: new Set<string>(),
  };
  const sceneNameGenders = new Map<string, string>();
  const sceneNames = [
    ...new Set(
      optionRows
        .map((row) =>
          performerOptionName(row.Name)
            .replace(/\s*\{\d+\}/g, "")
            .trim(),
        )
        .filter(Boolean),
    ),
  ];
  const supabase = await createClient();
  for (let start = 0; start < sceneNames.length; start += 500) {
    const { data, error } = await supabase
      .from("Performers")
      .select("Name, Gender")
      .in("Name", sceneNames.slice(start, start + 500));
    if (error)
      throw new Error(
        `Could not resolve scene performer genders: ${error.message}`,
      );
    for (const performer of data ?? [])
      sceneNameGenders.set(
        normalizedPerformerName(performer.Name),
        performer.Gender ?? "",
      );
  }
  const currentPerformerKey = normalizedPerformerName(performerName);
  for (const row of optionRows) {
    const sceneName = (row.Name ?? "").trim();
    const sceneNameBase = performerOptionName(sceneName)
      .replace(/\s*\{\d+\}/g, "")
      .trim();
    const sceneNameKey = normalizedPerformerName(sceneNameBase);
    const sceneNameGender =
      sceneNameGenders.get(sceneNameKey)?.toLocaleLowerCase() ?? "";
    if (sceneNameKey && sceneNameKey !== currentPerformerKey) {
      if (
        sceneNameGender.includes("male") &&
        !sceneNameGender.includes("female")
      )
        optionSets.maleTagPartner.add(sceneName);
      else if (
        sceneNameGender.includes("female") ||
        sceneNameGender.includes("trans")
      )
        optionSets.femaleTagPartner.add(sceneName);
    }
    values(row["Male Tag Partners"])
      .filter(
        (value) =>
          normalizedPerformerName(
            value.replace(/\s*\{\d+\}/g, "").replace(/\s*\(Trans\)\s*$/i, ""),
          ) !== currentPerformerKey,
      )
      .forEach((value) => optionSets.maleTagPartner.add(value));
    combinedFemaleTagPartners(
      row["Female Tag Partners"],
      row["Trans Tag Partners"],
    )
      .filter(
        (value) =>
          normalizedPerformerName(performerOptionName(value)) !==
          normalizedPerformerName(performerName),
      )
      .forEach((value) => optionSets.femaleTagPartner.add(value));
    if (row["Network/Studio"])
      optionSets.networkStudio.add(row["Network/Studio"]);
    if (
      row["Site/Webserie"] &&
      (!network.length ||
        network.includes((row["Network/Studio"] ?? "").toLocaleLowerCase()))
    )
      optionSets.siteWebserie.add(row["Site/Webserie"]);
  }
  const availableSorts: SceneSort[] = [
    "created_at",
    "updated_at",
    "release-date",
    "data18-id",
    "duration",
    "title",
  ];
  const sort = availableSorts.includes(filters.sort as SceneSort)
    ? (filters.sort as SceneSort)
    : "created_at";
  const direction = filters.direction === "desc" ? -1 : 1;
  rows.sort((a, b) => {
    if (sort === "data18-id") {
      const firstId = data18SceneId(a);
      const secondId = data18SceneId(b);
      if (firstId === null) return secondId === null ? 0 : 1;
      if (secondId === null) return -1;
      return (firstId - secondId) * direction;
    }

    const result =
      sort === "created_at"
        ? a.created_at.localeCompare(b.created_at)
        : sort === "updated_at"
          ? a.updated_at.localeCompare(b.updated_at)
          : sort === "title"
            ? (a.Title ?? "").localeCompare(b.Title ?? "")
            : sort === "release-date"
              ? (a["Release Date"] ?? "").localeCompare(b["Release Date"] ?? "")
              : (a.Duration ?? -1) - (b.Duration ?? -1);
    return result * direction;
  });
  const pageSize = Math.min(
    100,
    Math.max(1, Math.floor(filters.pageSize ?? 24)),
  );
  const total = rows.length,
    totalPages = Math.ceil(total / pageSize);
  const page = Math.min(
    Math.max(1, Math.floor(filters.page ?? 1)),
    Math.max(1, totalPages),
  );
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);
  return {
    records: pageRows.map((row) =>
      toScene(row, mainPerformersByScene.get(row.id) ?? performerName),
    ),
    total,
    page,
    pageSize,
    totalPages,
    sort,
    available: true,
    filterOptions: {
      maleTagPartner: uniquePerformerOptions(optionSets.maleTagPartner),
      femaleTagPartner: uniquePerformerOptions(optionSets.femaleTagPartner),
      networkStudio: [...optionSets.networkStudio].sort((a, b) =>
        a.localeCompare(b),
      ),
      siteWebserie: [...optionSets.siteWebserie].sort((a, b) =>
        a.localeCompare(b),
      ),
      tags: sceneTagOptions(optionRows),
      sceneType: sceneTypeOptions(optionRows),
      dataColumns: sceneDataFilterOptions,
    } satisfies SceneFilterOptions,
  };
}

export async function getScenesForPairing(
  mainPerformerName: string,
  mainPerformerCategory: Category,
  partnerName: string,
  filters: SceneFilters = {},
  mainPerformerGender = "",
) {
  const { scenes, mainPerformersByScene } = await scenesForPerformer(
    mainPerformerName,
    mainPerformerCategory,
  );
  const partnerKey = normalizedPerformerName(
    partnerName.replace(/\s*\{\d+\}/g, "").replace(/\s*\(Trans\)\s*$/i, ""),
  );
  const pairedPerformerKeys = new Set([
    normalizedPerformerName(mainPerformerName),
    partnerKey,
  ]);
  const male = normalizeValues(filters.maleTagPartner);
  const female = normalizeValues(filters.femaleTagPartner);
  const normalizedGender = mainPerformerGender.toLocaleLowerCase();
  const mainIsMale = normalizedGender === "male";
  const mainIsFemale =
    normalizedGender === "female" || normalizedGender === "trans";
  const q = filters.q?.trim().toLocaleLowerCase() ?? "";
  const pairingScenes = scenes.filter((row) => {
    const primaryPerformerKey = normalizedPerformerName(
      mainPerformersByScene.get(row.id) ?? "",
    );
    const tagPartners = [
      ...values(row["Male Tag Partners"]),
      ...values(row["Female Tag Partners"]),
      ...values(row["Trans Tag Partners"]),
    ].map((name) =>
      normalizedPerformerName(
        name.replace(/\s*\{\d+\}/g, "").replace(/\s*\(Trans\)\s*$/i, ""),
      ),
    );
    return (
      primaryPerformerKey === partnerKey || tagPartners.includes(partnerKey)
    );
  });
  const rows = pairingScenes.filter(
    (row) =>
      (!q || `${row.Title} ${row.Name}`.toLocaleLowerCase().includes(q)) &&
      (selected(row["Male Tag Partners"], male) ||
        !male.length ||
        (mainIsMale && male.includes(normalizedPerformerName(row.Name)))) &&
      (selectedCombinedFemale(row, female) ||
        !female.length ||
        (mainIsFemale &&
          female.includes(
            normalizedPerformerName(performerOptionName(row.Name)),
          ))) &&
      matchesSceneTags(row, filters.sceneTags ?? []) &&
      matchesSceneType(row, filters.sceneType ?? []) &&
      (!filters.networkStudio?.length ||
        normalizeValues(filters.networkStudio).includes(
          (row["Network/Studio"] ?? "").toLocaleLowerCase(),
        )) &&
      (!filters.siteWebserie?.length ||
        normalizeValues(filters.siteWebserie).includes(
          (row["Site/Webserie"] ?? "").toLocaleLowerCase(),
        )),
  );

  const availableSorts: SceneSort[] = [
    "created_at",
    "updated_at",
    "release-date",
    "data18-id",
    "duration",
    "title",
  ];
  const sort = availableSorts.includes(filters.sort as SceneSort)
    ? (filters.sort as SceneSort)
    : "created_at";
  const direction = filters.direction === "desc" ? -1 : 1;
  rows.sort((a, b) => {
    if (sort === "data18-id") {
      const firstId = data18SceneId(a);
      const secondId = data18SceneId(b);
      if (firstId === null) return secondId === null ? 0 : 1;
      if (secondId === null) return -1;
      return (firstId - secondId) * direction;
    }
    const result =
      sort === "created_at"
        ? a.created_at.localeCompare(b.created_at)
        : sort === "updated_at"
          ? a.updated_at.localeCompare(b.updated_at)
          : sort === "title"
            ? a.Title.localeCompare(b.Title)
            : sort === "release-date"
              ? (a["Release Date"] ?? "").localeCompare(b["Release Date"] ?? "")
              : (a.Duration ?? -1) - (b.Duration ?? -1);
    return result * direction;
  });

  const optionSets = {
    maleTagPartner: new Set<string>(),
    femaleTagPartner: new Set<string>(),
    networkStudio: new Set<string>(),
    siteWebserie: new Set<string>(),
  };
  for (const row of pairingScenes) {
    if (row.Name.trim()) {
      if (mainIsMale) optionSets.maleTagPartner.add(row.Name);
      else if (mainIsFemale) optionSets.femaleTagPartner.add(row.Name);
    }
    values(row["Male Tag Partners"])
      .filter(
        (value) =>
          !pairedPerformerKeys.has(
            normalizedPerformerName(
              value.replace(/\s*\{\d+\}/g, "").replace(/\s*\(Trans\)\s*$/i, ""),
            ),
          ),
      )
      .forEach((value) => optionSets.maleTagPartner.add(value));
    combinedFemaleTagPartners(
      row["Female Tag Partners"],
      row["Trans Tag Partners"],
    )
      .filter(
        (value) =>
          !pairedPerformerKeys.has(
            normalizedPerformerName(performerOptionName(value)),
          ),
      )
      .forEach((value) => optionSets.femaleTagPartner.add(value));
    if (row["Network/Studio"])
      optionSets.networkStudio.add(row["Network/Studio"]);
  }
  const selectedNetworks = normalizeValues(filters.networkStudio);
  for (const row of pairingScenes) {
    if (
      row["Site/Webserie"] &&
      (!selectedNetworks.length ||
        selectedNetworks.includes(
          (row["Network/Studio"] ?? "").toLocaleLowerCase(),
        ))
    )
      optionSets.siteWebserie.add(row["Site/Webserie"]);
  }
  const pageSize = Math.min(
    100,
    Math.max(1, Math.floor(filters.pageSize ?? 24)),
  );
  const total = rows.length;
  const totalPages = Math.ceil(total / pageSize);
  const page = Math.min(
    Math.max(1, Math.floor(filters.page ?? 1)),
    Math.max(1, totalPages),
  );
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);
  return {
    records: pageRows.map((row) =>
      toScene(row, mainPerformersByScene.get(row.id) ?? mainPerformerName),
    ),
    total,
    page,
    pageSize,
    totalPages,
    sort,
    available: true,
    filterOptions: {
      maleTagPartner: uniquePerformerOptions(optionSets.maleTagPartner),
      femaleTagPartner: uniquePerformerOptions(optionSets.femaleTagPartner),
      networkStudio: [...optionSets.networkStudio].sort((a, b) =>
        a.localeCompare(b),
      ),
      siteWebserie: [...optionSets.siteWebserie].sort((a, b) =>
        a.localeCompare(b),
      ),
      tags: sceneTagOptions(pairingScenes),
      sceneType: sceneTypeOptions(pairingScenes),
      dataColumns: sceneDataFilterOptions,
    } satisfies SceneFilterOptions,
  };
}
