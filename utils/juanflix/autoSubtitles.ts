import type { MediaStream } from "@jellyfin/sdk/lib/generated-client";
import { langEq } from "@/utils/jellyfin/subtitleUtils";
import { SUBTITLES_OFF } from "@/utils/subtitles/subtitleIndex";

/** The family's language: subtitles follow the audio against this one. */
export const JUANFLIX_LANGUAGE = "spa";

/**
 * JuanFlix: the subtitle that goes with an audio track, as on Netflix.
 * Audio in another language gets the full subtitles in the family's
 * language; audio in that language gets only its forced track (signs and
 * foreign lines), or none. Null when the file has nothing to offer, so the
 * caller keeps what it had.
 */
export const subtitleForAudio = (
  streams: MediaStream[] | null | undefined,
  audioIndex: number | null | undefined,
  language: string = JUANFLIX_LANGUAGE,
): number | null => {
  const all = streams ?? [];
  const audio = all.find((s) => s.Type === "Audio" && s.Index === audioIndex);
  if (!audio) return null;
  const subs = all.filter(
    (s) =>
      s.Type === "Subtitle" && s.Index != null && langEq(s.Language, language),
  );

  if (langEq(audio.Language, language)) {
    return subs.find((s) => s.IsForced)?.Index ?? SUBTITLES_OFF;
  }

  const full = subs.filter((s) => !s.IsForced);
  if (full.length === 0) return null;
  // A hearing-impaired track describes sounds too: the plain one first.
  return (full.find((s) => !s.IsHearingImpaired) ?? full[0]).Index ?? null;
};
