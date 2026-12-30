import { z } from "zod";
import { performerFormSections } from "@/lib/performer-form-fields";

const performerFieldShape = Object.fromEntries(
  performerFormSections.flatMap((section) =>
    section.fields.map((field) => [field.name, z.string()]),
  ),
) as Record<string, z.ZodString>;

const categories = new Set(["pornstars", "of-models", "celebrities"]);
const genders = new Set(["Female", "Male", "Trans"]);

export const performerFormSchema = z
  .object(performerFieldShape)
  .superRefine((values, context) => {
    if (!values.Name?.trim()) {
      context.addIssue({
        code: "custom",
        path: ["Name"],
        message: "Enter a performer name.",
      });
    }
    if (!categories.has(values.Category ?? "")) {
      context.addIssue({
        code: "custom",
        path: ["Category"],
        message: "Choose a category.",
      });
    }
    if (values.Category === "pornstars" && !genders.has(values.Gender ?? "")) {
      context.addIssue({
        code: "custom",
        path: ["Gender"],
        message: "Choose a gender: Female, Male, or Trans.",
      });
    }

    for (const field of ["Rating", "Rank", "Age", "Height", "Weight"]) {
      const value = values[field]?.trim();
      if (!value) continue;
      const number = Number(value);
      if (!Number.isFinite(number)) {
        context.addIssue({
          code: "custom",
          path: [field],
          message: "Enter a valid number.",
        });
      } else if (
        (field === "Rank" || field === "Age") &&
        !Number.isInteger(number)
      ) {
        context.addIssue({
          code: "custom",
          path: [field],
          message: "Enter a whole number.",
        });
      }
    }

    const born = values.Born?.trim();
    if (born) {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(born);
      const date = match
        ? new Date(
            Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
          )
        : null;
      if (!match || !date || date.toISOString().slice(0, 10) !== born) {
        context.addIssue({
          code: "custom",
          path: ["Born"],
          message: "Choose a valid birth date.",
        });
      } else if (born > new Date().toISOString().slice(0, 10)) {
        context.addIssue({
          code: "custom",
          path: ["Born"],
          message: "Birth date cannot be in the future.",
        });
      }
    }
  });

export type PerformerFormValues = z.infer<typeof performerFormSchema>;
