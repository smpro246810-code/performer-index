"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEditor } from "@/lib/auth/roles";
import { performerSlug, getPerformerById } from "@/lib/performers";
import { sceneFormFieldNames } from "@/lib/scene-form-fields";
import { sceneFormSchema } from "@/lib/scene-form-schema";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type CreateSceneState = { error?: string };

function lines(value: string) {
  return [...new Set(value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean))];
}

export async function createScene(
  _previousState: CreateSceneState,
  formData: FormData,
): Promise<CreateSceneState> {
  await requireEditor();
  const parsed = sceneFormSchema.safeParse({
    performerId: formData.get("performerId"),
    ...Object.fromEntries(sceneFormFieldNames.map((key) => [
      key,
      formData.get(key) ?? "",
    ])),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Review the scene fields and try again." };
  const values = parsed.data;
  const durationValues = [values.durationHours, values.durationMinutes, values.durationSeconds];
  const duration = durationValues.some((value) => value.trim())
    ? Number(values.durationHours || 0) * 3600 + Number(values.durationMinutes || 0) * 60 + Number(values.durationSeconds || 0)
    : null;

  const mainPerformer = await getPerformerById(values.performerId);
  if (!mainPerformer) return { error: "The selected performer could not be found." };
  const performerIds = [values.performerId];
  const supabase = await createClient();
  if (values.studio.trim()) {
    const { data: distributor, error: distributorError } = await supabase
      .from("Distributor Options")
      .select("ID")
      .eq("Distributor", values.studio.trim())
      .limit(1)
      .maybeSingle();
    if (distributorError) return { error: `Could not validate Network/Studio: ${distributorError.message}` };
    if (!distributor) return { error: "Choose a Network/Studio from the available options." };
  }
  if (values.site.trim()) {
    if (!values.studio.trim()) return { error: "Choose a Network/Studio before choosing a Site/Webserie." };
    const { data: studio, error: studioError } = await supabase
      .from("Network Studio Options")
      .select("ID")
      .eq("Distributor", values.studio.trim())
      .eq("Studio", values.site.trim())
      .limit(1)
      .maybeSingle();
    if (studioError) return { error: `Could not validate Site/Webserie: ${studioError.message}` };
    if (!studio) return { error: "Choose a Site/Webserie mapped to the selected Network/Studio." };
  }
  const { data: performers, error: performerError } = await supabase.from("Performers").select("id").in("id", performerIds);
  if (performerError) return { error: `Could not validate performers: ${performerError.message}` };
  if ((performers?.length ?? 0) !== performerIds.length) return { error: "One or more selected performers could not be found." };

  const sceneValues: Database["public"]["Tables"]["Scenes"]["Insert"] = {
    Name: values.title.trim(),
    Title: values.title.trim(),
    "Release Date": values.releaseDate.trim() || null,
    Duration: duration,
    "Network/Studio": values.studio.trim() || null,
    "Site/Webserie": values.site.trim() || null,
    "Thumbnail URLs": lines(values.thumbnailUrls),
    "Video Stills URLs": lines(values.videoStillUrls),
    "Picture Sets": lines(values.pictureSets),
    "Source URL": values.sourceUrl.trim() || null,
    "Video Links": lines(values.videoLinks),
    "Data18/IAFD URL": lines(values.data18Urls),
    "Is VR Video?": values.isVrVideo === "true" ? true : values.isVrVideo === "false" ? false : null,
    "TeleSave?": values.teleSave === "true" ? true : values.teleSave === "false" ? false : null,
    "Male Tag Partners": lines(values.maleTagPartners),
    "Female Tag Partners": lines(values.femaleTagPartners),
  };
  const { data: scene, error } = await supabase.from("Scenes").insert(sceneValues).select("id").single();
  if (error || !scene) return { error: `Could not save scene: ${error?.message ?? "Unknown database error."}` };

  const { error: linkError } = await supabase.from("ScenePerformers").insert(
    performerIds.map((performer_id) => ({ scene_id: scene.id, performer_id })),
  );
  if (linkError) {
    await supabase.from("Scenes").delete().eq("id", scene.id);
    return { error: `Could not link scene to performers: ${linkError.message}` };
  }

  const categoryPath = { pornstars: "pornstar", "of-models": "model", celebrities: "celeb" }[mainPerformer.category];
  const profilePath = `/${categoryPath}/${performerSlug(mainPerformer.name)}`;
  const requestedReturn = formData.get("returnTo");
  let returnHref = `${profilePath}#scenes`;
  if (typeof requestedReturn === "string" && requestedReturn.startsWith("/") && !requestedReturn.startsWith("//")) {
    try {
      const candidate = new URL(requestedReturn, "https://profile-viewer.local");
      if (candidate.origin === "https://profile-viewer.local" && candidate.pathname === profilePath) {
        returnHref = `${candidate.pathname}${candidate.search}${candidate.hash}`;
      }
    } catch {
      // Keep the performer scenes fallback for malformed return URLs.
    }
  }
  revalidatePath(profilePath);
  redirect(returnHref);
}
