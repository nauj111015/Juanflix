/**
 * JuanFlix: release sites write their address into a file's track titles
 * ("www.some-site.ac"), and Jellyfin repeats it in every DisplayTitle the app
 * shows. Removed once, where the server's answer arrives, so every surface
 * (pickers, the native player's menus, downloads) gets the clean name.
 */

// An address: a scheme, a www, or a dotted name ending in a domain suffix.
const SITE =
  /(?:https?:\/\/)?(?:www\.)?[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.(?:ac|cc|cl|club|co|com|es|in|info|io|lat|live|lol|me|mx|net|org|pro|site|tk|to|top|tv|vip|ws|xyz)\b\/?/gi;

/** The title without any web address, its separators tidied. */
export const withoutSites = (title: string): string =>
  title
    .replace(SITE, "")
    .replace(/\s*-\s*(?=-)/g, "")
    .replace(/^[\s\-|·]+|[\s\-|·]+$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();

const STREAM_TYPES = new Set(["Audio", "Video", "Subtitle"]);

/**
 * Cleans, in place, every media stream in a server answer. A title that was
 * only an address becomes undefined, so the app falls back to its language.
 */
export const cleanStreamTitles = (value: unknown, depth = 0): void => {
  if (!value || typeof value !== "object" || depth > 12) return;
  if (Array.isArray(value)) {
    for (const entry of value) cleanStreamTitles(entry, depth + 1);
    return;
  }
  const record = value as Record<string, unknown>;
  if (typeof record.Type === "string" && STREAM_TYPES.has(record.Type)) {
    for (const key of ["Title", "DisplayTitle"] as const) {
      const text = record[key];
      if (typeof text !== "string") continue;
      const clean = withoutSites(text);
      if (clean !== text) record[key] = clean || undefined;
    }
  }
  for (const child of Object.values(record)) {
    if (child && typeof child === "object") cleanStreamTitles(child, depth + 1);
  }
};
