"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import "@/lib/i18n";
import { BUDDY_CONFIG } from "@/lib/buddy/buddy-config";
import { BuddyAPI } from "@/lib/buddy/buddy-types";
import { useBuddyRoaming } from "@/hooks/use-buddy-roaming";
import { BuddySprite } from "@/components/buddy/buddy-sprite";
import { usePrefetchOnIntent } from "@/hooks/use-prefetch-on-intent";
import { useMounted } from "@/lib/use-mounted";
import "@/components/buddy/buddy.css";

const BuddyChat = dynamic(
  () => import("@/components/buddy/buddy-chat").then((m) => m.BuddyChat),
  { ssr: false }
);

export function BuddyClient() {
  const pathname = usePathname();
  const mounted = useMounted();
  const [isActivated, setIsActivated] = useState(false);
  const [isHidden, setIsHidden] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return localStorage.getItem(BUDDY_CONFIG.hiddenKey) === "true";
    } catch {
      return false;
    }
  });
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [lastReply, setLastReply] = useState<string>(
    "Halo! Mau aku antar ke seksi proyek, intip tech stack, atau buka berkas CV ATS Zekk?"
  );
  const [quickReplies, setQuickReplies] = useState<string[]>([]);
  const [actionLink, setActionLink] = useState<string | undefined>(undefined);
  const [actionLinkLabel, setActionLinkLabel] = useState<string | undefined>(undefined);

  const replyTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const triggerButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!mounted || isActivated || typeof window === "undefined") return;

    let originX: number | null = null;
    let originY: number | null = null;
    let deferTimer: ReturnType<typeof setTimeout> | null = null;
    let idleId: number | null = null;

    const activate = () => {
      cleanup();
      deferTimer = setTimeout(() => {
        const win = window as Window & {
          requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
          cancelIdleCallback?: (id: number) => void;
        };
        if (typeof win.requestIdleCallback === "function") {
          idleId = win.requestIdleCallback(() => setIsActivated(true), { timeout: 1200 });
        } else {
          setIsActivated(true);
        }
      }, 1150);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (originX === null || originY === null) {
        originX = e.clientX;
        originY = e.clientY;
        return;
      }
      if (Math.hypot(e.clientX - originX, e.clientY - originY) > 6) {
        activate();
      }
    };
    const onScroll = () => {
      if (window.scrollY > 24) activate();
    };
    const cleanup = () => {
      window.removeEventListener("pointerdown", activate);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("touchstart", activate);
      window.removeEventListener("wheel", activate);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", activate);
    };
    window.addEventListener("pointerdown", activate, { once: true, passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("touchstart", activate, { once: true, passive: true });
    window.addEventListener("wheel", activate, { once: true, passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", activate, { once: true, passive: true });

    return () => {
      cleanup();
      if (deferTimer) clearTimeout(deferTimer);
      if (idleId !== null) {
        const win = window as Window & { cancelIdleCallback?: (id: number) => void };
        win.cancelIdleCallback?.(idleId);
      }
    };
  }, [mounted, isActivated]);

  const isPaused = isChatOpen || !isActivated;

  const { domRef, state, deviceMode, isDocked, playAction, setState } =
    useBuddyRoaming({
      isPaused,
      isHidden: isHidden || !isActivated,
    });

  // Toggle chat or trigger greeting
  const handleSpriteClick = useCallback(() => {
    if (!isChatOpen) {
      playAction("greeting", 1800);
      setIsChatOpen(true);
    } else {
      setIsChatOpen(false);
    }
  }, [isChatOpen, playAction]);

  const { prefetch: prefetchChat } = usePrefetchOnIntent(
    () => import("@/components/buddy/buddy-chat"),
    { key: "buddy-chat" }
  );

  const handleSpriteHover = useCallback(() => {
    prefetchChat();
    if (!isChatOpen && state === "idle" && deviceMode === "desktop") {
      playAction("waiting", 1200);
    }
  }, [deviceMode, isChatOpen, playAction, state, prefetchChat]);

  // Send message to API
  const handleSendMessage = useCallback(
    async (message: string) => {
      setIsLoading(true);
      playAction("thinking", 4000);

      try {
        const res = await fetch("/api/buddy/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message }),
        });

        if (!res.ok) {
          throw new Error("Chat response not ok");
        }

        const data = await res.json();
        setLastReply(data.reply || "Ada yang bisa aku bantu lagi?");
        setQuickReplies(data.quickReplies || []);
        setActionLink(data.link);
        setActionLinkLabel(data.linkLabel);

        if (data.action === "success") {
          playAction("success", 2000);
        } else if (data.action === "greeting") {
          playAction("greeting", 1800);
        } else {
          setState("idle");
        }
      } catch {
        setLastReply("Maaf, koneksi ke server sedang sibuk. Coba lagi ya!");
        playAction("failed", 2000);
      } finally {
        setIsLoading(false);
      }
    },
    [playAction, setState]
  );

  // Hide companion
  const handleHide = useCallback(() => {
    setIsHidden(true);
    setIsChatOpen(false);
    try {
      localStorage.setItem(BUDDY_CONFIG.hiddenKey, "true");
    } catch {
      // ignore
    }
  }, []);

  // Restore companion
  const handleShow = useCallback(() => {
    setIsHidden(false);
    playAction("greeting", 1800);
    try {
      localStorage.removeItem(BUDDY_CONFIG.hiddenKey);
    } catch {
      // ignore
    }
  }, [playAction]);

  // Expose global window API for AgentPet compatibility
  useEffect(() => {
    if (typeof window === "undefined") return;

    const api: BuddyAPI = {
      setState,
      play: (act, opts) => playAction(act, opts?.durationMs),
      say: (text, opts) => {
        setIsActivated(true);
        setLastReply(text);
        setIsChatOpen(true);
        if (replyTimeoutRef.current) clearTimeout(replyTimeoutRef.current);
        if (opts?.ttl) {
          replyTimeoutRef.current = setTimeout(() => {
            setIsChatOpen(false);
          }, opts.ttl);
        }
      },
      hide: handleHide,
      show: () => {
        setIsActivated(true);
        handleShow();
      },
      toggle: () => {
        setIsActivated(true);
        if (isHidden) handleShow();
        else handleHide();
      },
      get hidden() {
        return isHidden;
      },
      get state() {
        return state;
      },
    };

    window.ZekkBuddy = api;
    window.AgentPet = api;

    return () => {
      delete window.ZekkBuddy;
      delete window.AgentPet;
      if (replyTimeoutRef.current) clearTimeout(replyTimeoutRef.current);
    };
  }, [handleHide, handleShow, isHidden, playAction, setState, state]);

  if (!mounted || !isActivated || pathname?.startsWith("/admin")) return null;

  // Minimized dock button when user chooses to hide Miss Minute
  if (isHidden) {
    return (
      <div className="fixed bottom-4 left-4 z-40 pointer-events-auto">
        <button
          type="button"
          onClick={handleShow}
          aria-label="Bangunkan Miss Minute"
          title="Bangunkan Miss Minute (ZekkTech Companion)"
          className="group flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-full border border-line/80 bg-white/95 px-3.5 py-2 shadow-md transition-all duration-300 hover:scale-105 hover:border-brand/40 hover:bg-white hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:border-line/60 dark:bg-[#111422]/95 dark:text-slate-300 dark:hover:bg-[#151928] dark:hover:text-blue-400 touch-manipulation"
        >
          <span className="text-base" aria-hidden="true">🕒</span>
          <span className="text-xs font-semibold text-ink group-hover:text-brand dark:group-hover:text-blue-400">
            Miss Minute
          </span>
        </button>
      </div>
    );
  }

  return (
    <div
      ref={domRef}
      className={`buddy-root pointer-events-none ${isChatOpen ? "!z-50" : ""} ${isDocked ? "opacity-90" : "opacity-100"}`}
      style={{
        transform: "translate3d(24px, 0, 0)",
      }}
    >
      <div className="relative">
        {/* Contextual Chat (Floating on Desktop, Non-intrusive on Mobile) */}
        <BuddyChat
          isOpen={isChatOpen}
          deviceMode={deviceMode}
          onClose={() => setIsChatOpen(false)}
          onMinimize={handleHide}
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          lastReply={lastReply}
          quickReplies={quickReplies}
          actionLink={actionLink}
          actionLinkLabel={actionLinkLabel}
          triggerRef={triggerButtonRef}
        />

        {/* Animated Sprite */}
        <BuddySprite
          ref={triggerButtonRef}
          state={state}
          deviceMode={deviceMode}
          onClick={handleSpriteClick}
          onHover={handleSpriteHover}
        />
      </div>
    </div>
  );
}

export default BuddyClient;
