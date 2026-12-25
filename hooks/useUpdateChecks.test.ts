import { act, renderHook } from "@testing-library/react-native";
import { AppState } from "react-native";
import { UPDATE_RECHECK_INTERVAL_MS } from "@/constants/JuanFlix";
import { useUpdateChecks } from "./useUpdateChecks";

const mockFetchNewer = jest.fn();
jest.mock("@/utils/juanflix/releases", () => ({
  fetchNewerRelease: () => mockFetchNewer(),
}));

const release = { number: 15, apkUrl: "https://x/tv.apk" };

describe("useUpdateChecks", () => {
  let onChange: ((state: string) => void) | undefined;
  const remove = jest.fn();
  beforeEach(() => {
    jest.useFakeTimers();
    mockFetchNewer.mockReset().mockResolvedValue(release);
    jest
      .spyOn(AppState, "addEventListener")
      .mockImplementation((_type, listener) => {
        onChange = listener as (state: string) => void;
        return { remove } as never;
      });
  });
  afterEach(() => jest.useRealTimers());

  it("checks after the delay, on each return to the front and on the timer", async () => {
    const onRelease = jest.fn();
    const { unmount } = await renderHook(() =>
      useUpdateChecks(onRelease, 5000),
    );
    expect(mockFetchNewer).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(onRelease).toHaveBeenCalledWith(release);

    await act(async () => onChange?.("background"));
    expect(mockFetchNewer).toHaveBeenCalledTimes(1);
    await act(async () => onChange?.("active"));
    expect(mockFetchNewer).toHaveBeenCalledTimes(2);

    await act(async () => {
      jest.advanceTimersByTime(UPDATE_RECHECK_INTERVAL_MS);
    });
    expect(mockFetchNewer).toHaveBeenCalledTimes(3);

    await unmount();
    expect(remove).toHaveBeenCalled();
  });
});
