import { BlurView } from "expo-blur";
import { useAtomValue } from "jotai";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  AppState,
  Platform,
  StyleSheet,
  TVFocusGuideView,
  View,
} from "react-native";
import { Text } from "@/components/common/Text";
import { TVButton } from "@/components/tv/TVButton";
import { tvSheetBacking } from "@/components/tv/tvSheetBacking";
import { useScaledTVTypography } from "@/constants/TVTypography";
import useRouter from "@/hooks/useAppRouter";
import {
  canInstallUpdates,
  downloadAndInstall,
  openInstallPermission,
} from "@/modules/apk-updater";
import { tvUpdateModalAtom } from "@/utils/atoms/tvUpdateModal";
import { writeErrorLog } from "@/utils/log";
import { store } from "@/utils/store";
import { createSubmission } from "@/utils/submission";

// JuanFlix: the TV face of components/juanflix/UpdatePrompt.tsx, opened by
// TVUpdateCheck. Spec: components/juanflix/TVUpdateCheck.test.tsx, since a
// file under app/ becomes a route.
// Fire OS keeps the switch under its developer options; every other Android
// TV (Google TV, Xiaomi, generic boxes) opens the per-app screen directly.
const isFireTv = () =>
  /amazon/i.test(
    String(
      (Platform.constants as { Manufacturer?: string }).Manufacturer ?? "",
    ),
  );

export default function TVUpdateModalPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const typography = useScaledTVTypography();
  const release = useAtomValue(tvUpdateModalAtom);
  const [percent, setPercent] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  // Without "install unknown apps" for JuanFlix, Android's installer never
  // opened: the download finished and nothing changed (Juan's Fire TV).
  const [needsPermission, setNeedsPermission] = useState(false);
  useEffect(() => {
    if (!needsPermission) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active" && canInstallUpdates()) setNeedsPermission(false);
    });
    return () => sub.remove();
  }, [needsPermission]);
  // Android TV can deliver one remote select twice in the same JS batch:
  // close once, or the second router.back() pops the screen under the modal.
  const submission = useRef(createSubmission()).current;

  useEffect(() => {
    submission.show();
    return () => {
      submission.dismiss();
      store.set(tvUpdateModalAtom, null);
    };
  }, [submission]);

  const close = () => {
    if (!submission.dismiss()) return;
    store.set(tvUpdateModalAtom, null);
    router.back();
  };

  const update = async () => {
    if (!release) return;
    if (!canInstallUpdates()) {
      setNeedsPermission(true);
      return;
    }
    if (!submission.start()) return;
    setFailed(false);
    setPercent(0);
    try {
      // Android's installer takes over from here and restarts the app.
      await downloadAndInstall(release.apkUrl, setPercent);
      if (submission.finish()) close();
    } catch (e) {
      writeErrorLog("JuanFlix TV update failed", e);
      if (submission.finish()) {
        setPercent(null);
        setFailed(true);
      }
    }
  };

  // Opened without a release, or closing: close() clears the atom first.
  if (!release) return null;
  const downloading = percent !== null;

  return (
    <View style={styles.overlay}>
      <BlurView
        intensity={80}
        tint='dark'
        style={[styles.card, tvSheetBacking()]}
      >
        <TVFocusGuideView
          autoFocus
          trapFocusUp
          trapFocusDown
          trapFocusLeft
          trapFocusRight
        >
          <Text
            style={[styles.title, { fontSize: typography.title }]}
            numberOfLines={1}
          >
            {t("juanflix.update_title")}
          </Text>
          <Text style={[styles.body, { fontSize: typography.callout }]}>
            {needsPermission
              ? t(
                  isFireTv()
                    ? "juanflix.update_permission_fire"
                    : "juanflix.update_permission",
                )
              : failed
                ? t("juanflix.update_failed")
                : downloading
                  ? t("juanflix.update_downloading", { percent })
                  : t("juanflix.update_body")}
          </Text>
          {downloading ? (
            <View style={styles.track}>
              <View style={[styles.bar, { width: `${percent}%` }]} />
            </View>
          ) : (
            <View style={styles.buttons}>
              <TVButton
                onPress={
                  needsPermission ? () => openInstallPermission() : update
                }
                hasTVPreferredFocus
                variant='primary'
              >
                <Text
                  style={[styles.nowLabel, { fontSize: typography.callout }]}
                >
                  {needsPermission
                    ? t("juanflix.update_open_settings")
                    : t("juanflix.update_now")}
                </Text>
              </TVButton>
              <TVButton onPress={close} variant='secondary'>
                <Text
                  style={[styles.laterLabel, { fontSize: typography.callout }]}
                >
                  {t("juanflix.update_later")}
                </Text>
              </TVButton>
            </View>
          )}
        </TVFocusGuideView>
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    width: 720,
    borderRadius: 24,
    overflow: "hidden",
    padding: 48,
  },
  title: { color: "#fff", fontWeight: "700", marginBottom: 16 },
  body: { color: "rgba(255,255,255,0.75)", marginBottom: 40 },
  buttons: { flexDirection: "row", gap: 24 },
  nowLabel: { color: "#000", fontWeight: "700", textAlign: "center" },
  laterLabel: { color: "#fff", fontWeight: "600", textAlign: "center" },
  track: {
    height: 10,
    borderRadius: 5,
    backgroundColor: "rgba(255,255,255,0.2)",
    overflow: "hidden",
  },
  bar: { height: 10, backgroundColor: "#E50914" },
});
