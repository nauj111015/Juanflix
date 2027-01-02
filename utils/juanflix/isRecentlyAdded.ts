import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { NEW_BADGE_DAYS } from "@/constants/JuanFlix";

const DAY_MS = 24 * 60 * 60 * 1000;

/** JuanFlix: Netflix's "Recently added" tag, for titles new to the server. */
export const isRecentlyAdded = (
  item: Pick<BaseItemDto, "DateCreated" | "Type">,
  now: number = Date.now(),
): boolean => {
  if (item.Type !== "Movie" && item.Type !== "Series") return false;
  if (!item.DateCreated) return false;
  const added = Date.parse(item.DateCreated);
  if (Number.isNaN(added)) return false;
  return now - added <= NEW_BADGE_DAYS * DAY_MS;
};
