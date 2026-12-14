import React, { ReactNode, useEffect, useRef } from "react";
import { useAtom, useSetAtom } from "jotai";
import { toast } from "sonner";
import { useDB } from "@/api/db/db.ts";
import { appPage, closingEnforcementAtom, defaultClosingEnforcementState } from "@/store/jotai.ts";
import {
  getClosingEnforcementState,
  getClosingEnforcementStateLocal,
} from "@/lib/closing.guard.ts";
import { CLOSING_CYCLE_CHANGED_EVENT } from "@/lib/closing-cycle.ts";
import { CLOSING } from "@/routes/posr.ts";
import {useTranslation} from "react-i18next";
import { browserReportsOnline } from "@/lib/desktop-connectivity.ts";

const CHECK_INTERVAL_MS = 30_000;
export const CYCLE_ENDED_TOAST_ID = "closing-cycle-ended";

interface ClosingCycleEnforcementProviderProps {
  children: ReactNode;
}

export const ClosingCycleEnforcementProvider: React.FC<ClosingCycleEnforcementProviderProps> = ({
  children,
}) => {
  const {t} = useTranslation("closing");
  const db = useDB();
  const [page] = useAtom(appPage);
  const setEnforcement = useSetAtom(closingEnforcementAtom);
  const dbRef = useRef(db);
  const pageRef = useRef(page);


  dbRef.current = db;
  pageRef.current = page;

  const dismissCycleEndedToast = () => {
    toast.dismiss(CYCLE_ENDED_TOAST_ID);
  };

  useEffect(() => {
    let isActive = true;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const tick = async () => {
      if (!isActive) {
        return;
      }

      const userId = pageRef.current?.user?.id?.toString();
      if (!userId) {
        setEnforcement(defaultClosingEnforcementState);
        dismissCycleEndedToast();
        return;
      }

      try {
        // Prefer PosStore for cycle windows; only hit Surreal when online so
        // day-closing completion can be verified.
        const online = browserReportsOnline();
        const state = online
          ? await getClosingEnforcementState(dbRef.current)
          : await getClosingEnforcementStateLocal();
        if (!isActive) {
          return;
        }

        setEnforcement(state);

        // Only nag "go complete closing" when the ended cycle still needs a closing.
        // If it's already completed (gap until next start), don't send cashiers to an empty Closing screen.
        const showCompleteClosingWarning =
          state.cycleEndedAt !== null &&
          !state.dayClosingCompleted &&
          state.message !== null;

        if (showCompleteClosingWarning) {
          toast.warning(state.message!, {
            id: CYCLE_ENDED_TOAST_ID,
            duration: Infinity,
            action: {
              label: t("actions.goToClosing"),
              onClick: () => {
                window.location.href = CLOSING;
              },
            },
          });
        } else {
          dismissCycleEndedToast();
        }
      } catch (error) {
        console.error("Closing cycle enforcement tick failed:", error);
      }
    };

    const runLoop = async () => {
      if (!isActive) {
        return;
      }

      await tick();

      if (!isActive) {
        return;
      }

      timeoutId = setTimeout(() => {
        void runLoop();
      }, CHECK_INTERVAL_MS);
    };

    void runLoop();

    const onSettingsChanged = () => {
      void tick();
    };
    window.addEventListener(CLOSING_CYCLE_CHANGED_EVENT, onSettingsChanged);

    return () => {
      isActive = false;
      dismissCycleEndedToast();
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      window.removeEventListener(CLOSING_CYCLE_CHANGED_EVENT, onSettingsChanged);
    };
  }, [page?.user?.id, setEnforcement]);

  return <>{children}</>;
};
