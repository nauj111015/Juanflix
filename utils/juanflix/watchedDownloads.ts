import type { DownloadedItem } from "@/providers/Downloads/types";

/**
 * Which downloads to delete, and the ids still unwatched to remember.
 *
 * Only a download seen unwatched before is ever deleted: one downloaded to
 * watch again (already marked watched on the server) stays.
 */
export const watchedDownloadsToDelete = (
  items: DownloadedItem[],
  seenUnwatched: ReadonlySet<string>,
  now: number,
  graceMs: number,
): { remove: string[]; unwatched: string[] } => {
  const remove: string[] = [];
  const unwatched: string[] = [];
  for (const { item } of items) {
    const id = item.Id;
    if (!id) continue;
    if (!item.UserData?.Played) {
      unwatched.push(id);
      continue;
    }
    if (!seenUnwatched.has(id)) continue;
    const last = item.UserData.LastPlayedDate
      ? Date.parse(item.UserData.LastPlayedDate)
      : Number.NaN;
    if (Number.isFinite(last) && now - last < graceMs) {
      // Still within the credits: keep it remembered for the next sweep.
      unwatched.push(id);
      continue;
    }
    remove.push(id);
  }
  return { remove, unwatched };
};
