import { Platform } from "react-native";
import { generateDeviceProfile } from "@/utils/profiles/native";
import { tvVideoHeightCap, withVideoHeightCap } from "./displayCap";

const setPlatform = (os: string, isTV: boolean) => {
  Object.defineProperty(Platform, "OS", { value: os, configurable: true });
  Object.defineProperty(Platform, "isTV", { value: isTV, configurable: true });
};

describe("tvVideoHeightCap", () => {
  afterEach(() => setPlatform("ios", false));

  test("caps an Android TV wired to a 1080p screen", () => {
    setPlatform("android", true);
    expect(tvVideoHeightCap(() => ({ maxDisplayHeight: () => 1080 }))).toBe(
      1080,
    );
  });

  test("leaves a 4K screen alone", () => {
    setPlatform("android", true);
    expect(
      tvVideoHeightCap(() => ({ maxDisplayHeight: () => 2160 })),
    ).toBeUndefined();
  });

  test("leaves phones and unknown screens alone", () => {
    setPlatform("android", false);
    expect(
      tvVideoHeightCap(() => ({ maxDisplayHeight: () => 1080 })),
    ).toBeUndefined();
    setPlatform("android", true);
    expect(
      tvVideoHeightCap(() => ({ maxDisplayHeight: () => -1 })),
    ).toBeUndefined();
    expect(tvVideoHeightCap(() => null)).toBeUndefined();
  });
});

describe("withVideoHeightCap", () => {
  test("adds a required height ceiling for every video codec", () => {
    const profile = withVideoHeightCap({ CodecProfiles: [] }, 1080);
    expect(profile.CodecProfiles).toEqual([
      {
        Type: "Video",
        Conditions: [
          {
            Condition: "LessThanEqual",
            Property: "Height",
            Value: "1080",
            IsRequired: true,
          },
        ],
      },
    ]);
  });

  test("changes nothing without a cap", () => {
    const profile = { CodecProfiles: [] };
    expect(withVideoHeightCap(profile, undefined)).toBe(profile);
  });

  test("reaches the generated device profile", () => {
    const profile = generateDeviceProfile({
      platform: "android",
      maxVideoHeight: 1440,
    });
    expect(JSON.stringify(profile.CodecProfiles)).toContain('"Value":"1440"');
  });
});
