import { createAudioPlayer } from "expo-audio";
import { useEffect } from "react";
import { STARTUP_SOUND_RELEASE_MS } from "@/constants/JuanFlix";
import { useSettings } from "@/utils/atoms/settings";
import { writeErrorLog } from "@/utils/log";

// Once per app process: a remount of the tabs (sign-out, profile switch) is
// not an opening of the app.
let playedThisLaunch = false;

/** Tests only: forget that the sound played. */
export const resetStartupSound = () => {
  playedThisLaunch = false;
};

/** JuanFlix: its own short sound as the app opens, like a studio intro. */
export const StartupSound: React.FC = () => {
  const { settings } = useSettings();
  const enabled = settings ? settings.startupSound !== false : null;

  useEffect(() => {
    // Wait for the settings to load before deciding.
    if (enabled === null || playedThisLaunch) return;
    playedThisLaunch = true;
    if (!enabled) return;
    try {
      const player = createAudioPlayer(
        require("@/assets/sounds/juanflix-intro.m4a"),
      );
      player.volume = 0.8;
      player.play();
      setTimeout(() => player.remove(), STARTUP_SOUND_RELEASE_MS);
    } catch (e) {
      writeErrorLog("JuanFlix startup sound failed", e);
    }
  }, [enabled]);

  return null;
};
