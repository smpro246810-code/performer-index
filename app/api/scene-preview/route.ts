import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { createClient } from "@/lib/supabase/server";

const sceneOwnerId = "61284e26-0fc9-46e8-9010-557bd642cf8a";

function isPrivateIpv4(address: string): boolean {
  const parts = address.split(".").map(Number);
  if (
    parts.length !== 4 ||
    parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)
  )
    return true;
  const [a, b] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function isPrivateAddress(address: string): boolean {
  if (isIP(address) === 4) return isPrivateIpv4(address);
  if (isIP(address) !== 6) return true;
  const normalized = address.toLowerCase();
  return (
    normalized === "::" ||
    normalized === "::1" ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    normalized.startsWith("fe8") ||
    normalized.startsWith("fe9") ||
    normalized.startsWith("fea") ||
    normalized.startsWith("feb") ||
    normalized.startsWith("ff") ||
    normalized.startsWith("::ffff:127.") ||
    normalized.startsWith("::ffff:10.") ||
    normalized.startsWith("::ffff:192.168.") ||
    normalized.startsWith("::ffff:172.")
  );
}

async function isPublicHttpsUrl(value: string): Promise<boolean> {
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.hostname === "localhost" ||
      url.hostname.endsWith(".localhost") ||
      url.hostname.endsWith(".local")
    )
      return false;

    if (isIP(url.hostname)) return !isPrivateAddress(url.hostname);
    const addresses = await lookup(url.hostname, { all: true, verbatim: true });
    return (
      addresses.length > 0 &&
      addresses.every(({ address }) => !isPrivateAddress(address))
    );
  } catch {
    return false;
  }
}

function attribute(tag: string, name: string): string | null {
  const match = tag.match(
    new RegExp(
      `(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,
      "i",
    ),
  );
  const value = match?.[1] ?? match?.[2] ?? match?.[3] ?? null;
  return value?.replace(/&amp;/gi, "&") ?? null;
}

function findImageUrl(html: string, pageUrl: string): string | null {
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  const candidates: string[] = [];

  for (const tag of metaTags) {
    const key = attribute(tag, "property") ?? attribute(tag, "name");
    if (
      [
        "og:image",
        "og:image:url",
        "twitter:image",
        "twitter:image:src",
      ].includes(key?.toLowerCase() ?? "")
    ) {
      const content = attribute(tag, "content");
      if (content) candidates.push(content);
    }
  }

  const linkTags = html.match(/<link\b[^>]*>/gi) ?? [];
  for (const tag of linkTags) {
    if (
      attribute(tag, "rel")?.toLowerCase().split(/\s+/).includes("image_src")
    ) {
      const href = attribute(tag, "href");
      if (href) candidates.push(href);
    }
  }

  const videoTags = html.match(/<video\b[^>]*>/gi) ?? [];
  for (const tag of videoTags) {
    const poster = attribute(tag, "poster");
    if (poster) candidates.push(poster);
  }

  const structuredThumbnails =
    html.match(/"thumbnailUrl"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/gi) ?? [];
  for (const match of structuredThumbnails) {
    const value = match.match(
      /"thumbnailUrl"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/i,
    )?.[1];
    if (value)
      candidates.push(value.replace(/\\\//g, "/").replace(/\\u0026/gi, "&"));
  }

  for (const candidate of candidates) {
    try {
      const imageUrl = new URL(candidate, pageUrl);
      if (
        imageUrl.protocol === "https:" &&
        !imageUrl.username &&
        !imageUrl.password
      )
        return imageUrl.toString();
    } catch {
      // Skip invalid image metadata.
    }
  }
  return null;
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims?.sub !== sceneOwnerId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pageUrl = new URL(request.url).searchParams.get("url");
  if (!pageUrl || !(await isPublicHttpsUrl(pageUrl))) {
    return Response.json({ error: "Invalid source URL" }, { status: 400 });
  }

  try {
    let currentUrl = pageUrl;
    let response: Response | null = null;
    for (let redirectCount = 0; redirectCount <= 3; redirectCount += 1) {
      response = await fetch(currentUrl, {
        headers: { Accept: "text/html,application/xhtml+xml" },
        redirect: "manual",
        signal: AbortSignal.timeout(6000),
      });
      if (response.status < 300 || response.status >= 400) break;
      const location = response.headers.get("location");
      if (!location || redirectCount === 3)
        return Response.json({ imageUrl: null });
      currentUrl = new URL(location, currentUrl).toString();
      if (!(await isPublicHttpsUrl(currentUrl)))
        return Response.json({ imageUrl: null });
    }

    if (
      !response?.ok ||
      !response.headers.get("content-type")?.includes("text/html")
    ) {
      return Response.json({ imageUrl: null });
    }
    const html = (await response.text()).slice(0, 2_000_000);
    const imageUrl = findImageUrl(html, currentUrl);
    if (imageUrl && !(await isPublicHttpsUrl(imageUrl))) {
      return Response.json({ imageUrl: null });
    }
    return Response.json({ imageUrl });
  } catch {
    return Response.json({ imageUrl: null });
  }
}
