import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import {
  INTRO_FADE_IN_MS,
  INTRO_HOLD_MS,
  INTRO_PLAY_SLIDE_MS,
  INTRO_ZOOM_MS,
} from "@/constants/JuanFlix";

// Required at module scope so the bundler keeps the assets (see the EAS
// learned fact about assets dropped from the archive).
const J_IMAGE = require("@/assets/images/intro-j.png");
const PLAY_IMAGE = require("@/assets/images/intro-play.png");

/**
 * The JuanFlix opening: the red J fades in, the play arrow slides out of it,
 * then the logo rushes towards the viewer with a red flash and the app shows
 * underneath. Drawn over everything and never touchable, so it cannot steal
 * a tap or the TV focus while it plays.
 */
export const JuanFlixIntro: React.FC = () => {
  const [done, setDone] = useState(false);
  const { width, height } = useWindowDimensions();
  // The pieces are 510x600; sized like the splash logo.
  const logoHeight = Math.min(width, height) * 0.42;
  const logoWidth = (logoHeight * 510) / 600;

  const logoOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.85);
  const playShift = useSharedValue(-logoWidth * 0.35);
  const playOpacity = useSharedValue(0);
  const flash = useSharedValue(0);
  const curtain = useSharedValue(1);

  useEffect(() => {
    const zoomAt = INTRO_FADE_IN_MS + INTRO_PLAY_SLIDE_MS + INTRO_HOLD_MS;
    const ease = Easing.out(Easing.cubic);

    logoOpacity.value = withSequence(
      withTiming(1, { duration: INTRO_FADE_IN_MS, easing: ease }),
      withDelay(
        INTRO_PLAY_SLIDE_MS + INTRO_HOLD_MS,
        withTiming(0, { duration: INTRO_ZOOM_MS }),
      ),
    );
    logoScale.value = withSequence(
      withTiming(1, { duration: INTRO_FADE_IN_MS, easing: ease }),
      withDelay(
        INTRO_PLAY_SLIDE_MS + INTRO_HOLD_MS,
        withTiming(7, {
          duration: INTRO_ZOOM_MS,
          easing: Easing.in(Easing.cubic),
        }),
      ),
    );
    playOpacity.value = withDelay(
      INTRO_FADE_IN_MS,
      withTiming(1, { duration: INTRO_PLAY_SLIDE_MS / 2 }),
    );
    playShift.value = withDelay(
      INTRO_FADE_IN_MS,
      withTiming(0, { duration: INTRO_PLAY_SLIDE_MS, easing: ease }),
    );
    flash.value = withDelay(
      zoomAt,
      withSequence(
        withTiming(0.55, { duration: INTRO_ZOOM_MS / 2 }),
        withTiming(0, { duration: INTRO_ZOOM_MS / 2 }),
      ),
    );
    curtain.value = withDelay(
      zoomAt + INTRO_ZOOM_MS / 2,
      withTiming(0, { duration: INTRO_ZOOM_MS }, (finished) => {
        if (finished) runOnJS(setDone)(true);
      }),
    );
  }, []);

  const curtainStyle = useAnimatedStyle(() => ({ opacity: curtain.value }));
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));
  const playStyle = useAnimatedStyle(() => ({
    opacity: playOpacity.value,
    transform: [{ translateX: playShift.value }],
  }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));

  if (done) return null;

  const size = { width: logoWidth, height: logoHeight };
  return (
    <Animated.View
      pointerEvents='none'
      style={[StyleSheet.absoluteFill, styles.curtain, curtainStyle]}
    >
      <Animated.View style={[size, logoStyle]}>
        <Animated.View style={[StyleSheet.absoluteFill, playStyle]}>
          <Image source={PLAY_IMAGE} style={size} contentFit='contain' />
        </Animated.View>
        <View style={StyleSheet.absoluteFill}>
          <Image source={J_IMAGE} style={size} contentFit='contain' />
        </View>
      </Animated.View>
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.flash, flashStyle]}
      />
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  curtain: {
    backgroundColor: "#0B0B0B",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9999,
    elevation: 9999,
  },
  flash: {
    backgroundColor: "#E50914",
  },
});
