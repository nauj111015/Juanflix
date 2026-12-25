import { cleanStreamTitles, withoutSites } from "./cleanStreamTitles";

describe("withoutSites", () => {
  it.each([
    [
      "www.hackstore.ac - Spanish - Dolby Digital+ - 5.1 - Default",
      "Spanish - Dolby Digital+ - 5.1 - Default",
    ],
    [
      "Forzados www.hackstore.ac - Spanish - Default - SUBRIP",
      "Forzados - Spanish - Default - SUBRIP",
    ],
    ["https://compucalitv.lol/ - 1080p - H264 - SDR", "1080p - H264 - SDR"],
    ["www.hackstore.ac", ""],
    [
      "Latin America - Spanish - HE-AAC - Stereo",
      "Latin America - Spanish - HE-AAC - Stereo",
    ],
    ["Dolby Digital Plus + Dolby Atmos", "Dolby Digital Plus + Dolby Atmos"],
  ])("%s", (input, expected) => {
    expect(withoutSites(input)).toBe(expected);
  });
});

describe("cleanStreamTitles", () => {
  it("cleans every stream of an item, nested anywhere", () => {
    const item = {
      Name: "www.movie.com stays, it is not a stream",
      MediaSources: [
        {
          MediaStreams: [
            {
              Type: "Audio",
              Title: "www.hackstore.ac",
              DisplayTitle: "www.hackstore.ac - Spanish - AC3",
            },
            { Type: "Subtitle", DisplayTitle: "Spanish - SUBRIP" },
          ],
        },
      ],
    };
    cleanStreamTitles(item);
    const [audio, subtitle] = item.MediaSources[0].MediaStreams;
    expect(audio.Title).toBeUndefined();
    expect(audio.DisplayTitle).toBe("Spanish - AC3");
    expect(subtitle.DisplayTitle).toBe("Spanish - SUBRIP");
    expect(item.Name).toBe("www.movie.com stays, it is not a stream");
  });
});
