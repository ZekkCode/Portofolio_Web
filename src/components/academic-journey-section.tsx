"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SectionTitle } from "@/components/section-title";
import { ScrollReveal } from "@/components/parallax";
import { InstitutionLogo } from "@/components/institution-logo";
import { useSiteConfig, type EducationItem } from "@/lib/site-store";
import { getPublishedEducation, getPublishedSectionMeta } from "@/lib/content/selectors";
import {
  MapPin,
  Calendar,
  BookOpen,
  FolderGit2,
  ArrowUpRight,
  ChevronDown,
  ExternalLink,
  Award,
} from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

function resolveAcademicLogos(edu: EducationItem): {
  institutionLogo?: string;
  programLogo?: string;
  shortLabel: string;
} {
  const key = `${edu.id || ""} ${edu.institution || ""} ${edu.program || ""}`.toLowerCase();
  if (key.includes("trunojoyo") || key.includes("utm")) {
    return {
      institutionLogo: edu.logo || "/images/academic/logo-utm.webp",
      programLogo: edu.programLogo || "/images/academic/logo-tif-utm.webp",
      shortLabel: "UTM",
    };
  }
  if (key.includes("jetis") || key.includes("smkn")) {
    return {
      institutionLogo: edu.logo || "/images/academic/logo-smkn-jetis.webp",
      programLogo: edu.programLogo || "/images/academic/logo-multimedia-smkn-1-jetis.webp",
      shortLabel: "SMKN 1 Jetis",
    };
  }
  return {
    institutionLogo: edu.logo || undefined,
    programLogo: edu.programLogo || undefined,
    shortLabel: edu.institution.split(" ")[0] || "EDU",
  };
}

export function AcademicJourneySection() {
  const { t, i18n } = useTranslation();
  const currentLang = (i18n.language || "id").startsWith("en") ? "en" : "id";
  const config = useSiteConfig();
  const sectionMeta = getPublishedSectionMeta(config, "journey", currentLang);

  // Published and visible education entries only (sorted chronologically ascending for left-to-right flow)
  const items: EducationItem[] = useMemo(() => {
    const list = getPublishedEducation(config, currentLang);
    return [...list].sort((a, b) => (a.startYear || 0) - (b.startYear || 0));
  }, [config, currentLang]);

  // Dynamic years range based on education start/end years and current year
  const { years, yearMilestones } = useMemo(() => {
    if (items.length === 0) {
      return { years: [] as number[], yearMilestones: {} as Record<number, EducationItem[]> };
    }
    const currentYear = new Date().getFullYear();
    const startYears = items.map((e) => e.timelineYear || e.startYear || currentYear);
    const endYears = items.map((e) =>
      typeof e.endYear === "number" ? e.endYear : currentYear
    );
    const min = Math.min(...startYears, currentYear - 3);
    const max = Math.max(...endYears, currentYear);
    const list: number[] = [];
    for (let y = min; y <= max; y++) {
      list.push(y);
    }

    // Map which years have milestone education entries
    const milestones: Record<number, EducationItem[]> = {};
    for (const item of items) {
      if (item.showInTimeline === false) continue;
      const y = item.timelineYear || item.startYear || currentYear;
      if (!milestones[y]) milestones[y] = [];
      milestones[y].push(item);
    }

    return { years: list, yearMilestones: milestones };
  }, [items]);

  // Track state
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === "undefined") return false;
    return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  });

  const sectionRef = useRef<HTMLElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const maxScrollRef = useRef(0);
  const manualOverrideUntilRef = useRef(0);

  const markManualOverride = useCallback(() => {
    manualOverrideUntilRef.current = performance.now() + 2000;
  }, []);

  const commitActiveIndex = useCallback((idx: number) => {
    if (activeIndexRef.current !== idx) {
      activeIndexRef.current = idx;
      setActiveIndex(idx);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const listener = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, []);

  // Parallax scroll: scrub horizontal timeline based on vertical page scroll without per-frame React re-renders
  useEffect(() => {
    const section = sectionRef.current;
    const container = scrollContainerRef.current;
    if (!section || !container) return;

    if (prefersReducedMotion) {
      if (progressBarRef.current) progressBarRef.current.style.transform = "scaleX(1)";
      return;
    }

    const updateBounds = () => {
      maxScrollRef.current = Math.max(0, container.scrollWidth - container.clientWidth);
    };

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateBounds) : null;
    ro?.observe(container);

    let ctx: gsap.Context | null = null;
    const rafId = requestAnimationFrame(() => {
      updateBounds();
      ctx = gsap.context(() => {
        let lastAppliedLeft = -1;
        ScrollTrigger.create({
          trigger: section,
          start: () => `top ${Math.round(window.innerHeight * 0.85)}px`,
          end: () => `top ${Math.max(116, Math.round(window.innerHeight * 0.16))}px`,
          scrub: 0.65,
          invalidateOnRefresh: true,
          onRefresh: updateBounds,
          onUpdate: (self) => {
            const p = self.progress;
            if (progressBarRef.current) {
              progressBarRef.current.style.transform = `scaleX(${p})`;
            }

            if (performance.now() < manualOverrideUntilRef.current) {
              return;
            }

            const activeIdx = Math.min(
              items.length - 1,
              Math.max(0, Math.floor(p * items.length + 0.15))
            );
            commitActiveIndex(activeIdx);

            const maxScroll = maxScrollRef.current;
            if (maxScroll > 0) {
              const targetLeft = maxScroll * p;
              if (Math.abs(targetLeft - lastAppliedLeft) >= 1) {
                lastAppliedLeft = targetLeft;
                container.scrollLeft = targetLeft;
              }
            }
          },
        });
      }, sectionRef);
    });

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      ctx?.revert();
    };
  }, [items.length, prefersReducedMotion, commitActiveIndex]);

  // Click on year jump
  const handleYearClick = useCallback(
    (year: number) => {
      const itemIndex = items.findIndex((e) => (e.timelineYear || e.startYear) === year);
      const container = scrollContainerRef.current;
      if (itemIndex !== -1) {
        manualOverrideUntilRef.current = performance.now() + 2600;
        commitActiveIndex(itemIndex);
        const card = cardRefs.current[itemIndex];
        if (card && container) {
          container.scrollTo({
            left: Math.max(0, card.offsetLeft - (container.clientWidth - card.offsetWidth) / 2),
            behavior: "smooth",
          });
        }
      }
    },
    [items, commitActiveIndex]
  );

  const toggleExpand = useCallback((id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const container = scrollContainerRef.current;
      if (!container) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        manualOverrideUntilRef.current = performance.now() + 2600;
        container.scrollBy({ left: -300, behavior: "smooth" });
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        manualOverrideUntilRef.current = performance.now() + 2600;
        container.scrollBy({ left: 300, behavior: "smooth" });
      }
    },
    []
  );

  const handleTrackWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        markManualOverride();
      }
    },
    [markManualOverride]
  );

  const activeEdu = items[activeIndex] || items[0];
  const activeYear = activeEdu?.timelineYear || activeEdu?.startYear || new Date().getFullYear();

  const headingTitle = sectionMeta.title || t("academic.title", "Jejak Akademik");
  const headingDesc =
    sectionMeta.desc ||
    t(
      "academic.desc",
      "Latar belakang pendidikan formal dan bidang keilmuan yang menjadi fondasi rekayasa digital."
    );

  return (
    <section
      ref={sectionRef}
      id="akademik"
      className="relative z-[2] mx-auto w-full max-w-5xl scroll-mt-24 px-5 py-14 sm:py-20 overflow-hidden"
      aria-label={headingTitle}
    >
      {/* Anchor aliases for friendly URL navigation */}
      <div id="academic" className="absolute top-0 -mt-24" aria-hidden="true" />
      <div id="pendidikan" className="absolute top-0 -mt-24" aria-hidden="true" />
      <div id="journey" className="absolute top-0 -mt-24" aria-hidden="true" />

      <ScrollReveal y={24}>
        <SectionTitle
          eyebrow={sectionMeta.eyebrow || undefined}
          title={headingTitle}
          desc={headingDesc}
        />
      </ScrollReveal>

      {items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-line/70 bg-white/60 p-8 text-center dark:border-line/40 dark:bg-[#111422]/60">
          <p className="text-sm font-medium text-muted">Belum ada riwayat pendidikan yang ditampilkan.</p>
        </div>
      ) : (
        <>
          {/* HORIZONTAL YEAR-BASED TIMELINE TRACK */}
          <div className="relative mt-8 sm:mt-10 mb-7 sm:mb-9 select-none">
        {/* Track Progress Line */}
        <div className="relative w-full py-4">
          {/* Background Track Line */}
          <div
            className="absolute left-3 right-3 sm:left-6 sm:right-6 top-[34px] sm:top-[36px] h-[3px] bg-line/75 dark:bg-line/40 rounded-full"
            aria-hidden="true"
          />
          {/* Scroll-Linked Fill Progress Line (scaleX from Left to Right via ref — 0 re-renders) */}
          <div
            className="absolute left-3 right-3 sm:left-6 sm:right-6 top-[34px] sm:top-[36px] h-[3px] overflow-hidden rounded-full"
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

          {/* Interactive Year Milestone Nodes */}
          <div className="relative flex justify-between items-start w-full z-10 px-1 sm:px-3">
            {years.map((year) => {
              const isMilestone = Boolean(yearMilestones[year]);
              const isActiveYear = activeYear === year;
              const eduMatch = yearMilestones[year]?.[0];
              const matchLogos = eduMatch ? resolveAcademicLogos(eduMatch) : null;

              return (
                <button
                  key={year}
                  type="button"
                  onClick={() => handleYearClick(year)}
                  aria-label={`${year}${
                    eduMatch ? ` — ${eduMatch.institution}` : ""
                  }`}
                  aria-pressed={isActiveYear}
                  className="group relative flex flex-col items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xl px-1 py-0.5 transition-transform duration-200"
                >
                  {/* Milestone Logo Medallion or Intermediate Year Dot */}
                  <div className="flex h-9 sm:h-10 items-center justify-center">
                    {isMilestone && matchLogos?.institutionLogo ? (
                      <span
                        className={`flex size-8 sm:size-9 items-center justify-center overflow-hidden rounded-full border-2 bg-white p-1 transition-all duration-300 dark:bg-white/95 ${
                          isActiveYear
                            ? "border-brand scale-115 shadow-md shadow-brand/25 ring-4 ring-brand/15 dark:border-blue-400 dark:ring-blue-400/20"
                            : "border-brand/60 hover:scale-105 hover:border-brand dark:border-blue-400/70"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={matchLogos.institutionLogo}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-contain"
                        />
                      </span>
                    ) : (
                      <div
                        className={`size-3 sm:size-3.5 rounded-full border-2 transition-all duration-300 ${
                          isActiveYear
                            ? "border-brand bg-brand shadow-sm shadow-brand/40 scale-125 dark:border-blue-400 dark:bg-blue-500"
                            : isMilestone
                            ? "border-brand/80 bg-white hover:scale-110 dark:border-blue-400/80 dark:bg-[#111422]"
                            : "border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
                        }`}
                      />
                    )}
                  </div>

                  {/* Year Label */}
                  <span
                    className={`mt-1.5 font-mono text-[11px] sm:text-xs tracking-wider transition-colors duration-200 ${
                      isActiveYear
                        ? "font-extrabold text-brand dark:text-blue-400"
                        : isMilestone
                        ? "font-bold text-ink hover:text-brand dark:text-slate-200"
                        : "font-medium text-muted hover:text-body"
                    }`}
                  >
                    {year}
                  </span>

                  {/* Clean Milestone Short Institution Label */}
                  {isMilestone && matchLogos && (
                    <span
                      aria-hidden="true"
                      className={`hidden sm:inline-block mt-0.5 text-[10px] font-semibold tracking-tight truncate max-w-[96px] text-center ${
                        isActiveYear
                          ? "text-brand dark:text-blue-400"
                          : "text-muted"
                      }`}
                    >
                      {matchLogos.shortLabel}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* HORIZONTAL CARDS CAROUSEL (PARALLAX DRIVEN) */}
      <div
        ref={scrollContainerRef}
        onKeyDown={handleKeyDown}
        onWheel={handleTrackWheel}
        onPointerDown={markManualOverride}
        onTouchStart={markManualOverride}
        tabIndex={0}
        role="region"
        aria-label="Daftar Kartu Jejak Akademik"
        className="flex gap-5 sm:gap-6 overflow-x-auto pt-2 pb-6 px-1 no-scrollbar focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-2xl"
        style={{ scrollbarWidth: "none" }}
      >
        {items.map((edu, idx) => {
          const isActive = idx === activeIndex;
          const isExpanded = Boolean(expanded[edu.id]);
          const logos = resolveAcademicLogos(edu);
          const focusList =
            currentLang === "en" && edu.focusEn && edu.focusEn.length > 0
              ? edu.focusEn
              : edu.focus || [];
          const statusLabel =
            currentLang === "en" && edu.statusEn ? edu.statusEn : edu.status;
          const logoScale = prefersReducedMotion
            ? 1
            : isActive
            ? 1.06
            : 0.98;

          return (
            <div
              key={edu.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              className={`shrink-0 w-[88vw] sm:w-[420px] lg:w-[460px] rounded-2xl border bg-white p-5 sm:p-6 transition-all duration-200 dark:bg-[#111422] ${
                isActive
                  ? "border-brand shadow-md shadow-brand/10 dark:border-blue-500/80 dark:shadow-blue-500/10"
                  : "border-line/80 hover:border-brand/40 dark:border-line/50"
              }`}
            >
              {/* Card Header: Institution First, Clean Logo & Understated Status */}
              <div className="flex items-start gap-3.5">
                <InstitutionLogo
                  src={logos.institutionLogo}
                  name={edu.institution}
                  fallbackCode="ED"
                  size="md"
                  className="!h-12 !w-12 !min-w-12 !max-w-12 rounded-xl p-1.5 shadow-2xs transition-transform duration-300"
                  style={{
                    transform: `scale(${logoScale})`,
                  }}
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base sm:text-lg font-bold text-ink tracking-tight leading-snug">
                      {edu.institution}
                    </h3>
                    {statusLabel && (
                      <span
                        className={`inline-flex items-center gap-1.5 shrink-0 pt-0.5 text-[11px] font-medium ${
                          edu.current
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-body dark:text-slate-300"
                        }`}
                      >
                        {edu.current && (
                          <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                        )}
                        <span>{statusLabel}</span>
                      </span>
                    )}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                    <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                      <Calendar className="size-3 shrink-0" />
                      <span>
                        {edu.startYear} —{" "}
                        {edu.current
                          ? currentLang === "en"
                            ? "Present"
                            : "Sekarang"
                          : edu.endYear}
                      </span>
                    </span>
                    {edu.location && (
                      <span className="inline-flex items-center gap-1 min-w-0">
                        <MapPin className="size-3 shrink-0" />
                        <span className="truncate">{edu.location}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Major / Program & Degree paired with Department/Program Logo */}
              <div className="mt-4 pt-3.5 border-t border-line/60 dark:border-line/40 flex items-center gap-3">
                {logos.programLogo && (
                  <span
                    className="inline-flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line/70 bg-white p-1.5 shadow-2xs dark:border-white/15 dark:bg-white/95"
                    title={edu.program}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={logos.programLogo}
                      alt={`Logo ${edu.program}`}
                      width={40}
                      height={40}
                      decoding="async"
                      className="h-full w-full object-contain"
                    />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <h4 className="font-display text-sm sm:text-base font-bold text-ink leading-snug">
                    {edu.program}
                  </h4>
                  {edu.degree && (
                    <p className="mt-0.5 text-xs text-muted font-medium">
                      {edu.degree}
                    </p>
                  )}
                </div>
              </div>

              {/* Brief Description */}
              {edu.desc && (
                <p className="mt-3 text-xs leading-relaxed text-body line-clamp-3">
                  {edu.desc}
                </p>
              )}

              {/* Collapsible Disclosure Button */}
              <button
                type="button"
                onClick={() => toggleExpand(edu.id)}
                aria-expanded={isExpanded}
                aria-controls={`disclosure-${edu.id}`}
                className="mt-4 flex w-full items-center justify-between py-1 text-xs font-semibold text-brand dark:text-blue-400 hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand rounded"
              >
                <span>
                  {isExpanded
                    ? currentLang === "en"
                      ? "Hide Details"
                      : "Sembunyikan Rincian"
                    : currentLang === "en"
                    ? "View Details & Projects"
                    : "Lihat Detail & Proyek"}
                </span>
                <ChevronDown
                  className={`size-3.5 transition-transform duration-200 ${
                    isExpanded ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* Collapsible Details Content */}
              {isExpanded && (
                <div
                  id={`disclosure-${edu.id}`}
                  className="mt-3 pt-3 border-t border-line/50 space-y-3.5 text-xs"
                >
                  {/* Study Focus */}
                  {focusList.length > 0 && (
                    <div>
                      <div className="flex items-center gap-1.5 font-semibold text-ink mb-1.5">
                        <BookOpen className="size-3.5 text-brand" />
                        <span>
                          {currentLang === "en"
                            ? "Core Study Focus"
                            : "Fokus Studi & Keilmuan"}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {focusList.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md border border-line/70 bg-surface/80 px-2 py-0.5 text-[11px] font-medium text-body dark:border-line/40 dark:bg-slate-800/80"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Activities / Organizations */}
                  {edu.activities && edu.activities.length > 0 && (
                    <div>
                      <div className="flex items-center gap-1.5 font-semibold text-ink mb-1.5">
                        <Award className="size-3.5 text-brand" />
                        <span>
                          {currentLang === "en"
                            ? "Activities & Organizations"
                            : "Aktivitas & Organisasi Kampus/Sekolah"}
                        </span>
                      </div>
                      <ul className="space-y-1 text-[11px] text-body list-disc pl-4">
                        {edu.activities.map((act) => (
                          <li key={act}>{act}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Academic Projects */}
                  {edu.projects && edu.projects.length > 0 && (
                    <div>
                      <div className="flex items-center gap-1.5 font-semibold text-ink mb-2">
                        <FolderGit2 className="size-3.5 text-brand" />
                        <span>
                          {currentLang === "en"
                            ? "Academic Projects"
                            : "Proyek & Riset Terkait"}
                        </span>
                      </div>
                      <div className="divide-y divide-line/50 dark:divide-line/30">
                        {edu.projects.map((proj) => (
                          <div
                            key={proj.title}
                            className="py-2 first:pt-0 last:pb-0"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-ink truncate">
                                {proj.title}
                              </span>
                              <div className="flex items-center gap-2 shrink-0">
                                {proj.url && (
                                  <a
                                    href={proj.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-brand hover:underline"
                                  >
                                    <span>{currentLang === "en" ? "Live" : "Tautan"}</span>
                                    <ArrowUpRight className="size-3" />
                                  </a>
                                )}
                                {proj.repo && (
                                  <a
                                    href={proj.repo}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-brand hover:underline"
                                  >
                                    <span>Repo</span>
                                    <ArrowUpRight className="size-3" />
                                  </a>
                                )}
                              </div>
                            </div>
                            {proj.desc && (
                              <p className="mt-0.5 text-[11px] text-body leading-relaxed">
                                {proj.desc}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Official Website */}
                  {edu.website && (
                    <div className="pt-1">
                      <a
                        href={edu.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                      >
                        <ExternalLink className="size-3.5" />
                        <span>
                          {currentLang === "en"
                            ? "Visit Institution Website"
                            : "Kunjungi Situs Resmi"}
                        </span>
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      </>
      )}
    </section>
  );
}
