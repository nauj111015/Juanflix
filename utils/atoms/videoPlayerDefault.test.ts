// JuanFlix: on an Android phone the native chrome is the default player.
jest.mock("react-native", () => {
  const actual = jest.requireActual("react-native");
  actual.Platform.OS = "android";
  actual.Platform.isTV = false;
  return actual;
});

import { getActiveVideoPlayer, VideoPlayer } from "./settings";

describe("the player on an Android phone", () => {
  it("is the native chrome when nothing was picked", () => {
    expect(getActiveVideoPlayer({})).toBe(VideoPlayer.Native);
  });

  it("stays MPV when MPV was picked", () => {
    expect(getActiveVideoPlayer({ videoPlayer: VideoPlayer.MPV })).toBe(
      VideoPlayer.MPV,
    );
  });
});
