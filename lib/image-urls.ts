export function getImageSource(value: string | undefined): string | null {
  if (!value) return null;

  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function extractImageSources(value: unknown): string[] {
  const sources: string[] = [];

  const addSource = (candidate: string) => {
    const source = getImageSource(candidate.trim());
    if (source && !sources.includes(source)) sources.push(source);
  };

  const readString = (entry: string) => {
    for (const line of entry
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean)) {
      const imageTags = /\[img(?:=([^\]\s]+))?\s*\]([\s\S]*?)\[\/img\]/gi;
      let foundImageTag = false;
      let match: RegExpExecArray | null;

      while ((match = imageTags.exec(line))) {
        foundImageTag = true;
        const attributeUrl = match[1]?.trim();
        const contentUrl = match[2]?.trim();
        addSource(attributeUrl || contentUrl || "");
      }

      if (foundImageTag) continue;

      const standaloneImageTags = /\[img=([^\]\s]+)\]/gi;
      while ((match = standaloneImageTags.exec(line))) {
        foundImageTag = true;
        addSource(match[1]?.trim() || "");
      }
      if (foundImageTag) continue;

      const visibleText = line.replace(/\[url(?:=[^\]]+)?\]|\[\/url\]/gi, "");
      const directUrls = visibleText.match(/https?:\/\/[^\s<>\[\]]+/gi) ?? [];
      for (const url of directUrls) addSource(url.replace(/[),.;]+$/, ""));
    }
  };

  if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === "string") readString(item);
    }
  } else if (typeof value === "string") {
    readString(value);
  }

  return sources;
}

export function extractPictureSetImageSources(value: unknown): string[] {
  const sources: string[] = [];

  const addSource = (candidate: string) => {
    const source = getImageSource(candidate.trim());
    if (source && !sources.includes(source)) sources.push(source);
  };

  const readString = (entry: string) => {
    const imageTags = /\[img(?:=([^\]\s]+))?\s*\]([\s\S]*?)\[\/img\]/gi;
    let match: RegExpExecArray | null;

    while ((match = imageTags.exec(entry))) {
      addSource(match[1]?.trim() || match[2]?.trim() || "");
    }

    const standaloneImageTags = /\[img=([^\]\s]+)\]/gi;
    while ((match = standaloneImageTags.exec(entry))) {
      addSource(match[1]?.trim() || "");
    }

    const directUrls = entry.match(/https?:\/\/[^\s<>\[\]]+/gi) ?? [];
    for (const candidate of directUrls) {
      const cleaned = candidate.replace(/[),.;]+$/, "");
      try {
        const pathname = new URL(cleaned).pathname;
        if (/\.(?:avif|bmp|gif|jpe?g|png|svg|webp)$/i.test(pathname)) {
          addSource(cleaned);
        }
      } catch {
        // Ignore malformed URLs.
      }
    }
  };

  if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === "string") readString(item);
    }
  } else if (typeof value === "string") {
    readString(value);
  }

  return sources;
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}
