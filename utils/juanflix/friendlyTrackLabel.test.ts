import type { MediaStream } from "@jellyfin/sdk/lib/generated-client";
import { friendlyTrackLabel } from "./friendlyTrackLabel";

const sub = (s: Partial<MediaStream>) =>
  ({ Type: "Subtitle", ...s }) as MediaStream;
const audio = (s: Partial<MediaStream>) =>
  ({ Type: "Audio", ...s }) as MediaStream;

describe("friendlyTrackLabel", () => {
  it.each([
    [
      sub({
        Language: "spa",
        Title: "Mexico (Forced)",
        DisplayTitle:
          "Mexico (Forced) - Spanish - Predeterminado - Forzado - SUBRIP",
        IsForced: true,
      }),
      "Español (México) · Forzado",
    ],
    [
      sub({ Language: "por", DisplayTitle: "Brazil - Portuguese - SUBRIP" }),
      "Portugués (Brasil)",
    ],
    [
      sub({
        Language: "eng",
        DisplayTitle: "United States - English - SUBRIP",
      }),
      "Inglés (EE. UU.)",
    ],
    [sub({ Language: "eng", Title: "SDH" }), "Inglés · CC"],
    [
      audio({ Language: "spa", Title: "Latin America", Channels: 6 }),
      "Español (Latino) · 5.1",
    ],
    [audio({ Language: "jpn", Channels: 2 }), "Japonés"],
  ])("%#", (stream, expected) => {
    expect(friendlyTrackLabel(stream)).toBe(expected);
  });

  it("keeps the server's name for a language it does not know", () => {
    expect(friendlyTrackLabel(sub({ Language: "tha" }))).toBeNull();
    expect(friendlyTrackLabel(sub({}))).toBeNull();
  });
});
