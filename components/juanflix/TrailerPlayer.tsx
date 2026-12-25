import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { DEFAULT_SERVER_URL } from "@/constants/JuanFlix";
import { youtubeEmbedHtml } from "@/utils/juanflix/youtube";

interface Props {
  /** The YouTube video id; null keeps the player closed. */
  videoId: string | null;
  onClose: () => void;
}

/**
 * JuanFlix: the trailer plays here, over the item page, instead of sending
 * the user to the browser or the YouTube app.
 */
export const TrailerPlayer: React.FC<Props> = ({ videoId, onClose }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  if (!videoId) return null;

  return (
    <Modal
      visible
      animationType='fade'
      onRequestClose={onClose}
      supportedOrientations={["portrait", "landscape"]}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <WebView
          testID='trailer-webview'
          style={styles.video}
          source={{
            html: youtubeEmbedHtml(videoId, DEFAULT_SERVER_URL),
            baseUrl: DEFAULT_SERVER_URL,
          }}
          allowsInlineMediaPlayback
          allowsFullscreenVideo
          mediaPlaybackRequiresUserAction={false}
          // Links inside the player (the YouTube logo) stay out of the app.
          setSupportMultipleWindows={false}
          originWhitelist={["*"]}
        />
        <Pressable
          onPress={onClose}
          accessibilityRole='button'
          accessibilityLabel={t("juanflix.trailer_close")}
          hitSlop={12}
          style={[
            styles.close,
            { top: insets.top + 12, right: insets.right + 12 },
          ]}
        >
          <Ionicons name='close' size={28} color='white' />
        </Pressable>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "black", justifyContent: "center" },
  video: { flex: 1, backgroundColor: "black" },
  close: {
    position: "absolute",
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 20,
    padding: 6,
  },
});
