import { Ionicons } from "@expo/vector-icons";
import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, StyleSheet } from "react-native";
import { Text } from "@/components/common/Text";
import { usePlayMedia } from "@/hooks/usePlayMedia";
import { getSeriesPlaybackTarget } from "@/utils/seriesPlaybackTarget";

interface Props {
  episodes: BaseItemDto[];
  isOffline: boolean;
}

/**
 * Netflix's big white button on a series page: plays the episode the viewer
 * is on (resumes it when started), with the rest of the series queued.
 */
export const SeriesPlayButton: React.FC<Props> = ({ episodes, isOffline }) => {
  const { t } = useTranslation();
  const playMedia = usePlayMedia();
  const [starting, setStarting] = useState(false);
  const target = useMemo(() => getSeriesPlaybackTarget(episodes), [episodes]);

  const onPress = useCallback(async () => {
    if (!target?.Id || starting) return;
    setStarting(true);
    try {
      await playMedia(
        {
          itemId: target.Id,
          offline: isOffline,
          playbackPositionTicks: target.UserData?.PlaybackPositionTicks ?? 0,
        },
        {
          item: target,
          queueItemIds: episodes.flatMap((e) => (e.Id ? [e.Id] : [])),
        },
      );
    } finally {
      setStarting(false);
    }
  }, [target, starting, playMedia, isOffline, episodes]);

  if (!target?.Id) return null;

  const resumable = (target.UserData?.PlaybackPositionTicks ?? 0) > 0;
  const label = t(
    resumable ? "juanflix.resume_episode" : "juanflix.play_episode",
    {
      season: target.ParentIndexNumber ?? 1,
      episode: target.IndexNumber ?? 1,
    },
  );

  return (
    <Pressable
      testID='series-play-button'
      onPress={onPress}
      accessibilityRole='button'
      accessibilityLabel={label}
      style={styles.button}
    >
      {starting ? (
        <ActivityIndicator color='black' />
      ) : (
        <>
          <Ionicons name='play' size={22} color='black' />
          <Text style={styles.text}>{label}</Text>
        </>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    marginHorizontal: 16,
    marginBottom: 16,
    height: 46,
    borderRadius: 6,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  text: {
    color: "#000000",
    fontSize: 17,
    fontWeight: "700",
  },
});
