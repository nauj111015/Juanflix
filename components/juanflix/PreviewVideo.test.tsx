import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react-native";
import { createStore, Provider } from "jotai";
import { apiAtom, userAtom } from "@/utils/atoms/api";
import { PreviewVideo } from "./PreviewVideo";

const mockFetch = jest.fn();
jest.mock("@/utils/juanflix/preview", () => ({
  fetchPreviewSource: (...args: unknown[]) => mockFetch(...args),
}));
jest.mock("expo-video", () => {
  const { View } = require("react-native");
  return {
    useVideoPlayer: () => ({
      addListener: () => ({ remove: () => {} }),
      pause: () => {},
    }),
    VideoView: () => <View testID='preview-video' />,
  };
});

const wrap = (ui: React.ReactElement) => {
  const store = createStore();
  store.set(apiAtom, { basePath: "https://x" } as never);
  store.set(userAtom, { Id: "u1" } as never);
  const client = new QueryClient();
  return (
    <Provider store={store}>
      <QueryClientProvider client={client}>{ui}</QueryClientProvider>
    </Provider>
  );
};

beforeEach(() => {
  jest.useFakeTimers();
  mockFetch.mockReset().mockResolvedValue({ url: "https://x/master.m3u8" });
});
afterEach(() => jest.useRealTimers());

it("starts only once the focus rests on a title", async () => {
  await render(wrap(<PreviewVideo item={{ Id: "a", Type: "Movie" }} />));
  await act(async () => {
    jest.advanceTimersByTime(1500);
  });
  expect(mockFetch).not.toHaveBeenCalled();
  await act(async () => {
    jest.advanceTimersByTime(600);
  });
  expect(mockFetch).toHaveBeenCalledTimes(1);
  expect(await screen.findByTestId("preview-video")).toBeTruthy();
});

it("asks for nothing on a quick pass", async () => {
  const view = await render(
    wrap(<PreviewVideo item={{ Id: "a", Type: "Movie" }} />),
  );
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  await view.rerender(wrap(<PreviewVideo item={{ Id: "b", Type: "Movie" }} />));
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  expect(mockFetch).not.toHaveBeenCalled();
});
