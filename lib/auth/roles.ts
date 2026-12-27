import { redirect } from "next/navigation";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const viewerUserId = "9fa0357c-3d94-41a7-8ee4-cc37aeda10e0";
const editorUserId = "50c2375a-dc35-423c-94d8-951d0318b443";

export type AppRole = "viewer" | "editor";

export async function getCurrentRole(): Promise<AppRole | null> {
  // Supabase session validation reads the current time while checking token expiry.
  // Keep that request-specific read out of Next's prerendered shell.
  await io();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (userId === editorUserId) return "editor";
  if (userId === viewerUserId) return "viewer";
  return null;
}

export async function requireEditor() {
  const role = await getCurrentRole();
  if (!role) redirect("/login");
  if (role !== "editor") redirect("/");
}
