import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { Text } from "@/components/common/Text";
import { JUANFLIX_RELEASES_API } from "@/constants/JuanFlix";
import {
  downloadAndInstall,
  isApkUpdaterAvailable,
} from "@/modules/apk-updater";
import { writeErrorLog } from "@/utils/log";
import { getVersionInfo } from "@/utils/version";

const TAG_PREFIX = "juanflix-";

export type Release = { number: number; apkUrl: string };

// Once per app process: asked again at the next launch, never mid-session.
let checkedThisLaunch = false;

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
 * The release this build should offer, at most once per launch: null on iOS,
 * without the native updater, on a local build or when this build is newest.
 * Shared by the phone prompt and the TV check (TVUpdateCheck).
 */
export const fetchNewerRelease = async (): Promise<Release | null> => {
  if (checkedThisLaunch || Platform.OS !== "android") return null;
  if (!isApkUpdaterAvailable()) return null;
  const currentRun = Number(getVersionInfo().runNumber);
  // A local or dev build has no release number to compare.
  if (!Number.isFinite(currentRun) || currentRun <= 0) return null;
  checkedThisLaunch = true;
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

/**
 * JuanFlix: offers the newest release at launch and installs it from here.
 * Android asks the user to confirm the install; nothing outside the Play
 * Store can skip that.
 */
export const UpdatePrompt: React.FC = () => {
  const { t } = useTranslation();
  const [release, setRelease] = useState<Release | null>(null);
  const [percent, setPercent] = useState<number | null>(null);

  useEffect(() => {
    fetchNewerRelease().then(setRelease);
  }, []);

  const update = async () => {
    if (!release) return;
    setPercent(0);
    try {
      await downloadAndInstall(release.apkUrl, setPercent);
      setRelease(null);
    } catch (e) {
      writeErrorLog("JuanFlix update failed", e);
      Alert.alert(t("juanflix.update_title"), t("juanflix.update_failed"));
    } finally {
      setPercent(null);
    }
  };

  if (!release) return null;
  const downloading = percent !== null;

  return (
    <Modal transparent animationType='fade' visible statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text className='text-xl font-bold mb-2'>
            {t("juanflix.update_title")}
          </Text>
          <Text className='text-neutral-300 mb-5'>
            {downloading
              ? t("juanflix.update_downloading", { percent })
              : t("juanflix.update_body")}
          </Text>
          {downloading ? (
            <View style={styles.track}>
              <View style={[styles.bar, { width: `${percent}%` }]} />
            </View>
          ) : (
            <View style={styles.buttons}>
              <Pressable
                onPress={() => setRelease(null)}
                accessibilityRole='button'
                style={[styles.button, styles.later]}
              >
                <Text className='font-semibold'>
                  {t("juanflix.update_later")}
                </Text>
              </Pressable>
              <Pressable
                onPress={update}
                accessibilityRole='button'
                style={[styles.button, styles.now]}
              >
                <Text className='font-bold'>{t("juanflix.update_now")}</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#181818",
    borderRadius: 12,
    padding: 20,
  },
  buttons: { flexDirection: "row", gap: 12 },
  button: {
    flex: 1,
    height: 44,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  later: { backgroundColor: "#333333" },
  now: { backgroundColor: "#E50914" },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "#333333",
    overflow: "hidden",
  },
  bar: { height: 6, backgroundColor: "#E50914" },
});
