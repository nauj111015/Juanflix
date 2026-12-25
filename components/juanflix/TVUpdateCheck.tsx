import { useRef } from "react";
import { TV_UPDATE_CHECK_DELAY_MS } from "@/constants/JuanFlix";
import useRouter from "@/hooks/useAppRouter";
import { useUpdateChecks } from "@/hooks/useUpdateChecks";
import { tvUpdateModalAtom } from "@/utils/atoms/tvUpdateModal";
import { store } from "@/utils/store";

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

  useUpdateChecks((release) => {
    // Already on screen (offered earlier, still unanswered): leave it.
    if (store.get(tvUpdateModalAtom)) return;
    store.set(tvUpdateModalAtom, release);
    routerRef.current.push("/(auth)/tv-update-modal");
  }, TV_UPDATE_CHECK_DELAY_MS);

  return null;
};
