import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/performers";
import { extractImageSources } from "@/lib/image-urls";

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
  teleSave: boolean;
  releaseDate: string;
  studio: string;
  site: string;
  mainPerformer: string;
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
  dataColumns: readonly string[];
};
export type SceneFilters = {
  q?: string;
  maleTagPartner?: string[];
  femaleTagPartner?: string[];
  networkStudio?: string[];
  siteWebserie?: string[];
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
  const match = /^#?\s*(\d+)$/.exec(row["Data18 Scene Id"]?.trim() ?? "");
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
    teleSave: row["TeleSave?"] === true,
    releaseDate: row["Release Date"] ?? "",
    studio: row["Network/Studio"] ?? "",
    site: row["Site/Webserie"] ?? "",
    mainPerformer,
    malePerformers: values(row["Male Tag Partners"]),
    femalePerformers: values(row["Female Tag Partners"]),
    screenCapsCount: videoStills.length || null,
    ...(includeMetadata
      ? { metadata: row as unknown as Record<string, unknown> }
      : {}),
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
      selected(row["Female Tag Partners"], female) &&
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
    values(row["Female Tag Partners"]).forEach((value) =>
      optionSets.femaleTagPartner.add(value),
    );
    if (row["Network/Studio"])
      optionSets.networkStudio.add(row["Network/Studio"]);
    if (row["Site/Webserie"]) optionSets.siteWebserie.add(row["Site/Webserie"]);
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
      dataColumns: sceneDataFilterOptions,
    } satisfies SceneFilterOptions,
  };
}
