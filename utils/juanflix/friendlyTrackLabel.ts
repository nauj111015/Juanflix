import type { MediaStream } from "@jellyfin/sdk/lib/generated-client";

/**
 * JuanFlix: short Spanish track names, the way streaming apps list them:
 * "Español (México)", "Inglés · Forzado", "Español (Latino) · 5.1", instead
 * of the server's "Mexico (Forced) - Spanish - Predeterminado - Forzado -
 * SUBRIP". A language it does not know keeps the server's name.
 */

const LANGUAGES: Record<string, string> = {
  spa: "Español",
  es: "Español",
  eng: "Inglés",
  en: "Inglés",
  por: "Portugués",
  pt: "Portugués",
  jpn: "Japonés",
  ja: "Japonés",
  fre: "Francés",
  fra: "Francés",
  fr: "Francés",
  ger: "Alemán",
  deu: "Alemán",
  de: "Alemán",
  ita: "Italiano",
  it: "Italiano",
  kor: "Coreano",
  ko: "Coreano",
  chi: "Chino",
  zho: "Chino",
  zh: "Chino",
  rus: "Ruso",
  ru: "Ruso",
};

// Region words the release titles use, in the order they are tested.
const REGIONS: [RegExp, string][] = [
  [/latin|latam|latino|lat\b/i, "Latino"],
  [/m[eé]xic/i, "México"],
  [/spain|espa[ñn]a|castil|europe/i, "España"],
  [/brazil|brasil/i, "Brasil"],
  [/portugal/i, "Portugal"],
  [/united states|\busa?\b/i, "EE. UU."],
  [/united kingdom|\buk\b|brit/i, "Reino Unido"],
];

const regionOf = (title: string): string | undefined =>
  REGIONS.find(([pattern]) => pattern.test(title))?.[1];

const channelsOf = (stream: MediaStream): string | undefined => {
  const n = stream.Channels ?? 0;
  if (n >= 8) return "7.1";
  if (n >= 6) return "5.1";
  return undefined;
};

/** The short name of an audio or subtitle track, or null to keep the server's. */
export const friendlyTrackLabel = (stream: MediaStream): string | null => {
  const language = stream.Language
    ? LANGUAGES[stream.Language.toLowerCase()]
    : undefined;
  if (!language) return null;

  const title = `${stream.Title ?? ""} ${stream.DisplayTitle ?? ""}`;
  const region = regionOf(title);
  const parts = [region ? `${language} (${region})` : language];

  if (stream.Type === "Subtitle") {
    if (stream.IsForced || /forced|forzad/i.test(title)) parts.push("Forzado");
    if (stream.IsHearingImpaired || /\bsdh\b|\bcc\b/i.test(title))
      parts.push("CC");
  } else if (stream.Type === "Audio") {
    const channels = channelsOf(stream);
    if (channels) parts.push(channels);
    if (/commentary|comentario/i.test(title)) parts.push("Comentarios");
    // Jellyfin 12 marks the track in the title's own language.
    if ((stream as { IsOriginal?: boolean | null }).IsOriginal)
      parts.push("Original");
  }
  return parts.join(" · ");
};
