import { Platform } from "react-native";
import { generateDeviceProfile } from "@/utils/profiles/native";
import { tvVideoHeightCap, withVideoHeightCap } from "./displayCap";

const setPlatform = (os: string, isTV: boolean) => {
  Object.defineProperty(Platform, "OS", { value: os, configurable: true });
  Object.defineProperty(Platform, "isTV", { value: isTV, configurable: true });
};

describe("tvVideoHeightCap", () => {
  afterEach(() => setPlatform("ios", false));

  const screen = (height: number) => () => ({
    maxDisplayHeight: () => height,
  });

  test("caps a TV at 1080p by default, even when the box lists 4K", () => {
    setPlatform("android", true);
    expect(tvVideoHeightCap(screen(2160), () => false)).toBe(1080);
    expect(
      tvVideoHeightCap(
        () => null,
        () => false,
      ),
    ).toBe(1080);
  });

  test("a 720p screen caps lower", () => {
    setPlatform("android", true);
    expect(tvVideoHeightCap(screen(720), () => false)).toBe(720);
  });

  test("with 4K allowed, only a screen below 4K caps", () => {
    setPlatform("android", true);
    expect(tvVideoHeightCap(screen(2160), () => true)).toBeUndefined();
    expect(tvVideoHeightCap(screen(1440), () => true)).toBe(1440);
  });

  test("leaves phones alone", () => {
    setPlatform("android", false);
    expect(tvVideoHeightCap(screen(1080), () => false)).toBeUndefined();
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
