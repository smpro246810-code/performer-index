export type SceneFormField = {
  name: string;
  kind: "text" | "date" | "number" | "duration" | "array" | "boolean";
  required?: boolean;
};

export type SceneFormSection = {
  title: string;
  fields: SceneFormField[];
};

export const sceneFormSections: SceneFormSection[] = [
  {
    title: "Scene Details",
    fields: [
      { name: "title", kind: "text", required: true },
      { name: "releaseDate", kind: "date" },
      { name: "duration", kind: "duration" },
      { name: "studio", kind: "text" },
      { name: "site", kind: "text" },
      { name: "femaleTagPartners", kind: "array" },
      { name: "transTagPartners", kind: "array" },
      { name: "maleTagPartners", kind: "array" },
    ],
  },
  {
    title: "Media & Sources",
    fields: [
      { name: "thumbnailUrls", kind: "array" },
      { name: "videoStillUrls", kind: "array" },
      { name: "pictureSets", kind: "array" },
      { name: "videoLinks", kind: "array" },
    ],
  },
  {
    title: "References",
    fields: [
      { name: "sourceUrl", kind: "text" },
      { name: "data18Urls", kind: "array" },
    ],
  },
  {
    title: "Video Flags",
    fields: [
      { name: "isVrVideo", kind: "boolean" },
      { name: "teleSave", kind: "boolean" },
      { name: "telegramLink", kind: "text" },
    ],
  },
];

export const sceneFormFieldNames = sceneFormSections.flatMap((section) =>
  section.fields.flatMap((field) =>
    field.kind === "duration"
      ? ["durationHours", "durationMinutes", "durationSeconds"]
      : [field.name],
  ),
);
