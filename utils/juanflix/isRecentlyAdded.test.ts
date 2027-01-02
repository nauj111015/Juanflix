import { isRecentlyAdded } from "./isRecentlyAdded";

const now = Date.parse("2027-01-02T12:00:00Z");

describe("isRecentlyAdded", () => {
  it("tags a movie added a week ago", () => {
    expect(
      isRecentlyAdded(
        { Type: "Movie", DateCreated: "2026-12-26T12:00:00Z" },
        now,
      ),
    ).toBe(true);
  });

  it("leaves an older one and an episode alone", () => {
    expect(
      isRecentlyAdded(
        { Type: "Series", DateCreated: "2026-11-01T12:00:00Z" },
        now,
      ),
    ).toBe(false);
    expect(
      isRecentlyAdded(
        { Type: "Episode", DateCreated: "2027-01-01T12:00:00Z" },
        now,
      ),
    ).toBe(false);
  });

  it("leaves a title with no date alone", () => {
    expect(isRecentlyAdded({ Type: "Movie" }, now)).toBe(false);
  });
});
