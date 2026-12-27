import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { useQuery } from "@tanstack/react-query";
import { useVideoPlayer, VideoView } from "expo-video";
import { useAtomValue } from "jotai";
import { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet } from "react-native";
import { PREVIEW_DELAY_MS, PREVIEW_DURATION_MS } from "@/constants/JuanFlix";
import { apiAtom, userAtom } from "@/utils/atoms/api";
import { fetchPreviewSource } from "@/utils/juanflix/preview";

const FADE_MS = 600;

/**
 * JuanFlix: a silent clip of the focused title, faded in over its picture once
 * the focus has rested on it for PREVIEW_DELAY_MS, the way streaming apps
 * preview what a title is about. Plays for PREVIEW_DURATION_MS, then fades
 * back. Renders nothing until the clip is playing, so the picture under it
 * stays whenever there is no preview.
 */
export const PreviewVideo: React.FC<{ item: BaseItemDto | null }> = ({
  item,
}) => {
  const api = useAtomValue(apiAtom);
  const user = useAtomValue(userAtom);
  // The title the focus has rested on long enough; a quick pass sets nothing.
  const [settled, setSettled] = useState<BaseItemDto | null>(null);

  useEffect(() => {
    setSettled(null);
    if (!item?.Id) return;
    const timer = setTimeout(() => setSettled(item), PREVIEW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [item]);

  const { data: source } = useQuery({
    queryKey: ["juanflix", "preview", user?.Id, settled?.Id],
    queryFn: () => fetchPreviewSource(api!, user!.Id!, settled!),
    enabled: Boolean(api && user?.Id && settled?.Id),
    // A transcode URL is only good while its session lives.
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });

  if (!settled || !source) return null;
  return <PreviewClip key={source.url} url={source.url} />;
};

const PreviewClip: React.FC<{ url: string }> = ({ url }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const player = useVideoPlayer(url, (p) => {
    p.muted = true;
    p.loop = false;
    p.play();
  });

  useEffect(() => {
    const playing = player.addListener("playingChange", ({ isPlaying }) => {
      if (isPlaying) {
        Animated.timing(opacity, {
          toValue: 1,
          duration: FADE_MS,
          useNativeDriver: true,
        }).start();
      }
    });
    const timer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: FADE_MS,
        useNativeDriver: true,
      }).start(() => player.pause());
    }, PREVIEW_DURATION_MS);
    return () => {
      playing.remove();
      clearTimeout(timer);
    };
  }, [player, opacity]);

  return (
    <Animated.View
      pointerEvents='none'
      style={[StyleSheet.absoluteFill, { opacity }]}
    >
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit='cover'
        nativeControls={false}
        allowsPictureInPicture={false}
      />
    </Animated.View>
  );
};
