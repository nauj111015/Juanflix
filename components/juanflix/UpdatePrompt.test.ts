jest.mock("@/modules/apk-updater", () => ({
  downloadAndInstall: jest.fn(),
  isApkUpdaterAvailable: () => false,
}));

import { findNewerRelease } from "./UpdatePrompt";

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
