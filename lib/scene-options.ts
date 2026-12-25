import { createClient } from "@/lib/supabase/server";

export type SceneDropdownOptions = {
  distributors: string[];
  studiosByDistributor: Record<string, string[]>;
};

const pageSize = 1000;

export async function getSceneDropdownOptions(): Promise<SceneDropdownOptions> {
  const supabase = await createClient();
  const distributors: string[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("Distributor Options")
      .select("Distributor")
      .order("ID")
      .range(from, from + pageSize - 1);
    if (error)
      throw new Error(
        `Could not load Distributor Options: ${error.message}. Check the read policy for this table.`,
      );
    distributors.push(
      ...(data ?? [])
        .map((row) => row.Distributor?.trim())
        .filter((value): value is string => Boolean(value)),
    );
    if (!data || data.length < pageSize) break;
  }

  const studioRows: Array<{
    Distributor: string | null;
    Studio: string | null;
  }> = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("Network Studio Options")
      .select("Distributor, Studio")
      .order("ID")
      .range(from, from + pageSize - 1);
    if (error)
      throw new Error(
        `Could not load Network Studio Options: ${error.message}. Check the read policy for this table.`,
      );
    studioRows.push(...(data ?? []));
    if (!data || data.length < pageSize) break;
  }

  const studiosByDistributor: Record<string, string[]> = {};
  for (const row of studioRows) {
    const distributor = row.Distributor?.trim();
    const studio = row.Studio?.trim();
    if (!distributor || !studio) continue;
    const studios = (studiosByDistributor[distributor] ??= []);
    if (!studios.includes(studio)) studios.push(studio);
  }
  return { distributors: [...new Set(distributors)], studiosByDistributor };
}
