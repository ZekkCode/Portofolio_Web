"use client";

import { useEffect, useMemo, useRef } from "react";
import { ReactLenis, useLenis, type LenisRef } from "lenis/react";
import { useAdaptivePerformance } from "@/lib/device-performance";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

function ScrollTriggerBridge() {
  const lenis = useLenis();

  // 1. Sinkronisasi Lenis scroll event dengan ScrollTrigger.update
  useLenis((instance) => {
    if (typeof window !== "undefined") {
      (window as unknown as { __zekkLenisScroll?: number }).__zekkLenisScroll = instance.scroll;
    }
    ScrollTrigger.update();
  });

  // 2. Navigasi Anchor (#cv, #proyek, dll) & Browser Back/Forward history
  useEffect(() => {
    if (!lenis || typeof window === "undefined") return;

    // Gulir langsung ke target anchor bila halaman dibuka dengan hash
    const initialHash = window.location.hash;
    if (initialHash) {
      const scrollToHash = (immediate = true) => {
        const targetEl = document.querySelector(initialHash);
        if (targetEl) {
          const header = document.querySelector("header");
          const headerHeight = header ? header.getBoundingClientRect().height : 64;
          const offset = -(headerHeight + 16);
          lenis.scrollTo(targetEl as HTMLElement, { offset, immediate });
        }
      };

      // 1. Initial attempt
      requestAnimationFrame(() => scrollToHash(true));

      // 2. Re-scroll when fonts are ready (prevents font load layout shift)
      if (document.fonts?.ready) {
        document.fonts.ready.then(() => {
          requestAnimationFrame(() => scrollToHash(true));
        }).catch(() => {});
      }

      // 3. Re-scroll on window load (when Three.js, images, and full layout settle)
      window.addEventListener("load", () => {
        requestAnimationFrame(() => scrollToHash(true));
      }, { once: true });
    }

    // Tangani navigasi mundur/maju di browser
    const handlePopState = () => {
      const currentHash = window.location.hash;
      if (currentHash) {
        const header = document.querySelector("header");
        const headerHeight = header ? header.getBoundingClientRect().height : 64;
        const offset = -(headerHeight + 16);
        lenis.scrollTo(currentHash, { offset });
      } else {
        lenis.scrollTo(0, { offset: 0 });
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [lenis]);

  // 3. Coalesced, loop-safe ScrollTrigger.refresh only on genuine layout changes
  useEffect(() => {
    if (typeof window === "undefined") return;

    ScrollTrigger.config({
      ignoreMobileResize: true,
      autoRefreshEvents: "visibilitychange,DOMContentLoaded,load",
    });

    let cancelled = false;
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    let refreshRaf = 0;
    let isRefreshing = false;
    let lastHeight = 0;
    let lastWidth = window.innerWidth;
    let lastWheelAt = 0;
    const initMeasureRaf = requestAnimationFrame(() => {
      if (!cancelled) {
        lastHeight = document.documentElement.scrollHeight;
        lastWidth = window.innerWidth;
      }
    });

    const markScrollActivity = () => {
      lastWheelAt = performance.now();
    };

    const runRefresh = () => {
      if (cancelled || isRefreshing) return;
      isRefreshing = true;
      try {
        ScrollTrigger.refresh();
      } finally {
        lastHeight = document.documentElement.scrollHeight;
        lastWidth = window.innerWidth;
        isRefreshing = false;
      }
    };

    const scheduleRefresh = (checkLayoutDelta = true) => {
      if (cancelled || isRefreshing) return;
      if (checkLayoutDelta) {
        const nextHeight = document.documentElement.scrollHeight;
        const nextWidth = window.innerWidth;
        if (Math.abs(nextHeight - lastHeight) < 80 && Math.abs(nextWidth - lastWidth) < 8) {
          return;
        }
      }
      if (resizeTimer) clearTimeout(resizeTimer);
      const elapsed = performance.now() - lastWheelAt;
      const delayMs = Math.max(420, Math.ceil(600 - elapsed));
      resizeTimer = setTimeout(() => {
        if (cancelled) return;
        if (performance.now() - lastWheelAt < 550) {
          scheduleRefresh(false);
          return;
        }
        if (refreshRaf) cancelAnimationFrame(refreshRaf);
        refreshRaf = requestAnimationFrame(runRefresh);
      }, delayMs);
    };

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => scheduleRefresh(true)).catch(() => {});
    }

    const onLoadRefresh = () => scheduleRefresh(true);
    const onResizeRefresh = () => scheduleRefresh(true);
    window.addEventListener("load", onLoadRefresh, { passive: true });
    window.addEventListener("resize", onResizeRefresh, { passive: true });
    window.addEventListener("wheel", markScrollActivity, { passive: true });
    window.addEventListener("touchmove", markScrollActivity, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && document.body) {
      let roInitialized = false;
      resizeObserver = new ResizeObserver(() => {
        if (!roInitialized) {
          roInitialized = true;
          lastHeight = document.documentElement.scrollHeight;
          lastWidth = window.innerWidth;
          return;
        }
        scheduleRefresh(true);
      });
      resizeObserver.observe(document.body);
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", onLoadRefresh);
      window.removeEventListener("resize", onResizeRefresh);
      window.removeEventListener("wheel", markScrollActivity);
      window.removeEventListener("touchmove", markScrollActivity);
      if (resizeTimer) clearTimeout(resizeTimer);
      if (refreshRaf) cancelAnimationFrame(refreshRaf);
      cancelAnimationFrame(initMeasureRaf);
      resizeObserver?.disconnect();
    };
  }, []);

  return null;
}

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<LenisRef>(null);
  const { prefersReducedMotion } = useAdaptivePerformance();

  const isNative = prefersReducedMotion;

  // Use native compositor-thread wheel/touch scrolling (60/120fps zero main-thread scroll jank)
  // while retaining Lenis exclusively for smooth programmatic anchor jumps (#cv, #proyek, ScrollToTop).
  const lenisOptions = useMemo(
    () => ({
      lerp: 0.1,
      smoothWheel: false,
      syncTouch: false,
      wheelMultiplier: 1,
      touchMultiplier: 1,
    }),
    []
  );

  // Demand-driven RAF Loop: wakes ONLY for programmatic anchor clicks / hash navigation,
  // never hijacking native wheel or touch scrolling.
  useEffect(() => {
    if (isNative || typeof window === "undefined") return;

    let attached = false;
    let sleepTimer: ReturnType<typeof setTimeout> | null = null;

    function update(time: number) {
      const instance = lenisRef.current?.lenis;
      if (!instance) return;
      instance.raf(time * 1000);
      if (!instance.isScrolling && attached) {
        attached = false;
        gsap.ticker.remove(update);
      }
    }

    const scheduleSleepCheck = () => {
      if (sleepTimer) clearTimeout(sleepTimer);
      sleepTimer = setTimeout(() => {
        const instance = lenisRef.current?.lenis;
        if (instance?.isScrolling) {
          scheduleSleepCheck();
          return;
        }
        if (attached) {
          attached = false;
          gsap.ticker.remove(update);
        }
      }, 1400);
    };

    const wakeTicker = () => {
      if (!attached) {
        attached = true;
        gsap.ticker.add(update);
      }
      scheduleSleepCheck();
    };

    const onDocumentClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('a[href^="#"], button[data-scroll-top], [data-lenis-scroll]')) {
        wakeTicker();
      }
    };

    if (window.location.hash) {
      wakeTicker();
    }

    window.addEventListener("hashchange", wakeTicker);
    window.addEventListener("popstate", wakeTicker);
    window.addEventListener("zekk:lenis-wake", wakeTicker);
    document.addEventListener("click", onDocumentClick, { capture: true, passive: true });

    return () => {
      if (sleepTimer) clearTimeout(sleepTimer);
      if (attached) gsap.ticker.remove(update);
      window.removeEventListener("hashchange", wakeTicker);
      window.removeEventListener("popstate", wakeTicker);
      window.removeEventListener("zekk:lenis-wake", wakeTicker);
      document.removeEventListener("click", onDocumentClick, true);
    };
  }, [isNative]);

  return (
    <ReactLenis
      ref={lenisRef}
      root
      autoRaf={false}
      options={lenisOptions}
    >
      <ScrollTriggerBridge />
      {children}
    </ReactLenis>
  );
}

export default SmoothScroll;
