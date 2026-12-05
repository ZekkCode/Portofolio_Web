"use client";

import { useEffect, useState } from "react";

// Persists across client-side App Router navigations (e.g. /projects -> / or /cv -> /),
// while resetting naturally on first visit or hard browser refresh (F5).
let hasBootedOnce = false;

/**
 * Smart GPU-only initial loading curtain for the Home page.
 * Shows only on initial page load / hard refresh to smooth over hydration + font settle,
 * skips instantaneously on subsequent client-side returns, and unmounts completely (0 residual DOM nodes).
 */
export function InitialLoader() {
  const [phase, setPhase] = useState<"visible" | "fading" | "gone">(() =>
    hasBootedOnce ? "gone" : "visible"
  );

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (hasBootedOnce || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      hasBootedOnce = true;
      setPhase("gone");
      return;
    }

    let cancelled = false;
    let raf1 = 0;
    let raf2 = 0;
    let minTimer: ReturnType<typeof setTimeout> | null = null;
    let fadeTimer: ReturnType<typeof setTimeout> | null = null;
    const mountedAt = performance.now();
    const MIN_VISIBLE_MS = 240;
    const MAX_WAIT_MS = 750;

    const beginFade = () => {
      if (cancelled) return;
      cancelled = true;
      hasBootedOnce = true;
      setPhase("fading");
      fadeTimer = setTimeout(() => {
        setPhase("gone");
      }, 240);
    };

    const scheduleAfterSettle = () => {
      if (cancelled) return;
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          if (cancelled) return;
          const elapsed = performance.now() - mountedAt;
          const remaining = Math.max(0, MIN_VISIBLE_MS - elapsed);
          if (remaining === 0) {
            beginFade();
          } else {
            minTimer = setTimeout(beginFade, remaining);
          }
        });
      });
    };

    const failsafeTimer = setTimeout(beginFade, MAX_WAIT_MS);

    const fontReady = document.fonts?.ready
      ? Promise.race([
          document.fonts.ready.catch(() => undefined),
          new Promise<void>((resolve) => setTimeout(resolve, 300)),
        ])
      : Promise.resolve();

    const docReady =
      document.readyState === "complete"
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            window.addEventListener("load", () => resolve(), { once: true });
            setTimeout(resolve, 400);
          });

    Promise.all([fontReady, docReady]).then(() => {
      scheduleAfterSettle();
    });

    return () => {
      cancelled = true;
      clearTimeout(failsafeTimer);
      if (minTimer) clearTimeout(minTimer);
      if (fadeTimer) clearTimeout(fadeTimer);
      if (raf1) cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, []);

  if (phase === "gone") return null;

  const isFading = phase === "fading";

  return (
    <div
      data-initial-loader={phase}
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--bg-page)] transition-opacity duration-240 ease-out ${
        isFading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div
        className={`flex flex-col items-center gap-4 transition-transform duration-240 ease-out ${
          isFading ? "scale-[0.97]" : "scale-100"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-ink">
            ZakariaMP
          </span>
          <span className="text-sm text-slate-300 dark:text-slate-700">|</span>
          <span className="font-display text-sm sm:text-base font-medium text-muted">
            Portfolio Website
          </span>
        </div>

        <div className="relative h-[3px] w-44 sm:w-52 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800/90">
          <div className="initial-loader-bar h-full w-full origin-left rounded-full bg-brand dark:bg-blue-500" />
        </div>
      </div>
    </div>
  );
}
