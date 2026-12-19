import { mediaSourceLabel, videoLabel } from "./videoLabel";

describe("videoLabel", () => {
  it("names the picture, never the title the file carries", () => {
    expect(
      videoLabel({
        Title: "https://some-site.example/",
        DisplayTitle: "https://some-site.example/ - 1080p - H264 - SDR",
        Width: 1920,
        Height: 800,
        Codec: "h264",
        VideoRangeType: "SDR",
      }),
    ).toBe("JuanFlix · 1080p · H264");
  });

  it("says 4K and the HDR kind", () => {
    expect(
      videoLabel({
        Width: 3840,
        Height: 2160,
        Codec: "hevc",
        VideoRangeType: "DOVIWithHDR10",
      }),
    ).toBe("JuanFlix · 4K · HEVC · DOVIWithHDR10");
  });

  it("is just JuanFlix without a video stream", () => {
    expect(videoLabel(undefined)).toBe("JuanFlix");
  });
});

describe("mediaSourceLabel", () => {
  const source = {
    Name: "Avengers Endgame Encore (2026)",
    MediaStreams: [
      { Type: "Video" as const, Width: 1920, Height: 1080, Codec: "h264" },
    ],
  };

  it("names the only source by its picture", () => {
    expect(mediaSourceLabel(source, 1)).toBe("JuanFlix · 1080p · H264");
  });

  it("names a version by its own name", () => {
    expect(mediaSourceLabel(source, 2)).toBe("Avengers Endgame Encore (2026)");
  });
});
