import type { Api } from "@jellyfin/sdk";
import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { getGenreApi, getLibraryApi } from "@jellyfin/sdk/lib/utils/api";
import type { QueryFunction } from "@tanstack/react-query";
import type { TFunction } from "i18next";
import {
  HOME_GENRE_ROWS,
  HOME_ROW_SIZE,
  HOME_TOP_COUNT,
  PREFERRED_HOME_GENRES,
} from "@/constants/JuanFlix";
import { genreLabel } from "./genreLabel";

/** A home row, in the shape both homes (phone and TV) already take. */
export interface JuanflixSection {
  type: "InfiniteScrollingCollectionList";
  title: string;
  queryKey: (string | undefined | null)[];
  queryFn: QueryFunction<BaseItemDto[], any, number>;
  orientation: "horizontal" | "vertical";
  pageSize: number;
  /** Top 10: the row shows each poster's place. */
  ranked?: boolean;
}

const POSTER_FIELDS = {
  enableImageTypes: ["Primary", "Backdrop", "Thumb"] as const,
  imageTypeLimit: 1,
  recursive: true,
  includeItemTypes: ["Movie", "Series"] as const,
};

/**
 * The genres to give a row of their own: the ones the library has, in the
 * order people mostly look for them, then any other, up to HOME_GENRE_ROWS.
 */
export const pickHomeGenres = (available: string[]): string[] => {
  const byKey = new Map(available.map((g) => [g.toLocaleLowerCase("es"), g]));
  const picked: string[] = [];
  for (const wanted of PREFERRED_HOME_GENRES) {
    const found = byKey.get(wanted.toLocaleLowerCase("es"));
    if (found && !picked.includes(found)) picked.push(found);
  }
  for (const g of available) {
    if (picked.length >= HOME_GENRE_ROWS) break;
    if (!picked.includes(g)) picked.push(g);
  }
  return picked.slice(0, HOME_GENRE_ROWS);
};

/** The genres present in the user's movies and series. */
export const fetchHomeGenres = async (
  api: Api,
  userId: string,
): Promise<string[]> => {
  const response = await getGenreApi(api).getGenres({
    userId,
    includeItemTypes: ["Movie", "Series"],
    sortBy: ["SortName"],
  });
  return pickHomeGenres(
    (response.data.Items ?? []).map((g) => g.Name ?? "").filter(Boolean),
  );
};

/** A ranked Top 10 of one kind, by rating, then the newest. */
const topTen = (
  api: Api,
  userId: string,
  kind: "Movie" | "Series",
  title: string,
): JuanflixSection => ({
  type: "InfiniteScrollingCollectionList",
  title,
  queryKey: ["home", "juanflix", "top10", kind, userId],
  queryFn: async ({ pageParam = 0 }) => {
    if (pageParam > 0) return [];
    return (
      (
        await getLibraryApi(api).getItems({
          ...POSTER_FIELDS,
          includeItemTypes: [kind],
          enableImageTypes: [...POSTER_FIELDS.enableImageTypes],
          userId,
          sortBy: ["CommunityRating", "PremiereDate"],
          sortOrder: ["Descending", "Descending"],
          limit: HOME_TOP_COUNT,
        })
      ).data.Items ?? []
    );
  },
  orientation: "vertical",
  pageSize: HOME_TOP_COUNT + 1,
  ranked: true,
});

/**
 * JuanFlix's own home rows: My list, the Top 10 and one row per genre,
 * placed by the homes after "Recently added".
 */
export const juanflixHomeSections = (
  api: Api,
  userId: string,
  genres: string[],
  t: TFunction,
): JuanflixSection[] => [
  {
    type: "InfiniteScrollingCollectionList",
    title: t("juanflix.home_my_list"),
    queryKey: ["home", "juanflix", "myList", userId],
    queryFn: async ({ pageParam = 0 }) =>
      (
        await getLibraryApi(api).getItems({
          ...POSTER_FIELDS,
          includeItemTypes: [...POSTER_FIELDS.includeItemTypes],
          enableImageTypes: [...POSTER_FIELDS.enableImageTypes],
          userId,
          isFavorite: true,
          sortBy: ["DateCreated"],
          sortOrder: ["Descending"],
          startIndex: pageParam,
          limit: HOME_ROW_SIZE,
        })
      ).data.Items ?? [],
    orientation: "vertical",
    pageSize: HOME_ROW_SIZE,
  },
  // Netflix keeps one Top 10 for movies and one for series.
  topTen(api, userId, "Movie", t("juanflix.home_top_10_movies")),
  topTen(api, userId, "Series", t("juanflix.home_top_10_series")),
  ...genres.map<JuanflixSection>((genre) => ({
    type: "InfiniteScrollingCollectionList",
    title: genreLabel(genre),
    queryKey: ["home", "juanflix", "genre", userId, genre],
    queryFn: async ({ pageParam = 0 }) =>
      (
        await getLibraryApi(api).getItems({
          ...POSTER_FIELDS,
          includeItemTypes: [...POSTER_FIELDS.includeItemTypes],
          enableImageTypes: [...POSTER_FIELDS.enableImageTypes],
          userId,
          genres: [genre],
          sortBy: ["Random"],
          startIndex: pageParam,
          limit: HOME_ROW_SIZE,
        })
      ).data.Items ?? [],
    orientation: "vertical",
    pageSize: HOME_ROW_SIZE,
  })),
];
