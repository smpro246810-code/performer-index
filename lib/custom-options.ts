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

function optionValues(values: Array<string | null | undefined>): string[] {
  const unique = new Set<string>();
  const options: string[] = [];
  for (const value of values) {
    if (
      value === null ||
      value === undefined ||
      !value.trim() ||
      unique.has(value)
    )
      continue;
    unique.add(value);
    options.push(value);
  }
  return options;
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
    ethnicity: optionValues(rows.map((row) => row.Ethnicity)),
    nationality: optionValues(
      rows.flatMap((row) => [
        row["Nationality (North America)"],
        row["Nationality (South America)"],
        row["Nationality (Asia)"],
        row["Nationality (Europe)"],
        row["Nationality (Africa)"],
        row["Nationality (Oceania)"],
      ]),
    ),
    bodyType: optionValues(rows.map((row) => row["Body Type"])),
    bodyShape: optionValues(rows.map((row) => row["Body Shape"])),
    breastType: optionValues(rows.map((row) => row["Breast Type"])),
    breastImplantType: optionValues(
      rows.map((row) => row["Breast Implant Type"]),
    ),
    breastSize: optionValues(rows.map((row) => row["Breast Size"])),
    breastShape: optionValues(rows.map((row) => row["Breast Shape"])),
    bootyType: optionValues(rows.map((row) => row["Booty Type"])),
    bootySize: optionValues(rows.map((row) => row["Booty Size"])),
    bootyShape: optionValues(rows.map((row) => row["Booty Shape"])),
    ageGroup: optionValues(rows.map((row) => row.Age)),
  };
}
