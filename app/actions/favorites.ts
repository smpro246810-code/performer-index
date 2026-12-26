"use server";

import { revalidatePath } from "next/cache";
import { requireEditor } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";

export type FavoriteEntity = "performer" | "scene";

export async function setFavorite(
  entity: FavoriteEntity,
  id: string,
  favorite: boolean,
): Promise<{ success: true } | { success: false; error: string }> {
  await requireEditor();

  if (!id || (entity !== "performer" && entity !== "scene")) {
    return { success: false, error: "Invalid favorite target." };
  }

  const supabase = await createClient();
  const table = entity === "performer" ? "Performers" : "Scenes";
  const { data, error } = await supabase
    .from(table)
    .update({ Favorite: favorite })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) return { success: false, error: "Could not update favorite." };
  if (!data) return { success: false, error: "This item could not be found." };

  revalidatePath("/", "layout");
  return { success: true };
}
