import { atom } from "jotai";

/**
 * Whether the JuanFlix "Who's watching?" screen is on top. Opened once at
 * launch when the device keeps two or more accounts, and from My JuanFlix.
 */
export const profilePickerOpenAtom = atom(false);
