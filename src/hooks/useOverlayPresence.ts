import {useEffect, useRef, useState} from "react";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Keep an overlay mounted long enough for its exit motion to finish. */
export function useOverlayPresence(open: boolean, durationMs = 180) {
  const [mounted, setMounted] = useState(open);
  const [exiting, setExiting] = useState(false);
  const mountedRef = useRef(mounted);
  mountedRef.current = mounted;

  useEffect(() => {
    if (open) {
      setMounted(true);
      setExiting(false);
      return;
    }

    if (!mountedRef.current) {
      return;
    }

    const wait = prefersReducedMotion() ? 0 : durationMs;
    if (wait === 0) {
      setMounted(false);
      setExiting(false);
      return;
    }

    setExiting(true);
    const timeoutId = window.setTimeout(() => {
      setMounted(false);
      setExiting(false);
    }, wait);

    return () => window.clearTimeout(timeoutId);
  }, [open, durationMs]);

  return {mounted, exiting, state: exiting ? "exiting" : "open"} as const;
}
