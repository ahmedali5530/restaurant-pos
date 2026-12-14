import {useEffect, useRef, useState} from "react";
import {useDB} from "@/api/db/db.ts";
import {
  isCustomerDisplayVideoMime,
  type CustomerDisplayMediaItem,
  type CustomerDisplayMediaSettings,
} from "@/api/model/customer-display-media.ts";
import {
  customerDisplayPublicMediaFileUrl,
  fetchCustomerDisplayPublicMediaSettings,
} from "@/lib/customer-display.ts";
import {
  fetchCustomerDisplayMediaContent,
  loadCustomerDisplayMediaSettings,
} from "@/lib/customer-display-media.service.ts";
import {detectMimeType} from "@/utils/files.ts";

type PlayableItem = CustomerDisplayMediaItem & {url: string};

type Props = {
  /** When true, show thank-you briefly before media/welcome. */
  thankYou?: boolean;
  /**
   * Prefer gateway pair API when set (works without Surreal login).
   * Falls back to Surreal when omitted and the POS session can query.
   */
  publicPair?: {terminalId: string; pairToken: string} | null;
  /** Allow Surreal-backed load when no public pair (logged-in POS window). */
  enableSurrealMedia?: boolean;
  thankYouNode: React.ReactNode;
  welcomeNode: React.ReactNode;
};

const THANK_YOU_MS = 3000;

export const CustomerDisplayIdleMedia = ({
  thankYou,
  publicPair = null,
  enableSurrealMedia = true,
  thankYouNode,
  welcomeNode,
}: Props) => {
  const db = useDB();
  const dbRef = useRef(db);
  dbRef.current = db;

  const [showThankYou, setShowThankYou] = useState(!!thankYou);
  const [settings, setSettings] = useState<CustomerDisplayMediaSettings | null>(null);
  const [playlist, setPlaylist] = useState<PlayableItem[]>([]);
  const [index, setIndex] = useState(0);
  const urlsRef = useRef<string[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const pairTerminal = publicPair?.terminalId?.trim() || "";
  const pairToken = publicPair?.pairToken?.trim() || "";
  const usePublicMedia = Boolean(pairTerminal && pairToken);

  useEffect(() => {
    setShowThankYou(!!thankYou);
    if (!thankYou) {
      return;
    }
    const timer = window.setTimeout(() => setShowThankYou(false), THANK_YOU_MS);
    return () => window.clearTimeout(timer);
  }, [thankYou]);

  useEffect(() => {
    if (!usePublicMedia && !enableSurrealMedia) {
      setSettings(null);
      setPlaylist([]);
      return;
    }

    let cancelled = false;

    const revokeTracked = () => {
      urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      urlsRef.current = [];
    };

    const load = async () => {
      try {
        let next: CustomerDisplayMediaSettings | null = null;
        let source: "public" | "surreal" | null = null;

        if (usePublicMedia) {
          try {
            const publicSettings = await fetchCustomerDisplayPublicMediaSettings(
              pairTerminal,
              pairToken,
            );
            // Prefer a usable playlist; empty/disabled public payload can fall
            // through to Surreal when the POS session is still available.
            if (publicSettings && publicSettings.enabled && publicSettings.items.length > 0) {
              next = publicSettings;
              source = "public";
            } else if (publicSettings) {
              next = publicSettings;
              source = "public";
            }
          } catch {
            // try Surreal below when allowed
          }
        }

        if (
          enableSurrealMedia
          && (!next || !next.enabled || next.items.length === 0)
        ) {
          const surrealSettings = await loadCustomerDisplayMediaSettings(dbRef.current.query);
          if (surrealSettings.enabled && surrealSettings.items.length > 0) {
            next = surrealSettings;
            source = "surreal";
          } else if (!next) {
            next = surrealSettings;
            source = "surreal";
          }
        }

        if (cancelled) {
          return;
        }

        if (!next) {
          revokeTracked();
          setSettings(null);
          setPlaylist([]);
          return;
        }

        setSettings(next);
        if (!next.enabled || next.items.length === 0) {
          revokeTracked();
          setPlaylist([]);
          return;
        }

        const loaded: PlayableItem[] = [];
        const usePublicPlaylist = source === "public" && usePublicMedia;
        const nextUrls: string[] = [];

        if (usePublicPlaylist) {
          for (const item of next.items) {
            if (cancelled) {
              break;
            }
            loaded.push({
              ...item,
              url: customerDisplayPublicMediaFileUrl(
                pairTerminal,
                pairToken,
                item.documentId,
              ),
            });
          }
        } else {
          for (const item of next.items) {
            try {
              const content = await fetchCustomerDisplayMediaContent(
                dbRef.current.query,
                item.documentId,
              );
              if (!content || cancelled) {
                continue;
              }
              const mimeType = item.mimeType || detectMimeType(content, "image/jpeg");
              const blob = new Blob([new Uint8Array(content)], {type: mimeType});
              const url = URL.createObjectURL(blob);
              nextUrls.push(url);
              loaded.push({...item, mimeType, url});
            } catch {
              // skip broken document
            }
          }
        }

        if (cancelled) {
          nextUrls.forEach((url) => URL.revokeObjectURL(url));
          return;
        }
        revokeTracked();
        urlsRef.current = nextUrls;
        setPlaylist(loaded);
        setIndex(0);
      } catch {
        if (!cancelled) {
          revokeTracked();
          setSettings(null);
          setPlaylist([]);
        }
      }
    };

    void load();
    // Re-check periodically so Settings saves appear without reopening the window.
    const refreshTimer = window.setInterval(() => {
      void load();
    }, 30_000);

    return () => {
      cancelled = true;
      window.clearInterval(refreshTimer);
      revokeTracked();
    };
  }, [usePublicMedia, pairTerminal, pairToken, enableSurrealMedia]);

  const advance = () => {
    setIndex((prev) => (playlist.length === 0 ? 0 : (prev + 1) % playlist.length));
  };

  const current = playlist[index];
  const isVideo = current ? isCustomerDisplayVideoMime(current.mimeType) : false;
  const rotationMs = Math.max(2, settings?.rotationIntervalSec ?? 8) * 1000;

  useEffect(() => {
    if (showThankYou || !current || isVideo) {
      return;
    }
    const timer = window.setTimeout(advance, rotationMs);
    return () => window.clearTimeout(timer);
  }, [showThankYou, current?.id, isVideo, rotationMs, playlist.length]);

  useEffect(() => {
    if (!isVideo || !videoRef.current) {
      return;
    }
    const el = videoRef.current;
    el.currentTime = 0;
    void el.play().catch(() => undefined);
  }, [current?.id, isVideo]);

  if (showThankYou) {
    return <>{thankYouNode}</>;
  }

  if (!settings?.enabled || playlist.length === 0 || !current) {
    return <>{welcomeNode}</>;
  }

  return (
    <div
      className="flex-1 min-h-0 flex items-center justify-center bg-neutral-950 rounded-xl overflow-hidden"
      data-testid="customer-display-idle-media"
    >
      {isVideo ? (
        <video
          key={current.id}
          ref={videoRef}
          src={current.url}
          className="w-full h-full object-contain"
          playsInline
          autoPlay
          muted
          onEnded={advance}
        />
      ) : (
        <img
          key={current.id}
          src={current.url}
          alt={current.name}
          className="w-full h-full object-contain"
        />
      )}
    </div>
  );
};
