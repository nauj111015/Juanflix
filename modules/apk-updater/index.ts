import { Platform, requireNativeModule } from "expo-modules-core";

interface ApkUpdaterNative {
  canInstall(): boolean;
  openInstallPermission(): boolean;
  downloadAndInstall(url: string): Promise<void>;
  addListener(
    event: "onProgress",
    listener: (e: { percent: number }) => void,
  ): { remove(): void };
}

// Android only; a build without the module degrades to no updater.
const native: ApkUpdaterNative | null = (() => {
  if (Platform.OS !== "android") return null;
  try {
    return requireNativeModule<ApkUpdaterNative>("ApkUpdater");
  } catch {
    return null;
  }
})();

export const isApkUpdaterAvailable = () => native !== null;

export const canInstallUpdates = () => native?.canInstall() ?? false;

export const openInstallPermission = () => native?.openInstallPermission();

/** Downloads the APK and opens Android's installer, reporting progress. */
export const downloadAndInstall = async (
  url: string,
  onProgress?: (percent: number) => void,
): Promise<void> => {
  if (!native) throw new Error("ApkUpdater is not available");
  const sub = onProgress
    ? native.addListener("onProgress", (e) => onProgress(e.percent))
    : null;
  try {
    await native.downloadAndInstall(url);
  } finally {
    sub?.remove();
  }
};
