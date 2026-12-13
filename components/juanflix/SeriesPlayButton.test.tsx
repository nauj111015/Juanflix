import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SeriesPlayButton } from "./SeriesPlayButton";

const mockPlayMedia = jest.fn(async () => true);
jest.mock("@/hooks/usePlayMedia", () => ({
  usePlayMedia: () => mockPlayMedia,
}));
jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, o?: { season: number; episode: number }) =>
      o ? `${key} ${o.season}:${o.episode}` : key,
  }),
}));

const episode = (
  id: string,
  s: number,
  e: number,
  userData: Partial<NonNullable<BaseItemDto["UserData"]>> = {},
): BaseItemDto => ({
  Id: id,
  ParentIndexNumber: s,
  IndexNumber: e,
  UserData: userData as BaseItemDto["UserData"],
});

describe("SeriesPlayButton", () => {
  beforeEach(() => mockPlayMedia.mockClear());

  it("resumes the episode in progress, with the series queued", async () => {
    const episodes = [
      episode("a", 1, 1, { Played: true }),
      episode("b", 1, 2, { PlaybackPositionTicks: 500 }),
      episode("c", 1, 3),
    ];
    await render(<SeriesPlayButton episodes={episodes} isOffline={false} />);

    await fireEvent.press(screen.getByText("juanflix.resume_episode 1:2"));

    expect(mockPlayMedia).toHaveBeenCalledWith(
      { itemId: "b", offline: false, playbackPositionTicks: 500 },
      expect.objectContaining({ queueItemIds: ["a", "b", "c"] }),
    );
  });

  it("offers the first unwatched episode from its start", async () => {
    await render(
      <SeriesPlayButton
        episodes={[episode("a", 2, 1, { Played: true }), episode("b", 2, 2)]}
        isOffline={false}
      />,
    );
    expect(screen.getByText("juanflix.play_episode 2:2")).toBeTruthy();
  });
});
