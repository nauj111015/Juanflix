import { atom } from "jotai";

/**
 * JuanFlix: true once the TV Home has drawn its first content, so the opening
 * sound plays over the posters instead of over a still empty screen.
 */
export const tvHomeReadyAtom = atom(false);
