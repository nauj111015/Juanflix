jest.mock("@/modules/apk-updater", () => ({
  downloadAndInstall: jest.fn(),
  isApkUpdaterAvailable: () => false,
}));

import { findNewerRelease } from "@/utils/juanflix/releases";

const release = {
  tag_name: "juanflix-12",
  assets: [
    { name: "juanflix-celular.apk", browser_download_url: "https://x/c.apk" },
    { name: "juanflix-tv.apk", browser_download_url: "https://x/tv.apk" },
  ],
};

describe("findNewerRelease", () => {
  it("offers a newer release with the APK for this device", () => {
    expect(findNewerRelease(release, 11, "juanflix-celular.apk")).toEqual({
      number: 12,
      apkUrl: "https://x/c.apk",
    });
    expect(findNewerRelease(release, 11, "juanflix-tv.apk")?.apkUrl).toBe(
      "https://x/tv.apk",
    );
  });

  it("stays quiet on the same or an older release", () => {
    expect(findNewerRelease(release, 12, "juanflix-celular.apk")).toBeNull();
    expect(findNewerRelease(release, 13, "juanflix-celular.apk")).toBeNull();
  });

  it("ignores a release that is not a JuanFlix build or has no APK", () => {
    expect(
      findNewerRelease(
        { ...release, tag_name: "v1.0" },
        1,
        "juanflix-celular.apk",
      ),
    ).toBeNull();
    expect(
      findNewerRelease(
        { tag_name: "juanflix-20", assets: [] },
        1,
        "juanflix-celular.apk",
      ),
    ).toBeNull();
  });
});

describe("fetchNewerRelease", () => {
  const load = (runNumber: string) => {
    jest.resetModules();
    jest.doMock("react-native", () => ({
      Platform: { OS: "android", isTV: true },
    }));
    jest.doMock("@/modules/apk-updater", () => ({
      isApkUpdaterAvailable: () => true,
    }));
    jest.doMock("@/utils/version", () => ({
      getVersionInfo: () => ({ runNumber }),
    }));
    return require("./releases") as typeof import("./releases");
  };
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockReset().mockResolvedValue({
      ok: true,
      json: async () => release,
    });
    global.fetch = fetchMock as unknown as typeof fetch;
    jest.useFakeTimers();
  });
  afterEach(() => jest.useRealTimers());

  it("asks GitHub at most once per interval, then again", async () => {
    const { fetchNewerRelease } = load("11");
    const { UPDATE_RECHECK_INTERVAL_MS } = require("@/constants/JuanFlix");
    expect(await fetchNewerRelease()).toEqual({
      number: 12,
      apkUrl: "https://x/tv.apk",
    });
    expect(await fetchNewerRelease()).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(UPDATE_RECHECK_INTERVAL_MS);
    expect(await fetchNewerRelease()).not.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("never asks from a local build", async () => {
    const { fetchNewerRelease } = load("0");
    expect(await fetchNewerRelease()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
