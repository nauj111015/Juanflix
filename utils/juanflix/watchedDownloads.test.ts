import type { DownloadedItem } from "@/providers/Downloads/types";
import { watchedDownloadsToDelete } from "./watchedDownloads";

const dl = (Id: string, Played: boolean, LastPlayedDate?: string) =>
  ({
    item: { Id, UserData: { Key: "", Played, LastPlayedDate } },
  }) as DownloadedItem;

const now = Date.parse("2026-12-25T22:00:00Z");
const grace = 10 * 60 * 1000;

describe("watchedDownloadsToDelete", () => {
  it("deletes a download watched after it was seen unwatched", () => {
    const result = watchedDownloadsToDelete(
      [dl("a", true, "2026-12-25T21:00:00Z"), dl("b", false)],
      new Set(["a"]),
      now,
      grace,
    );
    expect(result).toEqual({ remove: ["a"], unwatched: ["b"] });
  });

  it("keeps a download that was already watched when it arrived", () => {
    expect(
      watchedDownloadsToDelete([dl("a", true)], new Set(), now, grace).remove,
    ).toEqual([]);
  });

  it("waits out the credits", () => {
    const result = watchedDownloadsToDelete(
      [dl("a", true, "2026-12-25T21:55:00Z")],
      new Set(["a"]),
      now,
      grace,
    );
    expect(result).toEqual({ remove: [], unwatched: ["a"] });
  });
});
