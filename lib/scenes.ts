import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/performers";
import type { Json } from "@/lib/supabase/database.types";
import { getImageSource } from "@/lib/image-urls";

export type Scene = {
  id: string;
  sceneNumber: string;
  title: string;
  thumbnailCandidates: string[];
  videoStills: string[];
  originalUrl: string;
  data18Url: string;
  videoUrl: string;
  duration: string;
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
  "id" | "scene-id" | "release-date" | "duration" | "title";

export type SceneFilterOptions = {
  maleTagPartner: string[];
  femaleTagPartner: string[];
  networkStudio: string[];
  siteWebserie: string[];
};

export type SceneFilters = {
  q?: string;
  maleTagPartner?: string[];
  femaleTagPartner?: string[];
  networkStudio?: string[];
  siteWebserie?: string[];
  sort?: string;
  direction?: string;
  page?: number;
  pageSize?: number;
};

const defaultFilterOptions: SceneFilterOptions = {
  maleTagPartner: [],
  femaleTagPartner: [],
  networkStudio: [],
  siteWebserie: [],
};

function field(row: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number") return String(value);
  }
  return "";
}

function names(value: string): string[] {
  const unique = new Map<string, string>();
  for (const group of value.split(/[,;\n|]+/)) {
    for (const item of group.split(/[\[{]\s*\+?\d+\s*[\]}]/)) {
      const name = item.trim();
      if (name && !unique.has(name.toLocaleLowerCase())) {
        unique.set(name.toLocaleLowerCase(), name);
      }
    }
  }
  return [...unique.values()];
}

function partnerOptions(values: string[]): string[] {
  const unique = new Map<string, string>();
  for (const value of values) {
    for (const name of names(value)) {
      if (!unique.has(name.toLocaleLowerCase())) {
        unique.set(name.toLocaleLowerCase(), name);
      }
    }
  }
  return [...unique.values()].sort((first, second) =>
    first.localeCompare(second),
  );
}

function countItems(value: string): number | null {
  if (!value) return null;
  if (/^\d+$/.test(value.trim())) return Number(value.trim());
  const items = value
    .split(/[\r\n,;|]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  return items.length || null;
}

function releaseDateTimestamp(value: string): number | null {
  if (!value.trim()) return null;
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? null : timestamp;
}

function durationInSeconds(value: string): number | null {
  const normalized = value.trim().toLocaleLowerCase();
  if (!normalized) return null;

  const clockParts = normalized.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
  if (clockParts) {
    return clockParts[3]
      ? Number(clockParts[1]) * 3600 +
          Number(clockParts[2]) * 60 +
          Number(clockParts[3])
      : Number(clockParts[1]) * 60 + Number(clockParts[2]);
  }

  const hours = normalized.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/);
  const minutes = normalized.match(
    /(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)\b/,
  );
  const seconds = normalized.match(
    /(\d+(?:\.\d+)?)\s*(?:s|sec|secs|second|seconds)\b/,
  );
  if (!hours && !minutes && !seconds) return null;

  return (
    Number(hours?.[1] ?? 0) * 3600 +
    Number(minutes?.[1] ?? 0) * 60 +
    Number(seconds?.[1] ?? 0)
  );
}

function compareNullableNumbers(
  first: number | null,
  second: number | null,
  ascending: boolean,
): number {
  if (first === null) return second === null ? 0 : 1;
  if (second === null) return -1;
  return (first - second) * (ascending ? 1 : -1);
}

function compareSceneRows(
  first: Record<string, unknown>,
  second: Record<string, unknown>,
  sort: "release-date" | "duration",
  ascending: boolean,
): number {
  if (sort === "release-date") {
    return compareNullableNumbers(
      releaseDateTimestamp(
        field(first, "Release Date", "Date Released", "Date"),
      ),
      releaseDateTimestamp(
        field(second, "Release Date", "Date Released", "Date"),
      ),
      ascending,
    );
  }

  return compareNullableNumbers(
    durationInSeconds(field(first, "Duration", "Runtime", "Length")),
    durationInSeconds(field(second, "Duration", "Runtime", "Length")),
    ascending,
  );
}

function urls(value: string): string[] {
  return [...value.matchAll(/https?:\/\/[^\s"'<>|,]+/gi)]
    .map(([url]) => url.replace(/[).;]+$/, ""))
    .filter(Boolean);
}

function toScene(
  row: Record<string, unknown>,
  index: number,
  includeMetadata = false,
): Scene {
  const id = field(row, "ID");
  return {
    id: id || String(index),
    sceneNumber: field(row, "Scene Id") || id,
    title: field(row, "Title", "Video Label") || "Untitled scene",
    thumbnailCandidates: urls(field(row, "Thumbnail")),
    videoStills: includeMetadata
      ? field(row, "Video Stills")
          .split(/\r?\n/)
          .map((value) => getImageSource(value.trim()))
          .filter((value): value is string => Boolean(value))
      : [],
    originalUrl: field(row, "Original URL"),
    data18Url: field(row, "Data18/IAFD URL"),
    videoUrl: field(row, "Video Link", "Original URL"),
    duration: field(row, "Duration", "Runtime", "Length"),
    releaseDate: field(row, "Release Date", "Date Released", "Date"),
    studio: field(row, "Network/Studio", "Network", "Studio"),
    site: field(row, "Site/Webserie", "Site", "Webserie"),
    mainPerformer: field(row, "Pornstar", "Performer"),
    malePerformers: names(field(row, "Male Tag Partner", "Male Partners")),
    femalePerformers: names(
      field(row, "Female Tag Partner", "Female Partners"),
    ),
    screenCapsCount: countItems(field(row, "ScreenCaps")),
    ...(includeMetadata ? { metadata: row } : {}),
  };
}

export function sceneTitleSlug(title: string): string {
  return (
    title
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "") || "scene"
  );
}

function sceneTableName(performerName: string, category: Category): string {
  const prefix = {
    pornstars: "pornstar",
    "of-models": "of_model",
    celebrities: "celeb",
  }[category];
  return `${prefix}__${performerName}`;
}

export async function getSceneForPerformer(
  performerName: string,
  category: Category,
  sceneId: string,
): Promise<Scene | null> {
  const supabase = await createClient();
  const client = supabase as unknown as SupabaseClient;
  const tableName = sceneTableName(performerName, category);
  const { data, error } = await client
    .from(tableName)
    .select("*")
    .eq("ID", sceneId)
    .maybeSingle();

  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205") return null;
    throw new Error(`Could not load scene ${sceneId}: ${error.message}`);
  }
  return data ? toScene(data as Record<string, unknown>, 0, true) : null;
}

function stringArray(
  record: { [key: string]: Json | undefined },
  key: string,
): string[] {
  const value = record[key];
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function readFilterOptions(value: Json | null): SceneFilterOptions {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return defaultFilterOptions;
  }
  return {
    maleTagPartner: partnerOptions(stringArray(value, "maleTagPartner")),
    femaleTagPartner: partnerOptions(stringArray(value, "femaleTagPartner")),
    networkStudio: stringArray(value, "networkStudio"),
    siteWebserie: stringArray(value, "siteWebserie"),
  };
}

async function readFilterOptionsFromTable(
  client: SupabaseClient,
  tableName: string,
  columns: {
    male: string | null;
    female: string | null;
    network: string | null;
    site: string | null;
  },
): Promise<SceneFilterOptions> {
  const values: SceneFilterOptions = {
    maleTagPartner: [],
    femaleTagPartner: [],
    networkStudio: [],
    siteWebserie: [],
  };
  const sets = {
    maleTagPartner: new Set<string>(),
    femaleTagPartner: new Set<string>(),
    networkStudio: new Set<string>(),
    siteWebserie: new Set<string>(),
  };
  const selectedColumns = [
    columns.male,
    columns.female,
    columns.network,
    columns.site,
  ].filter((column): column is string => Boolean(column));
  if (!selectedColumns.length) return values;
  const pageSize = 500;

  for (let start = 0; ; start += pageSize) {
    const { data, error } = await client
      .from(tableName)
      .select(selectedColumns.map((column) => `"${column}"`).join(","))
      .not("ID", "is", null)
      .order("ID", { ascending: true })
      .range(start, start + pageSize - 1);

    if (error) {
      throw new Error(
        `Could not read scene filter values for ${tableName}: ${error.message}`,
      );
    }

    const rows = (data ?? []) as unknown[];
    for (const row of rows) {
      if (typeof row !== "object" || row === null || Array.isArray(row))
        continue;
      const record = row as Record<string, unknown>;
      const valuesByKey = {
        maleTagPartner: columns.male ? record[columns.male] : undefined,
        femaleTagPartner: columns.female ? record[columns.female] : undefined,
        networkStudio: columns.network ? record[columns.network] : undefined,
        siteWebserie: columns.site ? record[columns.site] : undefined,
      };
      for (const key of Object.keys(sets) as Array<keyof typeof sets>) {
        const value = valuesByKey[key];
        if (typeof value === "string" && value.trim())
          sets[key].add(value.trim());
      }
    }

    if (rows.length < pageSize) break;
  }

  values.maleTagPartner = partnerOptions([...sets.maleTagPartner]);
  values.femaleTagPartner = partnerOptions([...sets.femaleTagPartner]);
  values.networkStudio = [...sets.networkStudio].sort((first, second) =>
    first.localeCompare(second),
  );
  values.siteWebserie = [...sets.siteWebserie].sort((first, second) =>
    first.localeCompare(second),
  );
  return values;
}

function normalizeValues(values: string[] | undefined): string[] {
  return [
    ...new Set((values ?? []).map((value) => value.trim()).filter(Boolean)),
  ].slice(0, 100);
}

function normalizeSort(value: string | undefined): SceneSort {
  return value === "scene-id" ||
    value === "release-date" ||
    value === "duration" ||
    value === "title"
    ? value
    : "id";
}

export async function getScenesForPerformer(
  performerName: string,
  category: Category,
  filters: SceneFilters = {},
) {
  const supabase = await createClient();
  const client = supabase as unknown as SupabaseClient;
  const tableName = sceneTableName(performerName, category);
  const pageSize = Math.min(
    100,
    Math.max(1, Math.floor(filters.pageSize ?? 24)),
  );
  const requestedPage = Math.max(1, Math.floor(filters.page ?? 1));
  const query = filters.q?.trim().slice(0, 120) ?? "";
  const networkStudio = normalizeValues(filters.networkStudio);
  const selected = {
    maleTagPartner: normalizeValues(filters.maleTagPartner),
    femaleTagPartner: normalizeValues(filters.femaleTagPartner),
    networkStudio,
    siteWebserie: networkStudio.length
      ? normalizeValues(filters.siteWebserie)
      : [],
  };
  const sort = normalizeSort(filters.sort);
  const sortColumn = {
    id: "ID",
    "scene-id": "Scene Id",
    "release-date": "Release Date",
    duration: "Duration",
    title: "Title",
  }[sort];
  const sortAscending = filters.direction !== "desc";

  const schemaResponse = await client.from(tableName).select("*").limit(1);
  if (schemaResponse.error) {
    if (
      schemaResponse.error.code === "42P01" ||
      schemaResponse.error.code === "PGRST205"
    ) {
      return {
        records: [] as Scene[],
        total: 0,
        page: 1,
        pageSize,
        totalPages: 0,
        sort,
        available: false,
        filterOptions: defaultFilterOptions,
      };
    }
    throw new Error(
      `Could not inspect scene columns for ${tableName}: ${schemaResponse.error.message || JSON.stringify(schemaResponse.error)}`,
    );
  }
  const availableColumns = new Set(
    Object.keys((schemaResponse.data?.[0] ?? {}) as Record<string, unknown>),
  );
  const firstColumn = (...candidates: string[]) =>
    candidates.find((candidate) => availableColumns.has(candidate)) ?? null;
  const columns = {
    male: firstColumn("Male Tag Partner", "Male Partners"),
    female: firstColumn("Female Tag Partner", "Female Partners"),
    network: firstColumn("Network/Studio", "Network", "Studio"),
    site: firstColumn("Site/Webserie", "Site", "Webserie"),
  };

  const applyFilters = (
    request: ReturnType<ReturnType<SupabaseClient["from"]>["select"]>,
  ) => {
    let filtered = request.not("ID", "is", null);
    if (query) filtered = filtered.ilike("Title", `%${query}%`);
    for (const partner of selected.maleTagPartner) {
      filtered = filtered.ilike("Male Tag Partner", `%${partner}%`);
    }
    for (const partner of selected.femaleTagPartner) {
      filtered = filtered.ilike("Female Tag Partner", `%${partner}%`);
    }
    return filtered;
  };

  const [countResponse, optionsResponse] = await Promise.all([
    applyFilters(
      client.from(tableName).select("ID", { count: "exact", head: true }),
    ),
    supabase.rpc("performer_scene_filter_options", { scene_table: tableName }),
  ]);

  if (countResponse.error) {
    if (
      countResponse.error.code === "42P01" ||
      countResponse.error.code === "PGRST205"
    ) {
      return {
        records: [] as Scene[],
        total: 0,
        page: 1,
        pageSize,
        totalPages: 0,
        sort,
        available: false,
        filterOptions: defaultFilterOptions,
      };
    }
    throw new Error(
      `Could not count scenes for ${tableName}: ${countResponse.error.message || JSON.stringify(countResponse.error)}`,
    );
  }
  const hasNetworkSiteFilters =
    selected.networkStudio.length > 0 || selected.siteWebserie.length > 0;
  const needsValueSort = sort === "release-date" || sort === "duration";
  let filteredRows: Record<string, unknown>[] | null = null;
  let networkDependentSites: string[] | null = null;
  let total = countResponse.count ?? 0;

  if (hasNetworkSiteFilters) {
    const baseTotal = total;
    const matchingBaseRows: Record<string, unknown>[] = [];
    const batchSize = 500;

    for (let start = 0; start < baseTotal; start += batchSize) {
      const { data: batch, error } = await applyFilters(
        client.from(tableName).select("*"),
      )
        .order(sortColumn, { ascending: sortAscending, nullsFirst: false })
        .range(start, start + batchSize - 1);

      if (error) {
        throw new Error(
          `Could not load scenes for ${tableName}: ${error.message || JSON.stringify(error)}`,
        );
      }
      matchingBaseRows.push(...((batch ?? []) as Record<string, unknown>[]));
      if ((batch?.length ?? 0) < batchSize) break;
    }

    const selectedNetwork = new Set(
      selected.networkStudio.map((value) => value.toLocaleLowerCase()),
    );
    const selectedSite = new Set(
      selected.siteWebserie.map((value) => value.toLocaleLowerCase()),
    );
    const networkMatchedRows = selectedNetwork.size
      ? matchingBaseRows.filter((row) => {
          const network = columns.network
            ? field(row, columns.network).toLocaleLowerCase()
            : "";
          return selectedNetwork.has(network);
        })
      : matchingBaseRows;
    if (selectedNetwork.size) {
      networkDependentSites = [
        ...new Set(
          networkMatchedRows
            .map((row) => (columns.site ? field(row, columns.site) : ""))
            .filter(Boolean),
        ),
      ].sort((first, second) => first.localeCompare(second));
    }
    filteredRows = selectedSite.size
      ? networkMatchedRows.filter((row) => {
          const site = columns.site
            ? field(row, columns.site).toLocaleLowerCase()
            : "";
          return selectedSite.has(site);
        })
      : networkMatchedRows;
    total = filteredRows.length;
  }

  if (needsValueSort && !filteredRows) {
    filteredRows = [];
    const batchSize = 500;
    for (let start = 0; start < total; start += batchSize) {
      const { data: batch, error } = await applyFilters(
        client.from(tableName).select("*"),
      )
        .order(sortColumn, { ascending: sortAscending, nullsFirst: false })
        .range(start, start + batchSize - 1);

      if (error) {
        throw new Error(
          `Could not load scenes for ${tableName}: ${error.message || JSON.stringify(error)}`,
        );
      }
      filteredRows.push(...((batch ?? []) as Record<string, unknown>[]));
      if ((batch?.length ?? 0) < batchSize) break;
    }
  }

  if (needsValueSort && filteredRows) {
    filteredRows.sort((first, second) =>
      compareSceneRows(first, second, sort, sortAscending),
    );
  }

  const totalPages = Math.ceil(total / pageSize);
  const page = Math.min(requestedPage, Math.max(1, totalPages));
  let rows: Record<string, unknown>[];
  if (filteredRows) {
    rows = filteredRows.slice((page - 1) * pageSize, page * pageSize);
  } else {
    const { data, error } = await applyFilters(
      client.from(tableName).select("*"),
    )
      .order(sortColumn, { ascending: sortAscending, nullsFirst: false })
      .range((page - 1) * pageSize, page * pageSize - 1);

    if (error)
      throw new Error(
        `Could not load scenes for ${tableName}: ${error.message || JSON.stringify(error)}`,
      );
    rows = (data ?? []) as Record<string, unknown>[];
  }
  // A missing or stale RPC schema cache falls back to the same values from the scene table.
  const baseFilterOptions = optionsResponse.error
    ? await readFilterOptionsFromTable(client, tableName, columns)
    : readFilterOptions(optionsResponse.data);
  const filterOptions = networkDependentSites
    ? { ...baseFilterOptions, siteWebserie: networkDependentSites }
    : baseFilterOptions;

  return {
    records: rows.map((row, index) =>
      toScene(row, (page - 1) * pageSize + index),
    ),
    total,
    page,
    pageSize,
    totalPages,
    sort,
    available: true,
    filterOptions,
  };
}
