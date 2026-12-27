"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEditor } from "@/lib/auth/roles";
import {
  performerArrayFields,
  performerBooleanFields,
  performerDateFields,
  performerFormSections,
  performerNumberFields,
} from "@/lib/performer-form-fields";
import { performerFormSchema } from "@/lib/performer-form-schema";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type CreatePerformerState = { error?: string };

const storedCategoryLabels = {
  pornstars: "Pornstar",
  "of-models": "OF Model",
  celebrities: "Celebrity",
} as const;

function performerValuesFromForm(formData: FormData) {
  const allowedFields = performerFormSections.flatMap((section) =>
    section.fields.map((field) => field.name),
  );
  const rawValues = Object.fromEntries(
    allowedFields.map((field) => {
      const value = formData.get(field);
      return [field, typeof value === "string" ? value : ""];
    }),
  );
  const parsed = performerFormSchema.safeParse(rawValues);
  if (!parsed.success)
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Review the form fields and try again.",
    };
  const formValues = parsed.data;

  const category = formValues.Category as keyof typeof storedCategoryLabels;
  const values: Record<string, unknown> = {
    Name: formValues.Name.trim(),
    Category: storedCategoryLabels[category],
  };
  for (const field of allowedFields) {
    if (field === "Name" || field === "Category") continue;
    const value = (formValues[field] ?? "").trim();
    if (performerArrayFields.has(field)) {
      const items = value
        .split(/\r?\n/)
        .map((item) => item.trim())
        .filter(Boolean);
      values[field] = items.length ? items : null;
    } else if (performerNumberFields.has(field)) {
      if (!value) values[field] = null;
      else {
        const number = Number(value);
        if (!Number.isFinite(number))
          return { error: `${field} must be a valid number.` };
        if (
          (field === "Rank" || field === "Age") &&
          !Number.isInteger(number)
        ) {
          return { error: `${field} must be a whole number.` };
        }
        values[field] = number;
      }
    } else if (performerDateFields.has(field)) values[field] = value || null;
    else if (performerBooleanFields.has(field))
      values[field] =
        value === "true" ? true : value === "false" ? false : null;
    else values[field] = value || null;
  }
  return { values };
}

export async function createPerformer(
  _previousState: CreatePerformerState,
  formData: FormData,
): Promise<CreatePerformerState> {
  await requireEditor();

  const result = performerValuesFromForm(formData);
  if ("error" in result) return { error: result.error };

  const supabase = await createClient();
  const { error } = await supabase
    .from("Performers")
    .insert(
      result.values as Database["public"]["Tables"]["Performers"]["Insert"],
    );
  if (error) return { error: `Could not save profile: ${error.message}` };

  revalidatePath("/");
  redirect("/");
}

export async function updatePerformer(
  id: string,
  _previousState: CreatePerformerState,
  formData: FormData,
): Promise<CreatePerformerState> {
  await requireEditor();
  const result = performerValuesFromForm(formData);
  if ("error" in result) return { error: result.error };

  const supabase = await createClient();
  const { error } = await supabase
    .from("Performers")
    .update({
      ...(result.values as Database["public"]["Tables"]["Performers"]["Update"]),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) return { error: `Could not update profile: ${error.message}` };

  revalidatePath("/");
  revalidatePath(`/performers/${id}`);
  revalidatePath("/performers/[id]/edit", "page");
  redirect(`/performers/${id}`);
}

export type DeletePerformerState = { error?: string };

export async function deletePerformer(
  id: string,
  _previousState: DeletePerformerState,
  _formData: FormData,
): Promise<DeletePerformerState> {
  void _previousState;
  void _formData;
  await requireEditor();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("Performers")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) return { error: `Could not delete performer: ${error.message}` };
  if (!data)
    return {
      error:
        "This performer could not be found. It may already have been deleted.",
    };

  revalidatePath("/");
  redirect("/");
}
