import { useEffect, useRef } from "react";
import { TV_UPDATE_CHECK_DELAY_MS } from "@/constants/JuanFlix";
import useRouter from "@/hooks/useAppRouter";
import { tvUpdateModalAtom } from "@/utils/atoms/tvUpdateModal";
import { store } from "@/utils/store";
import { fetchNewerRelease } from "./UpdatePrompt";

/**
 * JuanFlix on TV: the phone's UpdatePrompt is a React Native Modal, which
 * breaks the TV focus chain, so the TV offers the release through the
 * navigation based modal (docs/tv-modal-guide.md). Renders nothing.
 */
export const TVUpdateCheck: React.FC = () => {
  const router = useRouter();
  // Read at fire time: a new router object must not restart the wait.
  const routerRef = useRef(router);
  routerRef.current = router;

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      fetchNewerRelease().then((release) => {
        if (cancelled || !release) return;
        store.set(tvUpdateModalAtom, release);
        routerRef.current.push("/(auth)/tv-update-modal");
      });
    }, TV_UPDATE_CHECK_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return null;
};
