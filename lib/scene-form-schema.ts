import { z } from "zod";
import { extractImageSources } from "@/lib/image-urls";

export const sceneFormSchema = z
  .object({
    performerId: z.string().uuid("Choose a valid main performer."),
    title: z.string(),
    releaseDate: z.string(),
    durationHours: z.string(),
    durationMinutes: z.string(),
    durationSeconds: z.string(),
    studio: z.string(),
    site: z.string(),
    thumbnailUrls: z.string(),
    videoStillUrls: z.string(),
    pictureSets: z.string(),
    sourceUrl: z.string(),
    videoLinks: z.string(),
    data18Urls: z.string(),
    isVrVideo: z.string(),
    teleSave: z.string(),
    telegramLink: z.string(),
    maleTagPartners: z.string(),
    femaleTagPartners: z.string(),
    transTagPartners: z.string(),
  })
  .superRefine((values, context) => {
    if (!values.title.trim()) {
      context.addIssue({
        code: "custom",
        path: ["title"],
        message: "Enter a scene title.",
      });
    }
    for (const field of [
      "durationHours",
      "durationMinutes",
      "durationSeconds",
    ] as const) {
      const value = values[field].trim();
      if (
        value &&
        (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)))
      ) {
        context.addIssue({
          code: "custom",
          path: [field],
          message: "Duration values must be whole numbers.",
        });
      }
    }
    for (const field of ["durationMinutes", "durationSeconds"] as const) {
      const value = values[field].trim();
      if (value && Number(value) > 59) {
        context.addIssue({
          code: "custom",
          path: [field],
          message: "Minutes and seconds must be between 0 and 59.",
        });
      }
    }
    const durationTotal =
      Number(values.durationHours || 0) * 3600 +
      Number(values.durationMinutes || 0) * 60 +
      Number(values.durationSeconds || 0);
    if (!Number.isSafeInteger(durationTotal)) {
      context.addIssue({
        code: "custom",
        path: ["durationHours"],
        message: "That duration is too large.",
      });
    }

    const releaseDate = values.releaseDate.trim();
    if (releaseDate) {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(releaseDate);
      const date = match
        ? new Date(
            Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
          )
        : null;
      if (!match || !date || date.toISOString().slice(0, 10) !== releaseDate) {
        context.addIssue({
          code: "custom",
          path: ["releaseDate"],
          message: "Choose a valid release date.",
        });
      }
    }

    for (const field of [
      "sourceUrl",
      "pictureSets",
      "videoLinks",
      "data18Urls",
    ]) {
      const raw =
        values[
          field as "sourceUrl" | "pictureSets" | "videoLinks" | "data18Urls"
        ];
      const urls = raw
        .split(/\r?\n/)
        .map((value) => value.trim())
        .filter(Boolean);
      for (const value of urls) {
        try {
          const url = new URL(value);
          if (!url.protocol.startsWith("http"))
            throw new Error("Invalid protocol");
        } catch {
          context.addIssue({
            code: "custom",
            path: [field],
            message: "Enter valid http(s) URLs, one per line.",
          });
          break;
        }
      }
    }

    for (const field of ["thumbnailUrls", "videoStillUrls"] as const) {
      const urls = values[field]
        .split(/\r?\n/)
        .map((value) => value.trim())
        .filter(Boolean);
      for (const value of urls) {
        if (extractImageSources(value).length === 0) {
          context.addIssue({
            code: "custom",
            path: [field],
            message:
              "Enter valid http(s) URLs or BBCode containing an [img] URL, one per line.",
          });
          break;
        }
      }
    }

    const telegramLink = values.telegramLink.trim();
    if (values.teleSave === "true" && telegramLink) {
      try {
        const url = new URL(telegramLink);
        if (!url.protocol.startsWith("http"))
          throw new Error("Invalid protocol");
      } catch {
        context.addIssue({
          code: "custom",
          path: ["telegramLink"],
          message: "Enter a valid Telegram link.",
        });
      }
    }
  });

export type SceneFormValues = z.infer<typeof sceneFormSchema>;
