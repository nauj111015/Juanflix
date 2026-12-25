import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import {
  UNWATCHED_DOWNLOADS_KEY,
  WATCHED_DOWNLOAD_GRACE_MS,
} from "@/constants/JuanFlix";
import { useDownload } from "@/providers/DownloadProvider";
import { useSettings } from "@/utils/atoms/settings";
import { watchedDownloadsToDelete } from "@/utils/juanflix/watchedDownloads";
import { storage } from "@/utils/mmkv";

const readSeen = (): Set<string> => {
  try {
    const raw = storage.getString(UNWATCHED_DOWNLOADS_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
};

/**
 * JuanFlix: with "delete watched downloads" on, removes each download once it
 * has been watched to the end. Checks when the downloads change and each time
 * the app comes back to the front. Renders nothing.
 */
export const WatchedDownloadsCleaner: React.FC = () => {
  const { settings } = useSettings();
  const { downloadedItems, deleteItems } = useDownload();
  const enabled = settings?.deleteWatchedDownloads === true;
  const sweepRef = useRef<() => void>(() => {});

  sweepRef.current = () => {
    const items = downloadedItems ?? [];
    const { remove, unwatched } = watchedDownloadsToDelete(
      items,
      readSeen(),
      Date.now(),
      WATCHED_DOWNLOAD_GRACE_MS,
    );
    // Remembered even with the option off, so turning it on later still
    // knows which downloads were watched here.
    storage.set(UNWATCHED_DOWNLOADS_KEY, JSON.stringify(unwatched));
    if (enabled && remove.length > 0) deleteItems(remove);
  };

  useEffect(() => {
    sweepRef.current();
  }, [downloadedItems, enabled]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") sweepRef.current();
    });
    return () => subscription.remove();
  }, []);

  return null;
};
