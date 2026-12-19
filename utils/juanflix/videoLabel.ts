import type {
  MediaSourceInfo,
  MediaStream,
} from "@jellyfin/sdk/lib/generated-client/models";

/**
 * JuanFlix: what the Video line says. A file's own video title is whatever
 * the site it came from wrote there (often its address), so the app names the
 * picture itself: JuanFlix, its resolution, codec and HDR.
 */
export const videoLabel = (stream: MediaStream | undefined): string => {
  const parts = ["JuanFlix"];
  const height = stream?.Height ?? 0;
  const width = stream?.Width ?? 0;
  // Wide films are short: 1920x800 is still 1080p, so read the width too.
  if (width >= 3200 || height >= 2000) parts.push("4K");
  else if (width >= 1800 || height >= 1000) parts.push("1080p");
  else if (width >= 1200 || height >= 700) parts.push("720p");
  else if (height > 0) parts.push(`${height}p`);
  if (stream?.Codec) parts.push(stream.Codec.toUpperCase());
  const range = stream?.VideoRangeType ?? stream?.VideoRange;
  if (range && range !== "SDR" && range !== "Unknown") parts.push(range);
  return parts.join(" · ");
};

/**
 * The name of a media source: by its picture when it is the item's only one,
 * by its own name (the version) when there are several to tell apart.
 */
export const mediaSourceLabel = (
  source: MediaSourceInfo,
  sourceCount: number,
): string => {
  if (sourceCount > 1 && source.Name) return source.Name;
  return videoLabel(source.MediaStreams?.find((s) => s.Type === "Video"));
};
