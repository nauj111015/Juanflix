import type { DeviceProfile } from "@jellyfin/sdk/lib/generated-client/models";
import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";
import { TV_DEFAULT_MAX_HEIGHT, UHD_MIN_HEIGHT } from "@/constants/JuanFlix";
import { readStoredSettings } from "@/utils/storedSettings";

type DisplayProbe = { maxDisplayHeight?: () => number };

/**
 * The tallest picture worth sending to this TV, or undefined for no cap.
 *
 * Cheap boxes fall behind decoding 4K (Juan saw the voices drift off the
 * lips), and many list a 2160p mode whatever screen is wired to them, so the
 * screen alone cannot be trusted: 4K is scaled to 1080p on the server unless
 * "Allow 4K" is on. Even then a screen that cannot show 4K caps at its own
 * height. Files at or below the cap still direct play.
 */
export const tvVideoHeightCap = (
  probe: () => DisplayProbe | null = () =>
    requireOptionalNativeModule<DisplayProbe>("MpvPlayer"),
  allow4k: () => boolean = () => readStoredSettings().tvAllow4k === true,
): number | undefined => {
  if (!(Platform.isTV && Platform.OS === "android")) return undefined;
  let height = -1;
  try {
    height = probe()?.maxDisplayHeight?.() ?? -1;
  } catch {
    height = -1;
  }
  const screenCap = height > 0 && height < UHD_MIN_HEIGHT ? height : undefined;
  if (allow4k()) return screenCap;
  return Math.min(screenCap ?? TV_DEFAULT_MAX_HEIGHT, TV_DEFAULT_MAX_HEIGHT);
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
