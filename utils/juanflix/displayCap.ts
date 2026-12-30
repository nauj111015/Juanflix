import type { DeviceProfile } from "@jellyfin/sdk/lib/generated-client/models";
import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";
import { UHD_MIN_HEIGHT } from "@/constants/JuanFlix";

type DisplayProbe = { maxDisplayHeight?: () => number };

/**
 * The tallest picture worth sending to this TV, or undefined for no cap.
 *
 * A 4K file played on a box wired to a 1080p or 1440p screen is decoded at
 * 4K only to be scaled down, and cheap boxes fall behind doing it (Juan saw
 * the voices drift off the lips). Capping at the screen's own height makes
 * the server scale those files down instead, and leaves smaller ones alone.
 */
export const tvVideoHeightCap = (
  probe: () => DisplayProbe | null = () =>
    requireOptionalNativeModule<DisplayProbe>("MpvPlayer"),
): number | undefined => {
  if (!(Platform.isTV && Platform.OS === "android")) return undefined;
  let height = -1;
  try {
    height = probe()?.maxDisplayHeight?.() ?? -1;
  } catch {
    return undefined;
  }
  if (height <= 0 || height >= UHD_MIN_HEIGHT) return undefined;
  return height;
};

/** Adds a video height ceiling to a device profile, when there is one. */
export const withVideoHeightCap = <T extends DeviceProfile>(
  profile: T,
  maxHeight: number | undefined,
): T => {
  if (!maxHeight) return profile;
  return {
    ...profile,
    CodecProfiles: [
      ...(profile.CodecProfiles ?? []),
      {
        Type: "Video",
        Conditions: [
          {
            Condition: "LessThanEqual",
            Property: "Height",
            Value: String(maxHeight),
            IsRequired: true,
          },
        ],
      },
    ],
  } as T;
};
