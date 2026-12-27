import type { Api } from "@jellyfin/sdk";
import type {
  BaseItemDto,
  DeviceProfile,
} from "@jellyfin/sdk/lib/generated-client/models";
import { getShowApi } from "@jellyfin/sdk/lib/utils/api";
import {
  PREVIEW_MAX_BITRATE,
  PREVIEW_MAX_START_SEC,
  PREVIEW_START_RATIO,
} from "@/constants/JuanFlix";
import { getStreamUrl } from "@/utils/jellyfin/media/getStreamUrl";
import { generateDeviceProfile } from "@/utils/profiles/native";

const TICKS_PER_SECOND = 10_000_000;

/** Where a preview starts in a title this long, in ticks. */
export const previewStartTicks = (runTimeTicks?: number | null): number => {
  if (!runTimeTicks || runTimeTicks <= 0) return 0;
  return Math.min(
    Math.floor(runTimeTicks * PREVIEW_START_RATIO),
    PREVIEW_MAX_START_SEC * TICKS_PER_SECOND,
  );
};

/**
 * A profile that plays nothing as is: the server always sends a small
 * transcode, so a 4K remux previews as smoothly as anything else.
 */
export const previewDeviceProfile = (): DeviceProfile => ({
  ...generateDeviceProfile(),
  Name: "JuanFlix preview",
  MaxStreamingBitrate: PREVIEW_MAX_BITRATE,
  DirectPlayProfiles: [],
});

/** The video a title previews: a series or season shows its first episode. */
export const resolvePreviewItem = async (
  api: Api,
  userId: string,
  item: BaseItemDto,
): Promise<BaseItemDto | null> => {
  if (item.Type === "Movie" || item.Type === "Episode" || item.Type === "Video")
    return item;
  if (item.Type !== "Series" && item.Type !== "Season") return null;
  const seriesId = item.Type === "Series" ? item.Id : item.SeriesId;
  if (!seriesId) return null;
  const response = await getShowApi(api).getEpisodes({
    seriesId,
    userId,
    seasonId: item.Type === "Season" ? (item.Id ?? undefined) : undefined,
    isMissing: false,
    limit: 1,
  });
  return response.data.Items?.[0] ?? null;
};

// No stop call when a preview ends: reporting a stop without a position
// would mark the title watched. The server ends an HLS transcode no one asks
// segments of on its own.
export interface PreviewSource {
  url: string;
}

/** The stream of a title's preview, or null when it has nothing to show. */
export const fetchPreviewSource = async (
  api: Api,
  userId: string,
  item: BaseItemDto,
): Promise<PreviewSource | null> => {
  const target = await resolvePreviewItem(api, userId, item);
  if (!target?.Id) return null;
  const result = await getStreamUrl({
    api,
    item: target,
    userId,
    startTimeTicks: previewStartTicks(target.RunTimeTicks),
    maxStreamingBitrate: PREVIEW_MAX_BITRATE,
    deviceProfile: previewDeviceProfile(),
    subtitleStreamIndex: -1,
    deviceId: api.deviceInfo.id,
  });
  if (!result?.url) return null;
  return { url: result.url };
};
