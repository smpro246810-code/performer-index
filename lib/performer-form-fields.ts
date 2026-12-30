import type { PerformerOptionKey } from "@/lib/custom-options";

export type PerformerFieldKind =
  | "text"
  | "number"
  | "date"
  | "array"
  | "boolean"
  | "category"
  | "gender"
  | "options";
export type PerformerFormField = {
  name: string;
  kind: PerformerFieldKind;
  required?: boolean;
  help?: string;
  placeholder?: string;
  optionsKey?: PerformerOptionKey;
  multiple?: boolean;
};
export type PerformerFormSection = {
  title: string;
  description: string;
  fields: PerformerFormField[];
};

export const performerFormSections: PerformerFormSection[] = [
  {
    title: "Identity and background",
    description: "Core profile details used by the directory and profile page.",
    fields: [
      { name: "Name", kind: "text", required: true },
      { name: "Aliases", kind: "array" },
      { name: "Years active", kind: "text" },
      { name: "Category", kind: "category", required: true },
      { name: "Gender", kind: "gender", required: true },
      { name: "Rating", kind: "number" },
      { name: "Rank", kind: "number" },
      { name: "Age", kind: "number" },
      { name: "Born", kind: "date" },
      { name: "Birthplace", kind: "text" },
      {
        name: "Nationality",
        kind: "options",
        optionsKey: "nationality",
        multiple: true,
      },
      {
        name: "Ethnicity",
        kind: "options",
        optionsKey: "ethnicity",
        multiple: true,
      },
      { name: "Age Group", kind: "options", optionsKey: "ageGroup" },
      { name: "Sexuality", kind: "text" },
      { name: "Professions", kind: "array" },
      { name: "Performances", kind: "array" },
    ],
  },
  {
    title: "Appearance details",
    description: "",
    fields: [
      { name: "Height", kind: "number", placeholder: "Height(in cm)" },
      { name: "Weight", kind: "number", placeholder: "Weight(in kg)" },
      { name: "Measurements", kind: "text" },
      { name: "Bra/Cup Size", kind: "text" },
      { name: "Hair Color", kind: "array" },
      { name: "Eye Color", kind: "text" },
      { name: "Tattoos", kind: "array" },
      { name: "Piercings", kind: "array" },
      { name: "Pubic Hair", kind: "array" },
    ],
  },
  {
    title: "Body",
    description: "",
    fields: [
      { name: "Body Type", kind: "options", optionsKey: "bodyType" },
      { name: "Body Shape", kind: "options", optionsKey: "bodyShape" },
    ],
  },
  {
    title: "Boob",
    description: "",
    fields: [
      { name: "Breast Type", kind: "options", optionsKey: "breastType" },
      {
        name: "Breast Implant Type",
        kind: "options",
        optionsKey: "breastImplantType",
      },
      { name: "Breast Size", kind: "options", optionsKey: "breastSize" },
      { name: "Breast Shape", kind: "options", optionsKey: "breastShape" },
    ],
  },
  {
    title: "Butt",
    description: "",
    fields: [
      { name: "Booty Type", kind: "options", optionsKey: "bootyType" },
      { name: "Booty Size", kind: "options", optionsKey: "bootySize" },
      { name: "Booty Shape", kind: "options", optionsKey: "bootyShape" },
    ],
  },
  {
    title: "Images and collections",
    description: "",
    fields: [
      { name: "Profile Image URLs", kind: "array" },
      { name: "Picture Sets", kind: "array" },
    ],
  },
  {
    title: "SimpCity",
    description: "",
    fields: [
      { name: "SimpCity(XXX)", kind: "text" },
      { name: "SimpCity(OF)", kind: "text" },
      { name: "SimpCity(Insta)", kind: "text" },
      { name: "SimpCity(Celeb)", kind: "text" },
    ],
  },
  {
    title: "Sites",
    description: "",
    fields: [
      { name: "Babepedia", kind: "text" },
      { name: "Boobpedia", kind: "text" },
      { name: "Porn Pics", kind: "text" },
      { name: "TW Pornstars", kind: "text" },
      { name: "Leakshaven", kind: "text" },
      { name: "Bunkr", kind: "array" },
      { name: "WatchPorn", kind: "text" },
      { name: "FoxPrn", kind: "text" },
      { name: "HQporner", kind: "text" },
      { name: "WhoresHub", kind: "text" },
      { name: "Eporner", kind: "text" },
      { name: "Perverzija", kind: "text" },
      { name: "PornTrex", kind: "text" },
      { name: "TNAFlix", kind: "text" },
      { name: "Other Sites", kind: "array" },
    ],
  },
  {
    title: "Tracking",
    description: "",
    fields: [
      { name: "Last Simp Seen?", kind: "text" },
      { name: "TeleSave?", kind: "boolean" },
    ],
  },
];

export const performerArrayFields = new Set(
  performerFormSections.flatMap((section) =>
    section.fields
      .filter(
        (field) =>
          field.kind === "array" ||
          (field.kind === "options" && field.multiple),
      )
      .map((field) => field.name),
  ),
);
export const performerNumberFields = new Set(
  performerFormSections.flatMap((section) =>
    section.fields
      .filter((field) => field.kind === "number")
      .map((field) => field.name),
  ),
);
export const performerDateFields = new Set(
  performerFormSections.flatMap((section) =>
    section.fields
      .filter((field) => field.kind === "date")
      .map((field) => field.name),
  ),
);
export const performerBooleanFields = new Set(
  performerFormSections.flatMap((section) =>
    section.fields
      .filter((field) => field.kind === "boolean")
      .map((field) => field.name),
  ),
);
