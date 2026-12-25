import { Platform } from "react-native";
import {
  JUANFLIX_RELEASES_API,
  UPDATE_RECHECK_INTERVAL_MS,
} from "@/constants/JuanFlix";
import { isApkUpdaterAvailable } from "@/modules/apk-updater";
import { getVersionInfo } from "@/utils/version";

const TAG_PREFIX = "juanflix-";

export type Release = { number: number; apkUrl: string };

// When the last check started, for the whole process: the phone prompt and
// the TV check share it, and a remount does not ask again early.
let lastCheckAt: number | null = null;

/** Tests only: forget the last check. */
export const resetUpdateCheckThrottle = () => {
  lastCheckAt = null;
};

/** The newest release, when it is newer than this build. */
export const findNewerRelease = (
  release: {
    tag_name?: string;
    assets?: { name?: string; browser_download_url?: string }[];
  },
  currentRun: number,
  apkName: string,
): Release | null => {
  const tag = release.tag_name ?? "";
  if (!tag.startsWith(TAG_PREFIX)) return null;
  const number = Number(tag.slice(TAG_PREFIX.length));
  if (!Number.isFinite(number) || number <= currentRun) return null;
  const asset = release.assets?.find((a) => a.name === apkName);
  return asset?.browser_download_url
    ? { number, apkUrl: asset.browser_download_url }
    : null;
};

/**
 * The release this build should offer, at most once per
 * UPDATE_RECHECK_INTERVAL_MS: null on iOS,
 * without the native updater, on a local build or when this build is newest.
 * Shared by the phone prompt and the TV check (TVUpdateCheck).
 */
export const fetchNewerRelease = async (): Promise<Release | null> => {
  if (Platform.OS !== "android") return null;
  const now = Date.now();
  if (lastCheckAt !== null && now - lastCheckAt < UPDATE_RECHECK_INTERVAL_MS)
    return null;
  if (!isApkUpdaterAvailable()) return null;
  const currentRun = Number(getVersionInfo().runNumber);
  // A local or dev build has no release number to compare.
  if (!Number.isFinite(currentRun) || currentRun <= 0) return null;
  lastCheckAt = now;
  const apkName = Platform.isTV ? "juanflix-tv.apk" : "juanflix-celular.apk";
  try {
    const r = await fetch(JUANFLIX_RELEASES_API, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!r.ok) return null;
    return findNewerRelease(await r.json(), currentRun, apkName);
  } catch {
    return null;
  }
};
