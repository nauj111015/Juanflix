/**
 * The JuanFlix server. The login screens connect to it on their own, so the
 * family only types a user name and a password; the server list stays
 * reachable through "change server" for anything else.
 */
export const DEFAULT_SERVER_URL = "https://juanflix.duckdns.org";

/** The opening animation, step by step (components/JuanFlixIntro.tsx). */
export const INTRO_FADE_IN_MS = 450;
export const INTRO_PLAY_SLIDE_MS = 400;
export const INTRO_HOLD_MS = 450;
export const INTRO_ZOOM_MS = 550;
