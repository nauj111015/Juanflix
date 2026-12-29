import { Dimensions } from "react-native";
import { TABLET_MIN_SHORT_SIDE_DP } from "@/constants/JuanFlix";

/**
 * Whether this device is a tablet, by its screen's shorter side: the same
 * line Android draws for its tablet layouts. Read from the screen, which does
 * not change with rotation or split screen.
 */
export const isTabletScreen = (): boolean => {
  const { width, height } = Dimensions.get("screen");
  return Math.min(width, height) >= TABLET_MIN_SHORT_SIDE_DP;
};
