"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEditor } from "@/lib/auth/roles";
import { performerSlug, getPerformerById } from "@/lib/performers";
import { sceneFormFieldNames } from "@/lib/scene-form-fields";
import { sceneFormSchema, type SceneFormValues } from "@/lib/scene-form-schema";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { sceneTitleSlug } from "@/lib/scenes";
import { formatSceneTitle } from "@/lib/format";

export type CreateSceneState = { error?: string };

function lines(value: string) {
  return [
    ...new Set(
      value
        .split(/\r?\n/)
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];
}

function databaseSceneError(error: unknown, action: "save" | "update"): string {
  const databaseError =
    error && typeof error === "object"
      ? (error as {
          code?: string;
          constraint?: string;
          message?: string;
        })
      : {};
  const duplicateKeyText = [databaseError.constraint, databaseError.message]
    .filter(Boolean)
    .join(" ");

  if (
    databaseError.code === "23505" &&
    duplicateKeyText.includes("Data18/IAFD URL")
  ) {
    return "A scene with the same Data18/IAFD URL already exists. Please use a unique Data18/IAFD URL.";
  }

  const message = databaseError.message ?? "Unknown database error.";
  return action === "save"
    ? `Could not save scene: ${message}`
    : `Could not update scene: ${message}`;
}

async function findTaggedPerformerIds(
  supabase: Awaited<ReturnType<typeof createClient>>,
  names: string[],
): Promise<{ ids?: string[]; error?: string }> {
  const normalizeName = (name: string) =>
    name.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase();
  const wantedNames = new Set(names.map(normalizeName).filter(Boolean));
  if (!wantedNames.size) return { ids: [] };

  const matchingIds = new Set<string>();
  for (let from = 0; ; from += 500) {
    const { data, error } = await supabase
      .from("Performers")
      .select("id, Name")
      .order("id")
      .range(from, from + 499);
    if (error)
      return {
        error: `Could not match tagged performer profiles: ${error.message}`,
      };

    for (const performer of data ?? []) {
      if (wantedNames.has(normalizeName(performer.Name))) {
        matchingIds.add(performer.id);
      }
    }
    if ((data?.length ?? 0) < 500) break;
  }

  return { ids: [...matchingIds] };
}

function durationSeconds(values: SceneFormValues) {
  const durationValues = [
    values.durationHours,
    values.durationMinutes,
    values.durationSeconds,
  ];
  return durationValues.some((value) => value.trim())
    ? Number(values.durationHours || 0) * 3600 +
        Number(values.durationMinutes || 0) * 60 +
        Number(values.durationSeconds || 0)
    : null;
}

function teleLabelFromForm(values: SceneFormValues, mainPerformerName: string) {
  const clean = (value: string) => value.replace(/\s*\{\d+\}/g, "").trim();
  const femaleNames = lines(values.femaleTagPartners)
    .map(clean)
    .filter(Boolean);
  const transNames = lines(values.transTagPartners).map(clean).filter(Boolean);
  const transKeys = new Set(
    transNames.map((name) =>
      name.normalize("NFKC").trim().toLocaleLowerCase().replace(/\s+/g, " "),
    ),
  );
  const performers = [
    mainPerformerName,
    ...femaleNames.filter(
      (name) =>
        !transKeys.has(
          name
            .normalize("NFKC")
            .trim()
            .toLocaleLowerCase()
            .replace(/\s+/g, " "),
        ),
    ),
    ...transNames.map((name) => `${name} (Trans)`),
  ]
    .map(clean)
    .filter(Boolean);
  const uniquePerformers = [
    ...new Map(
      performers.map((name) => [
        name.normalize("NFKC").toLocaleLowerCase(),
        name,
      ]),
    ).values(),
  ];
  const performerPart = uniquePerformers.join(" & ");
  const networkAndSite = [values.studio, values.site]
    .map(clean)
    .filter(Boolean)
    .join(" - ");
  const networkPart = networkAndSite ? ` (# ${networkAndSite})` : "";
  const title = formatSceneTitle(clean(values.title));
  const titlePart = title ? ` (~ ${title})` : "";

  return `${performerPart}${networkPart}${titlePart}`;
}

function sceneValuesFromForm(
  values: SceneFormValues,
  mainPerformerName: string,
): Database["public"]["Tables"]["Scenes"]["Insert"] {
  return {
    Name: mainPerformerName.trim(),
    Title: values.title.trim(),
    "Release Date": values.releaseDate.trim() || null,
    Duration: durationSeconds(values),
    "Network/Studio": values.studio.trim() || null,
    "Site/Webserie": values.site.trim() || null,
    "Thumbnail URLs": lines(values.thumbnailUrls),
    "Video Stills URLs": lines(values.videoStillUrls),
    "Picture Sets": lines(values.pictureSets),
    "Source URL": values.sourceUrl.trim() || null,
    "Video Links": lines(values.videoLinks),
    "Data18/IAFD URL": lines(values.data18Urls),
    "Telegram Link":
      values.teleSave === "true" ? values.telegramLink.trim() || null : null,
    TeleLabel: teleLabelFromForm(values, mainPerformerName) || null,
    "Is VR Video?":
      values.isVrVideo === "true"
        ? true
        : values.isVrVideo === "false"
          ? false
          : null,
    "TeleSave?":
      values.teleSave === "true"
        ? true
        : values.teleSave === "false"
          ? false
          : null,
    "Male Tag Partners": lines(values.maleTagPartners),
    "Female Tag Partners": lines(values.femaleTagPartners),
    "Trans Tag Partners": lines(values.transTagPartners),
  };
}

async function ensureSceneIdentity(
  supabase: Awaited<ReturnType<typeof createClient>>,
  sceneId: string,
  performerName: string,
  title: string,
) {
  const expectedName = performerName.trim();
  const expectedTitle = title.trim();
  const { data: scene, error } = await supabase
    .from("Scenes")
    .select("Name, Title")
    .eq("id", sceneId)
    .maybeSingle();
  if (error)
    return {
      error: `Could not verify saved scene name and title: ${error.message}`,
    };
  if (!scene) return { error: "The saved scene could not be found." };
  if (scene.Name === expectedName && scene.Title === expectedTitle) return {};

  const { data: correctedScene, error: correctionError } = await supabase
    .from("Scenes")
    .update({
      Name: expectedName,
      Title: expectedTitle,
      updated_at: new Date().toISOString(),
    })
    .eq("id", sceneId)
    .select("Name, Title")
    .maybeSingle();
  if (correctionError)
    return {
      error: `Could not correct saved scene name and title: ${correctionError.message}`,
    };
  if (
    !correctedScene ||
    correctedScene.Name !== expectedName ||
    correctedScene.Title !== expectedTitle
  )
    return {
      error:
        "The database did not save the main performer name and scene title in their expected columns.",
    };

  return {};
}

function sceneValuesFromFormData(formData: FormData) {
  return sceneFormSchema.safeParse({
    performerId: formData.get("performerId"),
    ...Object.fromEntries(
      sceneFormFieldNames.map((key) => [key, formData.get(key) ?? ""]),
    ),
  });
}

export async function createScene(
  _previousState: CreateSceneState,
  formData: FormData,
): Promise<CreateSceneState> {
  await requireEditor();
  const parsed = sceneValuesFromFormData(formData);
  if (!parsed.success)
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Review the scene fields and try again.",
    };
  const values = parsed.data;

  const mainPerformer = await getPerformerById(values.performerId);
  if (!mainPerformer)
    return { error: "The selected performer could not be found." };
  const supabase = await createClient();
  if (values.studio.trim()) {
    const { data: distributor, error: distributorError } = await supabase
      .from("Distributor Options")
      .select("ID")
      .eq("Distributor", values.studio.trim())
      .limit(1)
      .maybeSingle();
    if (distributorError)
      return {
        error: `Could not validate Network/Studio: ${distributorError.message}`,
      };
    if (!distributor)
      return { error: "Choose a Network/Studio from the available options." };
  }
  if (values.site.trim()) {
    if (!values.studio.trim())
      return {
        error: "Choose a Network/Studio before choosing a Site/Webserie.",
      };
    const { data: studio, error: studioError } = await supabase
      .from("Network Studio Options")
      .select("ID")
      .eq("Distributor", values.studio.trim())
      .eq("Studio", values.site.trim())
      .limit(1)
      .maybeSingle();
    if (studioError)
      return {
        error: `Could not validate Site/Webserie: ${studioError.message}`,
      };
    if (!studio)
      return {
        error: "Choose a Site/Webserie mapped to the selected Network/Studio.",
      };
  }
  const taggedPerformerNames = [
    ...lines(values.femaleTagPartners),
    ...lines(values.transTagPartners),
    ...lines(values.maleTagPartners),
  ];
  const taggedPerformerResult = await findTaggedPerformerIds(
    supabase,
    taggedPerformerNames,
  );
  if (taggedPerformerResult.error)
    return { error: taggedPerformerResult.error };
  const performerIds = [
    ...new Set([values.performerId, ...(taggedPerformerResult.ids ?? [])]),
  ];
  const { data: performers, error: performerError } = await supabase
    .from("Performers")
    .select("id, Name, Category")
    .in("id", performerIds);
  if (performerError)
    return {
      error: `Could not validate performers: ${performerError.message}`,
    };
  if ((performers?.length ?? 0) !== performerIds.length)
    return { error: "One or more selected performers could not be found." };

  const selectedMainPerformer = performers?.find(
    (performer) => performer.id === values.performerId,
  );
  if (!selectedMainPerformer)
    return { error: "The selected main performer could not be found." };

  const sceneValues = sceneValuesFromForm(values, selectedMainPerformer.Name);
  const { data: scene, error } = await supabase
    .from("Scenes")
    .insert(sceneValues)
    .select("id")
    .single();
  if (error || !scene)
    return {
      error: databaseSceneError(error, "save"),
    };

  const identityResult = await ensureSceneIdentity(
    supabase,
    scene.id,
    selectedMainPerformer.Name,
    values.title,
  );
  if (identityResult.error) {
    await supabase.from("Scenes").delete().eq("id", scene.id);
    return { error: identityResult.error };
  }

  const { error: linkError } = await supabase.from("ScenePerformers").insert(
    performerIds.map((performer_id) => ({
      scene_id: scene.id,
      performer_id,
    })),
  );
  if (linkError) {
    await supabase.from("Scenes").delete().eq("id", scene.id);
    return {
      error: `Could not link scene to performers: ${linkError.message}`,
    };
  }

  const categoryPath = {
    pornstars: "pornstar",
    "of-models": "model",
    celebrities: "celeb",
  }[mainPerformer.category];
  const profilePath = `/${categoryPath}/${performerSlug(mainPerformer.name)}`;
  const requestedReturn = formData.get("returnTo");
  let returnHref = `${profilePath}#scenes`;
  if (
    typeof requestedReturn === "string" &&
    requestedReturn.startsWith("/") &&
    !requestedReturn.startsWith("//")
  ) {
    try {
      const candidate = new URL(
        requestedReturn,
        "https://performer-index.local",
      );
      if (
        candidate.origin === "https://performer-index.local" &&
        candidate.pathname === profilePath
      ) {
        returnHref = `${candidate.pathname}${candidate.search}${candidate.hash}`;
      }
    } catch {
      // Keep the performer scenes fallback for malformed return URLs.
    }
  }
  for (const performer of performers ?? []) {
    const performerCategory =
      performer.Category === "OF Model"
        ? "of-models"
        : performer.Category === "Celebrity"
          ? "celebrities"
          : "pornstars";
    const linkedProfilePath = `/${({ pornstars: "pornstar", "of-models": "model", celebrities: "celeb" } as const)[performerCategory]}/${performerSlug(performer.Name)}`;
    revalidatePath(linkedProfilePath);
  }
  revalidatePath(profilePath);
  redirect(returnHref);
}

export async function updateScene(
  sceneId: string,
  _previousState: CreateSceneState,
  formData: FormData,
): Promise<CreateSceneState> {
  await requireEditor();
  const parsed = sceneValuesFromFormData(formData);
  if (!parsed.success)
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Review the form fields and try again.",
    };
  const values = parsed.data;
  const mainPerformer = await getPerformerById(values.performerId);
  if (!mainPerformer)
    return { error: "The selected performer could not be found." };

  const supabase = await createClient();
  const { data: currentScene, error: sceneReadError } = await supabase
    .from("Scenes")
    .select("*")
    .eq("id", sceneId)
    .maybeSingle();
  if (sceneReadError)
    return {
      error: `Could not load the scene to update: ${sceneReadError.message}`,
    };
  if (!currentScene)
    return {
      error: "This scene could not be found. It may have been deleted.",
    };

  const { data: performerLink, error: linkReadError } = await supabase
    .from("ScenePerformers")
    .select("scene_id")
    .eq("scene_id", sceneId)
    .eq("performer_id", values.performerId)
    .maybeSingle();
  if (linkReadError)
    return {
      error: `Could not verify the scene performer: ${linkReadError.message}`,
    };
  if (!performerLink)
    return { error: "This scene is not linked to the selected performer." };

  if (values.studio.trim()) {
    const { data: distributor, error } = await supabase
      .from("Distributor Options")
      .select("ID")
      .eq("Distributor", values.studio.trim())
      .limit(1)
      .maybeSingle();
    if (error)
      return { error: `Could not validate Network/Studio: ${error.message}` };
    if (!distributor)
      return { error: "Choose a Network/Studio from the available options." };
  }
  if (values.site.trim()) {
    if (!values.studio.trim())
      return {
        error: "Choose a Network/Studio before choosing a Site/Webserie.",
      };
    const { data: studio, error } = await supabase
      .from("Network Studio Options")
      .select("ID")
      .eq("Distributor", values.studio.trim())
      .eq("Studio", values.site.trim())
      .limit(1)
      .maybeSingle();
    if (error)
      return { error: `Could not validate Site/Webserie: ${error.message}` };
    if (!studio)
      return {
        error: "Choose a Site/Webserie mapped to the selected Network/Studio.",
      };
  }

  const { data: updatedScene, error: updateError } = await supabase
    .from("Scenes")
    .update({
      ...sceneValuesFromForm(values, mainPerformer.name),
      updated_at: new Date().toISOString(),
    })
    .eq("id", sceneId)
    .select("id")
    .maybeSingle();
  if (updateError) return { error: databaseSceneError(updateError, "update") };
  if (!updatedScene)
    return {
      error: "This scene could not be updated. It may have been deleted.",
    };

  const identityResult = await ensureSceneIdentity(
    supabase,
    sceneId,
    mainPerformer.name,
    values.title,
  );
  if (identityResult.error) return { error: identityResult.error };

  const categoryPath = {
    pornstars: "pornstar",
    "of-models": "model",
    celebrities: "celeb",
  }[mainPerformer.category];
  const profilePath = `/${categoryPath}/${performerSlug(mainPerformer.name)}`;
  const detailPath = `/scenes/${sceneTitleSlug(values.title)}?performer=${encodeURIComponent(performerSlug(mainPerformer.name))}&category=${encodeURIComponent(mainPerformer.category)}&id=${encodeURIComponent(sceneId)}`;
  revalidatePath(profilePath);
  revalidatePath(
    `/scenes/${sceneTitleSlug(currentScene.Title || currentScene.Name)}`,
  );
  revalidatePath(`/scenes/${sceneTitleSlug(values.title)}`);
  revalidatePath("/scenes/[slug]/edit", "page");
  redirect(detailPath);
}

export type DeleteSceneState = { error?: string };

export async function deleteScene(
  sceneId: string,
  performerId: string,
  _previousState: DeleteSceneState,
  formData: FormData,
): Promise<DeleteSceneState> {
  await requireEditor();
  const mainPerformer = await getPerformerById(performerId);
  if (!mainPerformer)
    return { error: "The selected performer could not be found." };

  const supabase = await createClient();
  const { data: currentScene, error: readError } = await supabase
    .from("Scenes")
    .select("id, Title, Name")
    .eq("id", sceneId)
    .maybeSingle();
  if (readError)
    return {
      error: `Could not load the scene to delete: ${readError.message}`,
    };
  if (!currentScene)
    return {
      error: "This scene could not be found. It may already have been deleted.",
    };

  const { data: performerLink, error: linkError } = await supabase
    .from("ScenePerformers")
    .select("scene_id")
    .eq("scene_id", sceneId)
    .eq("performer_id", performerId)
    .maybeSingle();
  if (linkError)
    return {
      error: `Could not verify the scene performer: ${linkError.message}`,
    };
  if (!performerLink)
    return { error: "This scene is not linked to the selected performer." };

  const { data: deletedScene, error: deleteError } = await supabase
    .from("Scenes")
    .delete()
    .eq("id", sceneId)
    .select("id")
    .maybeSingle();
  if (deleteError)
    return { error: `Could not delete scene: ${deleteError.message}` };
  if (!deletedScene)
    return {
      error:
        "This scene could not be deleted. It may already have been removed.",
    };

  const categoryPath = {
    pornstars: "pornstar",
    "of-models": "model",
    celebrities: "celeb",
  }[mainPerformer.category];
  const profilePath = `/${categoryPath}/${performerSlug(mainPerformer.name)}`;
  const requestedReturn = formData.get("returnTo");
  let returnHref = `${profilePath}#scenes`;
  if (
    typeof requestedReturn === "string" &&
    requestedReturn.startsWith("/") &&
    !requestedReturn.startsWith("//")
  ) {
    try {
      const candidate = new URL(
        requestedReturn,
        "https://performer-index.local",
      );
      if (
        candidate.origin === "https://performer-index.local" &&
        candidate.pathname === profilePath
      ) {
        returnHref = `${candidate.pathname}${candidate.search}${candidate.hash}`;
      }
    } catch {
      // Keep the performer scenes fallback for malformed return URLs.
    }
  }
  revalidatePath(profilePath);
  revalidatePath(
    `/scenes/${sceneTitleSlug(currentScene.Title || currentScene.Name)}`,
  );
  redirect(returnHref);
}
