import type { MediaStream } from "@jellyfin/sdk/lib/generated-client";
import { subtitleForAudio } from "./autoSubtitles";

// The tracks of a Netflix release: Spanish dub, English, Japanese original,
// and forced plus full subtitles.
const streams: MediaStream[] = [
  { Type: "Audio", Index: 1, Language: "spa", IsDefault: true },
  { Type: "Audio", Index: 2, Language: "eng" },
  { Type: "Audio", Index: 3, Language: "jpn" },
  {
    Type: "Subtitle",
    Index: 4,
    Language: "spa",
    IsForced: true,
    IsDefault: true,
  },
  { Type: "Subtitle", Index: 5, Language: "eng", IsForced: true },
  { Type: "Subtitle", Index: 6, Language: "spa" },
  { Type: "Subtitle", Index: 7, Language: "eng" },
] as MediaStream[];

describe("subtitleForAudio", () => {
  it("shows the full Spanish subtitles with the original audio", () => {
    expect(subtitleForAudio(streams, 3)).toBe(6);
  });

  it("shows only the forced Spanish track with the Spanish dub", () => {
    expect(subtitleForAudio(streams, 1)).toBe(4);
  });

  it("turns subtitles off for the dub when there is no forced track", () => {
    const noForced = streams.filter((s) => !s.IsForced);
    expect(subtitleForAudio(noForced, 1)).toBe(-1);
  });

  it("prefers the plain track to the hearing-impaired one", () => {
    const withSdh = [
      ...streams.filter((s) => s.Index !== 6),
      { Type: "Subtitle", Index: 8, Language: "spa", IsHearingImpaired: true },
      { Type: "Subtitle", Index: 9, Language: "spa" },
    ] as MediaStream[];
    expect(subtitleForAudio(withSdh, 3)).toBe(9);
  });

  it("leaves the choice alone when there is no Spanish to offer", () => {
    const englishOnly = streams.filter(
      (s) => s.Type === "Audio" || s.Language === "eng",
    );
    expect(subtitleForAudio(englishOnly, 3)).toBeNull();
  });
});
