import { createClient } from "@/lib/supabase/server";

export type PerformerOptionKey =
  | "ethnicity"
  | "nationality"
  | "bodyType"
  | "bodyShape"
  | "breastType"
  | "breastImplantType"
  | "breastSize"
  | "breastShape"
  | "bootyType"
  | "bootySize"
  | "bootyShape"
  | "ageGroup";

export type PerformerCustomOptions = Record<PerformerOptionKey, string[]>;

function uniqueValues(values: Array<string | null | undefined>): string[] {
  const unique = new Map<string, string>();
  for (const value of values) {
    const cleaned = value?.trim();
    if (cleaned && !unique.has(cleaned.toLocaleLowerCase()))
      unique.set(cleaned.toLocaleLowerCase(), cleaned);
  }
  return [...unique.values()];
}

export async function getPerformerCustomOptions(): Promise<PerformerCustomOptions> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("Custom Options")
    .select("*")
    .order("ID");
  if (error)
    throw new Error(`Could not load custom form options: ${error.message}`);
  const rows = data ?? [];

  return {
    ethnicity: uniqueValues(rows.map((row) => row.Ethnicity)),
    nationality: uniqueValues(
      rows.flatMap((row) => [
        row["Nationality (North America)"],
        row["Nationality (South America)"],
        row["Nationality (Asia)"],
        row["Nationality (Europe)"],
        row["Nationality (Africa)"],
        row["Nationality (Oceania)"],
      ]),
    ),
    bodyType: uniqueValues(rows.map((row) => row["Body Type"])),
    bodyShape: uniqueValues(rows.map((row) => row["Body Shape"])),
    breastType: uniqueValues(rows.map((row) => row["Breast Type"])),
    breastImplantType: uniqueValues(
      rows.map((row) => row["Breast Implant Type"]),
    ),
    breastSize: uniqueValues(rows.map((row) => row["Breast Size"])),
    breastShape: uniqueValues(rows.map((row) => row["Breast Shape"])),
    bootyType: uniqueValues(rows.map((row) => row["Booty Type"])),
    bootySize: uniqueValues(rows.map((row) => row["Booty Size"])),
    bootyShape: uniqueValues(rows.map((row) => row["Booty Shape"])),
    ageGroup: uniqueValues(rows.map((row) => row.Age)),
  };
}
