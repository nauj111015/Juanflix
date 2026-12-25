import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { UPDATE_RECHECK_INTERVAL_MS } from "@/constants/JuanFlix";
import { fetchNewerRelease, type Release } from "@/utils/juanflix/releases";

/**
 * Runs `check` now, each time the app comes back to the front, and on the
 * recheck timer; fetchNewerRelease throttles them to one per interval.
 */
export const useUpdateChecks = (
  onRelease: (release: Release) => void,
  delayMs = 0,
) => {
  const onReleaseRef = useRef(onRelease);
  onReleaseRef.current = onRelease;

  useEffect(() => {
    let cancelled = false;
    const check = () => {
      fetchNewerRelease().then((release) => {
        if (!cancelled && release) onReleaseRef.current(release);
      });
    };
    const first = setTimeout(check, delayMs);
    const timer = setInterval(check, UPDATE_RECHECK_INTERVAL_MS);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    return () => {
      cancelled = true;
      clearTimeout(first);
      clearInterval(timer);
      subscription.remove();
    };
  }, [delayMs]);
};
