import { Ionicons } from "@expo/vector-icons";
import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { getLibraryApi, getShowApi } from "@jellyfin/sdk/lib/utils/api";
import { useQuery } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { useSegments } from "expo-router";
import { useAtomValue } from "jotai";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { Image } from "@/components/common/ServerImage";
import { Text } from "@/components/common/Text";
import { getItemNavigation } from "@/components/common/TouchableItemRouter";
import { HERO_ASPECT, HERO_CANDIDATE_COUNT } from "@/constants/JuanFlix";
import useRouter from "@/hooks/useAppRouter";
import { usePlayMedia } from "@/hooks/usePlayMedia";
import { apiAtom, userAtom } from "@/providers/JellyfinProvider";
import { useSettings } from "@/utils/atoms/settings";
import { getItemImageUrl } from "@/utils/jellyfin/image/getItemImageUrl";
import { genreLabel } from "@/utils/juanflix/genreLabel";
import { getSeriesPlaybackTarget } from "@/utils/seriesPlaybackTarget";

const HERO_MARGIN = 16;
const LOGO_HEIGHT = 72;
const MAX_GENRES = 3;

// One pick per app process, so the hero does not change on every refresh.
let pickSeed: number | null = null;
const seed = () => {
  if (pickSeed === null) pickSeed = Math.random();
  return pickSeed;
};

/**
 * Netflix's home hero: one big poster of something recently added, its logo,
 * genres, and Play / More info. Replaces the card carousel on phones.
 */
export const JuanFlixHero: React.FC = () => {
  const api = useAtomValue(apiAtom);
  const user = useAtomValue(userAtom);
  const router = useRouter();
  const playMedia = usePlayMedia();
  const { t } = useTranslation();
  const { settings } = useSettings();
  const segments = useSegments();
  const from = (segments as string[])[2] || "(home)";
  const { width: windowWidth } = useWindowDimensions();
  const [starting, setStarting] = useState(false);

  const cardWidth = Math.max(windowWidth - HERO_MARGIN * 2, 1);
  const cardHeight = Math.round(cardWidth * HERO_ASPECT);
  const enabled = settings?.showHeroCarousel !== false && !!api && !!user?.Id;

  const { data: item } = useQuery({
    queryKey: ["home", "juanflixHero", user?.Id],
    enabled,
    queryFn: async (): Promise<BaseItemDto | null> => {
      if (!api || !user?.Id) return null;
      const latest = await getLibraryApi(api).getLatestMedia({
        userId: user.Id,
        includeItemTypes: ["Movie", "Series"],
        limit: HERO_CANDIDATE_COUNT,
        fields: ["Overview", "Genres"],
        enableImageTypes: ["Primary", "Logo", "Backdrop"],
        imageTypeLimit: 1,
        groupItems: true,
      });
      const candidates = (latest.data ?? []).filter(
        (i) => i.Type === "Movie" || i.Type === "Series",
      );
      if (candidates.length === 0) return null;
      return candidates[Math.floor(seed() * candidates.length)] ?? null;
    },
  });

  const posterUrl = useMemo(
    () =>
      item
        ? getItemImageUrl(api, item, "poster", {
            width: cardWidth,
            height: cardHeight,
          })
        : null,
    [api, item, cardWidth, cardHeight],
  );
  const logoUrl = useMemo(
    () =>
      item ? getItemImageUrl(api, item, "logo", { height: LOGO_HEIGHT }) : null,
    [api, item],
  );

  const openDetails = useCallback(() => {
    if (!item) return;
    router.push(getItemNavigation(item, from) as any);
  }, [item, from, router]);

  const play = useCallback(async () => {
    if (!api || !user?.Id || !item?.Id || starting) return;
    setStarting(true);
    try {
      if (item.Type === "Series") {
        const episodes =
          (
            await getShowApi(api).getEpisodes({
              seriesId: item.Id,
              userId: user.Id,
            })
          ).data.Items ?? [];
        const target = getSeriesPlaybackTarget(episodes);
        if (!target?.Id) {
          openDetails();
          return;
        }
        await playMedia(
          {
            itemId: target.Id,
            offline: false,
            playbackPositionTicks: target.UserData?.PlaybackPositionTicks ?? 0,
          },
          {
            item: target,
            queueItemIds: episodes.flatMap((e) => (e.Id ? [e.Id] : [])),
          },
        );
        return;
      }
      await playMedia(
        {
          itemId: item.Id,
          offline: false,
          playbackPositionTicks: item.UserData?.PlaybackPositionTicks ?? 0,
        },
        { item },
      );
    } finally {
      setStarting(false);
    }
  }, [api, user?.Id, item, starting, playMedia, openDetails]);

  if (!enabled || !item) return null;

  const resumable = (item.UserData?.PlaybackPositionTicks ?? 0) > 0;
  const genres = (item.Genres ?? []).slice(0, MAX_GENRES).map(genreLabel);

  return (
    <View style={{ paddingHorizontal: HERO_MARGIN }}>
      <Pressable
        onPress={openDetails}
        accessibilityRole='button'
        accessibilityLabel={item.Name ?? undefined}
        style={[styles.card, { height: cardHeight }]}
      >
        {posterUrl ? (
          <Image
            source={{ uri: posterUrl }}
            style={StyleSheet.absoluteFill}
            contentFit='cover'
          />
        ) : null}
        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.35)", "rgba(0,0,0,0.95)"]}
          locations={[0.45, 0.65, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.info}>
          {logoUrl ? (
            <Image
              source={{ uri: logoUrl }}
              style={{ height: LOGO_HEIGHT, width: cardWidth * 0.7 }}
              contentFit='contain'
            />
          ) : (
            <Text
              numberOfLines={2}
              className='text-3xl font-extrabold text-center'
            >
              {item.Name}
            </Text>
          )}
          {genres.length > 0 && (
            <Text
              numberOfLines={1}
              className='text-sm text-neutral-200 text-center'
            >
              {genres.join("  •  ")}
            </Text>
          )}
          <View style={styles.buttons}>
            <Pressable
              onPress={play}
              accessibilityRole='button'
              style={[styles.button, styles.playButton]}
            >
              {starting ? (
                <ActivityIndicator color='black' />
              ) : (
                <>
                  <Ionicons name='play' size={22} color='black' />
                  <Text style={styles.playText}>
                    {resumable ? t("juanflix.resume") : t("juanflix.play")}
                  </Text>
                </>
              )}
            </Pressable>
            <Pressable
              onPress={openDetails}
              accessibilityRole='button'
              style={[styles.button, styles.infoButton]}
            >
              <Ionicons
                name='information-circle-outline'
                size={22}
                color='white'
              />
              <Text style={styles.infoText}>{t("juanflix.more_info")}</Text>
            </Pressable>
          </View>
        </View>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#1a1a1a",
    justifyContent: "flex-end",
  },
  info: {
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  buttons: {
    flexDirection: "row",
    gap: 10,
    alignSelf: "stretch",
  },
  button: {
    flex: 1,
    height: 42,
    borderRadius: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  playButton: {
    backgroundColor: "#FFFFFF",
  },
  infoButton: {
    backgroundColor: "rgba(109,109,110,0.7)",
  },
  playText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "700",
  },
  infoText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
