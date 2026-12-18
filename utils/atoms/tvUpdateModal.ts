import { atom } from "jotai";
import type { Release } from "@/components/juanflix/UpdatePrompt";

/** The release app/(auth)/tv-update-modal.tsx offers; null when closed. */
export const tvUpdateModalAtom = atom<Release | null>(null);
