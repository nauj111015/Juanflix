// Spec for TVUpdateCheck and app/(auth)/tv-update-modal.tsx, the TV face of
// the JuanFlix updater. The page's spec lives here because Expo Router turns
// every file under app/ into a route.
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Provider } from "jotai";
import { Pressable } from "react-native";
import TVUpdateModalPage from "@/app/(auth)/tv-update-modal";
import { TV_UPDATE_CHECK_DELAY_MS } from "@/constants/JuanFlix";
import { tvUpdateModalAtom } from "@/utils/atoms/tvUpdateModal";
import { store } from "@/utils/store";
import { TVUpdateCheck } from "./TVUpdateCheck";

const mockRouter = { back: jest.fn(), push: jest.fn() };
jest.mock("@/hooks/useAppRouter", () => ({
  __esModule: true,
  default: () => mockRouter,
}));

const mockDownload = jest.fn();
let mockCanInstall = true;
const mockOpenPermission = jest.fn();
jest.mock("@/modules/apk-updater", () => ({
  downloadAndInstall: (...args: unknown[]) => mockDownload(...args),
  isApkUpdaterAvailable: () => true,
  canInstallUpdates: () => mockCanInstall,
  openInstallPermission: () => mockOpenPermission(),
}));

const mockFetchNewer = jest.fn();
jest.mock("@/utils/juanflix/releases", () => ({
  fetchNewerRelease: () => mockFetchNewer(),
}));

// The real button pulls the TV focus animation; the modal only needs a press.
const MockButton = (props: {
  onPress: () => void;
  children: React.ReactNode;
}) => <Pressable onPress={props.onPress}>{props.children}</Pressable>;
jest.mock("@/components/tv/TVButton", () => ({
  TVButton: (props: { onPress: () => void; children: React.ReactNode }) =>
    MockButton(props),
}));

jest.mock("@/utils/log", () => ({ writeErrorLog: jest.fn() }));

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const release = { number: 13, apkUrl: "https://x/tv.apk" };

beforeEach(() => {
  jest.clearAllMocks();
  store.set(tvUpdateModalAtom, null);
});

describe("TVUpdateCheck", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("opens the update modal after Home has taken the focus", async () => {
    mockFetchNewer.mockResolvedValue(release);
    await render(<TVUpdateCheck />);
    expect(mockFetchNewer).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(TV_UPDATE_CHECK_DELAY_MS);
    });
    expect(store.get(tvUpdateModalAtom)).toEqual(release);
    expect(mockRouter.push).toHaveBeenCalledWith("/(auth)/tv-update-modal");
  });

  it("stays quiet when this build is the newest", async () => {
    mockFetchNewer.mockResolvedValue(null);
    await render(<TVUpdateCheck />);
    await act(async () => {
      jest.advanceTimersByTime(TV_UPDATE_CHECK_DELAY_MS);
    });
    expect(mockRouter.push).not.toHaveBeenCalled();
  });
});

describe("tv-update-modal", () => {
  it("renders nothing without a release", async () => {
    await render(
      <Provider store={store}>
        <TVUpdateModalPage />
      </Provider>,
    );
    expect(screen.queryByText("juanflix.update_title")).toBeNull();
  });

  it("downloads the TV APK and closes once the installer has it", async () => {
    store.set(tvUpdateModalAtom, release);
    mockDownload.mockResolvedValue(undefined);
    await render(
      <Provider store={store}>
        <TVUpdateModalPage />
      </Provider>,
    );
    await act(async () => {
      fireEvent.press(screen.getByText("juanflix.update_now"));
    });
    expect(mockDownload).toHaveBeenCalledWith(
      "https://x/tv.apk",
      expect.any(Function),
    );
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
  });

  it("says so when the download fails and stays open", async () => {
    store.set(tvUpdateModalAtom, release);
    mockDownload.mockRejectedValue(new Error("no network"));
    await render(
      <Provider store={store}>
        <TVUpdateModalPage />
      </Provider>,
    );
    await act(async () => {
      fireEvent.press(screen.getByText("juanflix.update_now"));
    });
    expect(screen.getByText("juanflix.update_failed")).toBeTruthy();
    expect(mockRouter.back).not.toHaveBeenCalled();
  });

  it("asks for the install permission before downloading", async () => {
    mockCanInstall = false;
    store.set(tvUpdateModalAtom, release);
    await render(
      <Provider store={store}>
        <TVUpdateModalPage />
      </Provider>,
    );
    await act(async () => {
      fireEvent.press(screen.getByText("juanflix.update_now"));
    });
    expect(mockDownload).not.toHaveBeenCalled();
    expect(screen.getByText("juanflix.update_permission")).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByText("juanflix.update_open_settings"));
    });
    expect(mockOpenPermission).toHaveBeenCalledTimes(1);
    mockCanInstall = true;
  });

  it("closes on Ahora no and forgets the release", async () => {
    store.set(tvUpdateModalAtom, release);
    await render(
      <Provider store={store}>
        <TVUpdateModalPage />
      </Provider>,
    );
    await act(async () => {
      fireEvent.press(screen.getByText("juanflix.update_later"));
    });
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
    expect(store.get(tvUpdateModalAtom)).toBeNull();
  });
});
