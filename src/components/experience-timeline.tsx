"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useSiteConfig, type ExperienceItem } from "@/lib/site-store";
import { getPublishedExperience } from "@/lib/content/selectors";
import { InstitutionLogo } from "@/components/institution-logo";
import {
  resolveCommunityBrand,
  getCommunityShortLabel,
  type CommunityLink,
} from "@/lib/community-brands";
import { lockBodyScroll } from "@/lib/scroll-lock";
import {
  Briefcase,
  MapPin,
  Calendar,
  ExternalLink,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  X,
  Quote,
  CheckCircle2,
  Award,
} from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

function getTypeLabel(type: string | undefined, isEn: boolean): string {
  switch ((type || "").toLowerCase()) {
    case "organization":
      return isEn ? "Organization" : "Organisasi";
    case "community":
      return isEn ? "Community" : "Komunitas";
    case "work":
      return isEn ? "Work" : "Pekerjaan";
    case "freelance":
      return "Freelance";
    case "volunteer":
      return isEn ? "Volunteer" : "Relawan";
    default:
      return type || (isEn ? "Organization" : "Organisasi");
  }
}

function buildResolvedLinks(
  item: ExperienceItem,
  brandLinks: CommunityLink[],
  isEn: boolean
): Array<{ label: string; url: string }> {
  const seen = new Set<string>();
  const result: Array<{ label: string; url: string }> = [];

  const pushUnique = (label: string, rawUrl?: string) => {
    const clean = (rawUrl || "").trim();
    if (!clean || !/^https?:\/\//i.test(clean)) return;
    const normalized = clean.replace(/\/+$/, "").toLowerCase();
    if (seen.has(normalized)) return;
    seen.add(normalized);
    result.push({ label, url: clean });
  };

  for (const link of brandLinks) {
    pushUnique(isEn ? link.labelEn : link.labelId, link.url);
  }
  if (item.orgUrl) {
    pushUnique(isEn ? "Official Website" : "Tautan Resmi", item.orgUrl);
  }

  return result;
}

export function ExperienceTimeline() {
  const { t, i18n } = useTranslation();
  const isEn = (i18n.language || "id").startsWith("en");
  const locale = isEn ? "en" : "id";
  const config = useSiteConfig();

  const items = useMemo(
    () => getPublishedExperience(config, locale),
    [config, locale]
  );

  // Hitung berapa banyak posisi terkait untuk institusi yang sama (orgGroup / org)
  const orgCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      const key = (item.orgGroup || item.org || "").trim().toLowerCase();
      if (key) map.set(key, (map.get(key) || 0) + 1);
    }
    return map;
  }, [items]);

  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const selectedIndexRef = useRef<number | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const canScrollLeftRef = useRef(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const canScrollRightRef = useRef(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === "undefined") return false;
    return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  });

  const timelineRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const maxScrollRef = useRef(0);
  const manualOverrideUntilRef = useRef(0);
  const programmaticScrollUntilRef = useRef(0);
  const scrollRafRef = useRef<number | null>(null);

  const commitScrollBounds = useCallback((left: boolean, right: boolean) => {
    if (canScrollLeftRef.current !== left) {
      canScrollLeftRef.current = left;
      setCanScrollLeft(left);
    }
    if (canScrollRightRef.current !== right) {
      canScrollRightRef.current = right;
      setCanScrollRight(right);
    }
  }, []);

  useEffect(() => {
    selectedIndexRef.current = selectedIndex;
  }, [selectedIndex]);

  const commitActiveIndex = useCallback((idx: number) => {
    if (activeIndexRef.current !== idx) {
      activeIndexRef.current = idx;
      setActiveIndex(idx);
    }
  }, []);

  const syncScrollIndicators = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    maxScrollRef.current = maxScroll;
    const left = container.scrollLeft;
    commitScrollBounds(left > 6, maxScroll - left > 6);
  }, [commitScrollBounds]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const listener = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
      if (e.matches && progressBarRef.current) {
        progressBarRef.current.style.transform = "scaleX(1)";
      }
    };
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, []);

  // Safe parallax horizontal scrub: finishes completely while the timeline header
  // is still comfortably below the 64px sticky navbar (never covered or clipped).
  useEffect(() => {
    const timeline = timelineRef.current;
    const container = containerRef.current;
    if (!timeline || !container || items.length === 0) return;

    syncScrollIndicators();

    if (prefersReducedMotion) {
      if (progressBarRef.current) progressBarRef.current.style.transform = "scaleX(1)";
      return;
    }

    const updateBounds = () => {
      syncScrollIndicators();
    };

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateBounds) : null;
    ro?.observe(container);

    const ctx = gsap.context(() => {
      let lastAppliedLeft = -1;
      ScrollTrigger.create({
        trigger: timeline,
        start: () => `top ${Math.round(window.innerHeight * 0.85)}px`,
        end: () => `top ${Math.max(116, Math.round(window.innerHeight * 0.16))}px`,
        scrub: 0.7,
        invalidateOnRefresh: true,
        onRefresh: updateBounds,
        onUpdate: (self) => {
          if (selectedIndexRef.current !== null) return;
          if (performance.now() < manualOverrideUntilRef.current) return;

          const p = self.progress;
          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleX(${p})`;
          }

          const activeIdx = Math.min(
            items.length - 1,
            Math.max(0, Math.round(p * (items.length - 1)))
          );
          commitActiveIndex(activeIdx);

          const maxScroll = maxScrollRef.current;
          if (maxScroll > 0) {
            const targetLeft = maxScroll * p;
            if (Math.abs(targetLeft - lastAppliedLeft) >= 1) {
              lastAppliedLeft = targetLeft;
              programmaticScrollUntilRef.current = performance.now() + 80;
              container.scrollLeft = targetLeft;
              commitScrollBounds(targetLeft > 6, maxScroll - targetLeft > 6);
            }
          }
        },
      });
    }, timelineRef);

    return () => {
      ro?.disconnect();
      ctx.revert();
    };
  }, [items.length, prefersReducedMotion, commitActiveIndex, syncScrollIndicators]);

  // Body scroll lock & keyboard navigation while Pop-Up Modal is open
  useEffect(() => {
    if (selectedIndex === null) return;
    const unlock = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedIndex(null);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev === null ? null : Math.max(0, prev - 1)));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev === null ? null : Math.min(items.length - 1, prev + 1)
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      unlock();
    };
  }, [selectedIndex, items.length]);

  // Cleanup rAF on unmount
  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  // Click on milestone node or Prev/Next arrows to center card smoothly
  const scrollToIndex = useCallback(
    (index: number) => {
      const clamped = Math.min(items.length - 1, Math.max(0, index));
      const card = cardRefs.current[clamped];
      const container = containerRef.current;
      if (!card || !container) return;

      manualOverrideUntilRef.current = performance.now() + 2800;
      const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
      const targetLeft = Math.min(
        maxScroll,
        Math.max(0, card.offsetLeft - container.clientWidth / 2 + card.clientWidth / 2)
      );
      container.scrollTo({
        left: targetLeft,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
      commitActiveIndex(clamped);
      if (progressBarRef.current && items.length > 1) {
        progressBarRef.current.style.transform = `scaleX(${clamped / (items.length - 1)})`;
      }
    },
    [items.length, prefersReducedMotion, commitActiveIndex]
  );

  const markManualOverride = useCallback(() => {
    manualOverrideUntilRef.current = performance.now() + 2400;
  }, []);

  const handleTrackScroll = useCallback(() => {
    // Skip redundant layout reads when scrollLeft was just written by GSAP ScrollTrigger
    if (performance.now() < programmaticScrollUntilRef.current) return;
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const container = containerRef.current;
      if (!container) return;
      const maxScroll = maxScrollRef.current || Math.max(0, container.scrollWidth - container.clientWidth);
      const left = container.scrollLeft;
      commitScrollBounds(left > 6, maxScroll - left > 6);

      if (performance.now() < manualOverrideUntilRef.current && maxScroll > 0 && items.length > 1) {
        const ratio = Math.min(1, Math.max(0, left / maxScroll));
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${ratio})`;
        }
        const idx = Math.min(items.length - 1, Math.max(0, Math.round(ratio * (items.length - 1))));
        commitActiveIndex(idx);
      }
    });
  }, [items.length, commitActiveIndex, commitScrollBounds]);

  const handleTrackWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        markManualOverride();
      }
    },
    [markManualOverride]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (activeIndex > 0) scrollToIndex(activeIndex - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (activeIndex < items.length - 1) scrollToIndex(activeIndex + 1);
      }
    },
    [activeIndex, items.length, scrollToIndex]
  );

  const openModal = useCallback(
    (idx: number) => {
      setSelectedIndex(idx);
      scrollToIndex(idx);
    },
    [scrollToIndex]
  );

  if (!items || items.length === 0) {
    return (
      <div className="rounded-2xl border border-line/70 bg-white/60 p-8 text-center dark:border-line/40 dark:bg-[#111422]/60">
        <p className="text-sm font-medium text-muted">
          {t("about.experienceEmpty", "Belum ada riwayat pengalaman yang ditampilkan.")}
        </p>
      </div>
    );
  }

  const activeModalItem =
    selectedIndex !== null ? items[selectedIndex] ?? null : null;
  const activeModalBrand = activeModalItem
    ? resolveCommunityBrand(activeModalItem.org)
    : null;
  const activeModalLogo =
    activeModalItem?.logo || activeModalBrand?.logo || undefined;
  const activeModalLinks = activeModalItem
    ? buildResolvedLinks(activeModalItem, activeModalBrand?.links || [], isEn)
    : [];

  return (
    <div
      ref={timelineRef}
      className="relative z-[3] w-full scroll-mt-28 pt-1 sm:pt-2"
      aria-label={isEn ? "Organization & Career Activity" : "Aktivitas Organisasi & Karir"}
    >
      {/* Top Header: Title + Active Counter + Prev/Next Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-8 items-center justify-center rounded-xl bg-brand/10 text-brand dark:bg-blue-500/15 dark:text-blue-400">
            <Briefcase className="size-4" />
          </span>
          <div>
            <h3 className="font-display text-sm sm:text-base font-bold text-ink leading-tight">
              {t("about.experienceTitle", "Aktivitas Organisasi & Karir")}
            </h3>
            <p className="text-[11px] text-muted">
              {isEn
                ? "Click any card for full community details"
                : "Klik kartu untuk melihat detail & tautan komunitas"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold tabular-nums text-muted px-2">
            {activeIndex + 1} / {items.length}
          </span>
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex - 1)}
            disabled={activeIndex <= 0}
            aria-label={isEn ? "Previous organization" : "Organisasi sebelumnya"}
            className="inline-flex size-9 items-center justify-center rounded-xl border border-line/80 bg-white text-ink transition-all hover:border-brand/50 hover:text-brand active:scale-95 disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:border-line/60 dark:bg-[#111422] dark:text-slate-200 dark:hover:border-blue-400/60 dark:hover:text-blue-400"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex + 1)}
            disabled={activeIndex >= items.length - 1}
            aria-label={isEn ? "Next organization" : "Organisasi berikutnya"}
            className="inline-flex size-9 items-center justify-center rounded-xl border border-line/80 bg-white text-ink transition-all hover:border-brand/50 hover:text-brand active:scale-95 disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:border-line/60 dark:bg-[#111422] dark:text-slate-200 dark:hover:border-blue-400/60 dark:hover:text-blue-400"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      {/* INTERACTIVE LOGO MILESTONE STEPPER */}
      <div className="relative w-full py-2 mb-5 select-none">
        {/* Background Track Line */}
        <div
          className="absolute left-4 right-4 sm:left-8 sm:right-8 top-[22px] sm:top-[24px] h-[3px] bg-line/70 dark:bg-line/40 rounded-full"
          aria-hidden="true"
        />
        {/* Animated Progress Line (direct DOM update via ref — 0 React re-renders) */}
        <div
          className="absolute left-4 right-4 sm:left-8 sm:right-8 top-[22px] sm:top-[24px] h-[3px] overflow-hidden rounded-full"
          aria-hidden="true"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full bg-gradient-to-r from-brand via-blue-500 to-sky-400 rounded-full origin-left"
            style={{
              transform: prefersReducedMotion ? "scaleX(1)" : "scaleX(0)",
            }}
          />
        </div>

        {/* Community Logo Milestone Nodes */}
        <div className="relative flex justify-between items-start w-full z-10 px-1 sm:px-4">
          {items.map((item, idx) => {
            const isActive = idx === activeIndex;
            const brand = resolveCommunityBrand(item.org);
            const logoSrc = item.logo || brand?.logo;
            const shortLabel = getCommunityShortLabel(item.org);
            const roleText = isEn && item.roleEn ? item.roleEn : item.role;

            return (
              <button
                key={item.id || `${item.org}-${idx}`}
                type="button"
                onClick={() => scrollToIndex(idx)}
                aria-label={`${item.org} — ${roleText}`}
                aria-pressed={isActive}
                className="group flex flex-col items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xl px-1 py-0.5 transition-transform duration-200"
              >
                <span
                  className={`relative flex size-9 sm:size-10 items-center justify-center overflow-hidden rounded-full border-2 bg-white p-1 transition-all duration-300 dark:bg-white/95 ${
                    isActive
                      ? "border-brand scale-110 shadow-md shadow-brand/25 ring-4 ring-brand/15 dark:border-blue-400 dark:ring-blue-400/20"
                      : "border-slate-200/90 opacity-85 hover:opacity-100 hover:scale-105 hover:border-brand/50 dark:border-slate-700"
                  }`}
                >
                  {logoSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={logoSrc}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="font-mono text-[10px] font-bold text-ink">
                      {shortLabel.slice(0, 3).toUpperCase()}
                    </span>
                  )}
                </span>
                <span
                  className={`mt-2 font-mono text-[10px] sm:text-xs font-semibold tracking-tight transition-colors duration-200 truncate max-w-[66px] sm:max-w-[110px] text-center ${
                    isActive
                      ? "text-brand font-bold dark:text-blue-400"
                      : "text-muted group-hover:text-ink"
                  }`}
                >
                  {shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* HORIZONTAL CAROUSEL OF LIVELY INTERACTIVE CARDS (with smooth edge fades) */}
      <div className="relative">
        {/* Left Edge Fade */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-8 sm:w-12 bg-gradient-to-r from-page to-transparent transition-opacity duration-200 ${
            canScrollLeft ? "opacity-100" : "opacity-0"
          }`}
        />
        {/* Right Edge Fade */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-8 sm:w-12 bg-gradient-to-l from-page to-transparent transition-opacity duration-200 ${
            canScrollRight ? "opacity-100" : "opacity-0"
          }`}
        />

        <div
          ref={containerRef}
          onScroll={handleTrackScroll}
          onKeyDown={handleKeyDown}
          onWheel={handleTrackWheel}
          onPointerDown={markManualOverride}
          onTouchStart={markManualOverride}
          tabIndex={0}
          role="region"
          aria-label={isEn ? "Organization and Career List" : "Daftar Pengalaman Karir & Organisasi"}
          className="flex gap-4 sm:gap-5 overflow-x-auto pt-2 pb-5 px-1 sm:px-2 scroll-px-2 no-scrollbar focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-2xl"
          style={{ scrollbarWidth: "none" }}
        >
          {items.map((item: ExperienceItem, idx: number) => {
            const isActive = idx === activeIndex;
            const brand = resolveCommunityBrand(item.org);
            const logoSrc = item.logo || brand?.logo;
            const groupKey = (item.orgGroup || item.org || "").trim().toLowerCase();
            const groupCount = groupKey ? orgCounts.get(groupKey) || 1 : 1;
            const roleText = isEn && item.roleEn ? item.roleEn : item.role;
            const descText = isEn && item.descEn ? item.descEn : item.desc;
            const accentGradient = brand
              ? `linear-gradient(90deg, ${brand.accentFrom}, ${brand.accentTo})`
              : "linear-gradient(90deg, #2563EB, #38BDF8)";

            return (
              <div
                key={item.id || `${item.org}-${idx}`}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                role="button"
                tabIndex={0}
                onClick={() => openModal(idx)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openModal(idx);
                  }
                }}
                aria-label={`${roleText} — ${item.org}. ${isEn ? "Click for details" : "Klik untuk detail"}`}
                className={`group/card relative flex flex-col justify-between shrink-0 w-[84vw] sm:w-[330px] md:w-[360px] overflow-hidden rounded-2xl border bg-white p-4 sm:p-5 text-left cursor-pointer transition-all duration-250 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 dark:bg-[#111422] ${
                  isActive
                    ? "border-brand/80 shadow-md shadow-brand/10 dark:border-blue-500/80 dark:shadow-blue-500/10"
                    : "border-line/80 shadow-2xs hover:border-brand/50 dark:border-line/50 dark:hover:border-blue-400/50"
                }`}
              >
                {/* Brand Top Accent Strip */}
                <div
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-[3px] transition-opacity duration-300 ${
                    isActive ? "opacity-100" : "opacity-45 group-hover/card:opacity-100"
                  }`}
                  style={{ backgroundImage: accentGradient }}
                />

                <div>
                  {/* Logo + Role + Org Name */}
                  <div className="flex items-start gap-3.5 pt-1">
                    <InstitutionLogo
                      src={logoSrc}
                      name={item.org}
                      fallbackCode="ORG"
                      size="md"
                      className="rounded-xl shadow-2xs transition-transform duration-300 group-hover/card:scale-105"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-display text-sm sm:text-base font-bold text-ink tracking-tight leading-snug group-hover/card:text-brand dark:group-hover/card:text-blue-400 transition-colors">
                          {roleText}
                        </h4>
                        {item.current && (
                          <span
                            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300"
                            title={isEn ? "Currently active" : "Aktif saat ini"}
                          >
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            <span>{isEn ? "Active" : "Aktif"}</span>
                          </span>
                        )}
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <p className="text-xs font-semibold text-brand dark:text-blue-400 leading-snug">
                          {item.org}
                        </p>
                        {groupCount > 1 && (
                          <span className="rounded bg-brand/10 px-1.5 py-0.5 text-[10px] font-medium text-brand dark:bg-blue-500/15 dark:text-blue-400">
                            {groupCount} {isEn ? "roles" : "peran"}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Period + Place + Category */}
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium text-muted">
                    <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                      <Calendar className="size-3 text-muted/75" />
                      <span>{item.period}</span>
                    </span>
                    {item.place && (
                      <span className="inline-flex items-center gap-1 text-[11px]">
                        <MapPin className="size-3 text-muted/75" />
                        <span>{item.place}</span>
                      </span>
                    )}
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                        brand
                          ? `${brand.badgeBgClass} ${brand.badgeTextClass}`
                          : "border border-line/70 text-muted"
                      }`}
                    >
                      {getTypeLabel(item.type, isEn)}
                    </span>
                  </div>

                  {/* Short Preview Description */}
                  <p className="mt-3 text-xs leading-relaxed text-body line-clamp-3">
                    {descText}
                  </p>
                </div>

                {/* Interactive Footer Cue */}
                <div className="mt-4 pt-3 border-t border-line/60 dark:border-line/40 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand dark:text-blue-400">
                    <span>{isEn ? "View community details" : "Lihat detail komunitas"}</span>
                    <ArrowUpRight className="size-3.5 transition-transform duration-200 group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5" />
                  </span>
                  {item.orgUrl && (
                    <a
                      href={item.orgUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`${isEn ? "Open website" : "Buka situs"} ${item.org}`}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-muted transition-colors hover:bg-brand/10 hover:text-brand dark:hover:bg-blue-500/15 dark:hover:text-blue-300"
                    >
                      <ExternalLink className="size-3" />
                      <span>{isEn ? "Link" : "Tautan"}</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
          <div className="w-2 shrink-0" aria-hidden="true" />
        </div>
      </div>

      {/* COMMUNITY DETAIL POP-UP MODAL (Portaled to document.body) */}
      {activeModalItem &&
        selectedIndex !== null &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="exp-modal-title"
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
          >
            {/* Backdrop */}
            <div
              onClick={() => setSelectedIndex(null)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
              aria-hidden="true"
            />

            {/* Dialog Card */}
            <div className="relative z-10 w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden rounded-2xl border border-line/80 bg-white shadow-2xl dark:border-line/50 dark:bg-[#111422]">
              {/* Top Brand Gradient Strip */}
              <div
                aria-hidden="true"
                className="h-1.5 w-full shrink-0"
                style={{
                  backgroundImage: activeModalBrand
                    ? `linear-gradient(90deg, ${activeModalBrand.accentFrom}, ${activeModalBrand.accentTo})`
                    : "linear-gradient(90deg, #2563EB, #38BDF8)",
                }}
              />

              {/* Modal Header */}
              <div className="flex items-start gap-4 border-b border-line/60 px-5 py-4 sm:px-6 sm:py-5 dark:border-line/40">
                <div className="flex size-14 sm:size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-line/70 bg-white p-2 shadow-xs dark:border-white/15 dark:bg-white/95">
                  {activeModalLogo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={activeModalLogo}
                      alt={`Logo ${activeModalItem.org}`}
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <span className="font-mono text-sm font-bold text-ink">
                      {getCommunityShortLabel(activeModalItem.org).slice(0, 3).toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        activeModalBrand
                          ? `${activeModalBrand.badgeBgClass} ${activeModalBrand.badgeTextClass}`
                          : "bg-brand/10 text-brand dark:bg-blue-500/15 dark:text-blue-300"
                      }`}
                    >
                      {getTypeLabel(activeModalItem.type, isEn)}
                    </span>
                    {activeModalItem.current && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                        <span className="size-1.5 rounded-full bg-emerald-500" />
                        <span>{isEn ? "Active Member" : "Aktif"}</span>
                      </span>
                    )}
                  </div>

                  <h4
                    id="exp-modal-title"
                    className="mt-1.5 font-display text-lg sm:text-xl font-bold text-ink leading-snug"
                  >
                    {isEn && activeModalItem.roleEn
                      ? activeModalItem.roleEn
                      : activeModalItem.role}
                  </h4>
                  <p className="mt-0.5 text-sm font-semibold text-brand dark:text-blue-400">
                    {activeModalItem.org}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  aria-label={isEn ? "Close modal" : "Tutup pop-up"}
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-line/70 text-muted transition-colors hover:border-brand/40 hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:border-line/50 dark:hover:bg-slate-800/70 dark:hover:text-white"
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* Modal Scrollable Content */}
              <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5 space-y-5">
                {/* Meta row */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <Calendar className="size-3.5 text-brand/80 dark:text-blue-400" />
                    <span>{activeModalItem.period}</span>
                  </span>
                  {activeModalItem.place && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3.5 text-brand/80 dark:text-blue-400" />
                      <span>{activeModalItem.place}</span>
                    </span>
                  )}
                </div>

                {/* Full Description */}
                <div>
                  <h5 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                    {isEn ? "About & Contribution" : "Tentang & Peran"}
                  </h5>
                  <p className="text-sm leading-relaxed text-body">
                    {isEn && activeModalItem.descEn
                      ? activeModalItem.descEn
                      : activeModalItem.desc}
                  </p>
                </div>

                {/* Community Motto (e.g. EECOM) */}
                {activeModalBrand?.motto && (
                  <div className="flex items-center gap-2.5 rounded-xl border border-brand/20 bg-brand/5 px-4 py-3 dark:border-blue-400/20 dark:bg-blue-500/10">
                    <Quote className="size-4 shrink-0 text-brand dark:text-blue-400" />
                    <p className="text-xs sm:text-sm font-semibold italic text-ink">
                      &ldquo;{activeModalBrand.motto}&rdquo;
                    </p>
                  </div>
                )}

                {/* Responsibilities */}
                {activeModalItem.responsibilities &&
                  activeModalItem.responsibilities.length > 0 && (
                    <div>
                      <h5 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                        {isEn ? "Responsibilities" : "Tanggung Jawab"}
                      </h5>
                      <ul className="space-y-1.5">
                        {activeModalItem.responsibilities.map((r, rIdx) => (
                          <li
                            key={rIdx}
                            className="flex items-start gap-2 text-xs sm:text-sm text-body"
                          >
                            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-brand dark:text-blue-400" />
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                {/* Achievements */}
                {activeModalItem.achievements &&
                  activeModalItem.achievements.length > 0 && (
                    <div>
                      <h5 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                        {isEn ? "Key Impact" : "Pencapaian"}
                      </h5>
                      <ul className="space-y-1.5">
                        {activeModalItem.achievements.map((a, aIdx) => (
                          <li
                            key={aIdx}
                            className="flex items-start gap-2 text-xs sm:text-sm text-body"
                          >
                            <Award className="mt-0.5 size-3.5 shrink-0 text-amber-500" />
                            <span>{a}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                {/* Attached Media */}
                {activeModalItem.media && activeModalItem.media.length > 0 && (
                  <div>
                    <h5 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                      {isEn ? "Attachments" : "Lampiran"}
                    </h5>
                    <div className="flex flex-wrap gap-2">
                      {activeModalItem.media.map((m, mIdx) => (
                        <a
                          key={mIdx}
                          href={m.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-line/80 px-3 py-1.5 text-xs font-semibold text-brand transition-colors hover:border-brand/50 hover:bg-brand/5 dark:border-line/50 dark:text-blue-400 dark:hover:bg-blue-500/10"
                        >
                          <span>{m.caption || `${isEn ? "Attachment" : "Lampiran"} #${mIdx + 1}`}</span>
                          <ArrowUpRight className="size-3.5" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Official Community Links */}
                {activeModalLinks.length > 0 && (
                  <div>
                    <h5 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                      {isEn ? "Official Links" : "Tautan Resmi Komunitas"}
                    </h5>
                    <div className="flex flex-wrap gap-2">
                      {activeModalLinks.map((lnk) => (
                        <a
                          key={lnk.url}
                          href={lnk.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-line/80 bg-surface/60 px-3.5 py-2 text-xs font-semibold text-ink transition-all hover:border-brand/50 hover:bg-brand/5 hover:text-brand dark:border-line/50 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:border-blue-400/60 dark:hover:text-blue-300"
                        >
                          <span>{lnk.label}</span>
                          <ArrowUpRight className="size-3.5 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer: Prev / Counter / Next */}
              <div className="flex items-center justify-between gap-3 border-t border-line/60 bg-surface/40 px-5 py-3.5 sm:px-6 dark:border-line/40 dark:bg-slate-900/40">
                <button
                  type="button"
                  onClick={() => {
                    const prev = Math.max(0, selectedIndex - 1);
                    setSelectedIndex(prev);
                    scrollToIndex(prev);
                  }}
                  disabled={selectedIndex <= 0}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-line/80 bg-white px-3 py-1.5 text-xs font-semibold text-ink transition-all hover:border-brand/50 hover:text-brand disabled:opacity-40 disabled:pointer-events-none dark:border-line/50 dark:bg-[#111422] dark:text-slate-200"
                >
                  <ChevronLeft className="size-3.5" />
                  <span>{isEn ? "Previous" : "Sebelumnya"}</span>
                </button>

                <span className="font-mono text-xs font-semibold tabular-nums text-muted">
                  {selectedIndex + 1} / {items.length}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    const next = Math.min(items.length - 1, selectedIndex + 1);
                    setSelectedIndex(next);
                    scrollToIndex(next);
                  }}
                  disabled={selectedIndex >= items.length - 1}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-line/80 bg-white px-3 py-1.5 text-xs font-semibold text-ink transition-all hover:border-brand/50 hover:text-brand disabled:opacity-40 disabled:pointer-events-none dark:border-line/50 dark:bg-[#111422] dark:text-slate-200"
                >
                  <span>{isEn ? "Next" : "Berikutnya"}</span>
                  <ChevronRight className="size-3.5" />
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
