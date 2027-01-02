/**
 * The JuanFlix server. The login screens connect to it on their own, so the
 * family only types a user name and a password; the server list stays
 * reachable through "change server" for anything else.
 */
// A test build (the cloud emulator's, .github/workflows/juanflix-e2e.yml) points at a
// throwaway server instead; every other build is juanflix.cl.
export const DEFAULT_SERVER_URL =
  process.env.EXPO_PUBLIC_JUANFLIX_SERVER_URL || "https://juanflix.cl";

/** The opening animation, step by step (components/JuanFlixIntro.tsx). */
export const INTRO_FADE_IN_MS = 450;
export const INTRO_PLAY_SLIDE_MS = 400;
export const INTRO_HOLD_MS = 450;
export const INTRO_ZOOM_MS = 550;

/** Profile tile colours on "Who's watching?", picked by the tile's position. */
export const PROFILE_COLORS = [
  "#E50914",
  "#2B7DE9",
  "#F5C518",
  "#2EB872",
  "#8E44AD",
] as const;

/** How many recently added titles the home hero picks its title from. */
export const HERO_CANDIDATE_COUNT = 10;

/** Home hero poster height as a share of its width (posters are 2:3). */
export const HERO_ASPECT = 1.4;

/** Where the app looks for a newer build of itself (components/juanflix/UpdatePrompt.tsx). */
export const JUANFLIX_RELEASES_API =
  "https://api.github.com/repos/nauj111015/Juanflix/releases/latest";

/**
 * How long the TV waits after launch before offering an update: Home takes
 * the initial focus once per sign-in, and a modal pushed before that would
 * lose its focus to the screen under it.
 */
export const TV_UPDATE_CHECK_DELAY_MS = 5000;

/**
 * At most one release check this often. A TV box is never closed, so the
 * app also checks again when it comes back to the front and on this timer.
 */
export const UPDATE_RECHECK_INTERVAL_MS = 3 * 60 * 60 * 1000;

/**
 * A download watched to the end is deleted this long after it was last
 * played, so the credits and the next-episode countdown still play from it.
 */
export const WATCHED_DOWNLOAD_GRACE_MS = 10 * 60 * 1000;

/** MMKV key: downloads seen unwatched, the only ones the cleaner may delete. */
export const UNWATCHED_DOWNLOADS_KEY = "juanflix.unwatchedDownloads";

/** The startup sound lasts under 3 s; its player is released after this. */
export const STARTUP_SOUND_RELEASE_MS = 4000;

/** Posters per page in JuanFlix's own home rows. */
export const HOME_ROW_SIZE = 16;

/** The home's ranked row. */
export const HOME_TOP_COUNT = 10;

/** How many genres get a home row. */
export const HOME_GENRE_ROWS = 5;

/** Genres given a home row first, when the library has them (Spanish names). */
export const PREFERRED_HOME_GENRES = [
  "Acción",
  "Comedia",
  "Animación",
  "Ciencia ficción",
  "Terror",
  "Aventura",
  "Drama",
  "Familia",
];

/** How long the focus rests on a title before its preview starts. */
export const PREVIEW_DELAY_MS = 2000;

/** How long a preview plays before it fades back to the picture. */
export const PREVIEW_DURATION_MS = 30_000;

/** Previews are small: the server transcodes them down to this. */
export const PREVIEW_MAX_BITRATE = 3_000_000;

/** Where in the title a preview starts, as a share of its length... */
export const PREVIEW_START_RATIO = 0.2;

/** ...but never later than this, in seconds, so a long film skips its opening, not its plot. */
export const PREVIEW_MAX_START_SEC = 600;

/** A screen this wide on its shorter side, in dp, is a tablet (Android's sw600dp). */
export const TABLET_MIN_SHORT_SIDE_DP = 600;

/** The TV side menu: its width folded (icons only) and opened (with labels). */
export const TV_SIDE_NAV_FOLDED_WIDTH = 72;
export const TV_SIDE_NAV_OPEN_WIDTH = 280;

/** How long the TV side menu waits after the focus leaves it before folding. */
export const TV_SIDE_NAV_FOLD_DELAY_MS = 120;
/** How long the focus must stay on the TV menu before it opens. */
export const TV_SIDE_NAV_OPEN_DELAY_MS = 250;
/** After a page opens or closes, the TV menu ignores the focus this long. */
export const TV_SIDE_NAV_PAGE_CHANGE_QUIET_MS = 1500;

/** How long a TV title page takes to fade in when opened. */
export const TV_SCREEN_FADE_MS = 350;

/** The smallest screen height counted as 4K (2160 lines). */
export const UHD_MIN_HEIGHT = 2160;

/** The tallest picture a TV gets unless "Allow 4K" is on. */
export const TV_DEFAULT_MAX_HEIGHT = 1080;

/** A title added this many days ago or less wears the "Recently added" tag. */
export const NEW_BADGE_DAYS = 14;
