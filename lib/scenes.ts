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
  ).map(normalizedPerformerName);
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
  const quotedColumn = `"${column}"`;
  const { data, error } = await supabase
    .from("Scenes")
    .select(quotedColumn)
    .not(quotedColumn as keyof SceneRow, "is", null);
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
  else query = query.eq(`"${column}"` as keyof SceneRow, value);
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
      : true,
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
  const performers = new Map<string, { name: string; category: Category }>();
  for (let start = 0; start < performerIds.length; start += 500) {
    const { data: chunk, error: performerError } = await supabase
      .from("Performers")
      .select("id, Name, Category")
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
      performers.set(performer.id, { name: performer.Name, category });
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
    { name: string; category: Category }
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
      .filter((item): item is { name: string; category: Category } =>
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
  const matching = rows.filter(
    (row) =>
      (!q || `${row.Title} ${row.Name}`.toLocaleLowerCase().includes(q)) &&
      selected(row["Male Tag Partners"], male) &&
      selectedCombinedFemale(row, female) &&
      matchesSceneTags(row, filters.sceneTags ?? []) &&
      matchesSceneType(row, filters.sceneType ?? []) &&
      (!networks.length ||
        networks.includes((row["Network/Studio"] ?? "").toLocaleLowerCase())) &&
      (!sites.length ||
        sites.includes((row["Site/Webserie"] ?? "").toLocaleLowerCase())) &&
      (!dataColumns.length ||
        (filters.dataMode === "missing"
          ? dataColumns.every((column) => !hasSceneDataValue(row, column))
          : dataColumns.some((column) => hasSceneDataValue(row, column)))),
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
      maleTagPartner: [...optionSets.maleTagPartner].sort((a, b) =>
        a.localeCompare(b),
      ),
      femaleTagPartner: [...optionSets.femaleTagPartner].sort((a, b) =>
        a.localeCompare(b),
      ),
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
    const mainPerformer = linkedNames.find(
      (name) => !taggedNames.has(normalizedPerformerName(name)),
    );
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
    site = network.length ? normalizeValues(filters.siteWebserie) : [];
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

  const optionSets = {
    maleTagPartner: new Set<string>(),
    femaleTagPartner: new Set<string>(),
    networkStudio: new Set<string>(),
    siteWebserie: new Set<string>(),
  };
  for (const row of scenes) {
    values(row["Male Tag Partners"]).forEach((value) =>
      optionSets.maleTagPartner.add(value),
    );
    combinedFemaleTagPartners(
      row["Female Tag Partners"],
      row["Trans Tag Partners"],
    ).forEach((value) => optionSets.femaleTagPartner.add(value));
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
      maleTagPartner: [...optionSets.maleTagPartner].sort((a, b) =>
        a.localeCompare(b),
      ),
      femaleTagPartner: [...optionSets.femaleTagPartner].sort((a, b) =>
        a.localeCompare(b),
      ),
      networkStudio: [...optionSets.networkStudio].sort((a, b) =>
        a.localeCompare(b),
      ),
      siteWebserie: [...optionSets.siteWebserie].sort((a, b) =>
        a.localeCompare(b),
      ),
      tags: sceneTagOptions(scenes),
      sceneType: sceneTypeOptions(scenes),
      dataColumns: sceneDataFilterOptions,
    } satisfies SceneFilterOptions,
  };
}
