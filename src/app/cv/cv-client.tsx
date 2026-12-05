"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useTranslation } from "react-i18next";
import "@/lib/i18n";
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Box,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  FileWarning,
  FolderKanban,
  Lock,
  Mail,
  RotateCcw,
} from "lucide-react";
import { useSiteConfig } from "@/lib/site-store";
import {
  getPublishedCertificates,
  getPublishedCvDocs,
  getPublishedCvSettings,
  getPublishedProfile,
  getPublishedProjects,
} from "@/lib/content/selectors";
import { resolveCvDocumentInfo, summarizeCvCollection } from "@/lib/content/cv-documents";
import { LanguageToggle, ThemeToggle } from "@/components/theme-language-toggle";
import { ROLE_DETAILS, ROLE_TO_PAGE_INDEX } from "@/components/cv-preview-modal";
import type { PaperCrumpleProps } from "@/components/paper-crumple";

const PaperCrumple = dynamic<PaperCrumpleProps>(
  () => import("@/components/paper-crumple"),
  { ssr: false }
);

export function CvPageClient() {
  const { i18n } = useTranslation();
  const locale = (i18n.language || "id").startsWith("en") ? "en" : "id";
  const isEn = locale === "en";

  const config = useSiteConfig();
  const pubProfile = useMemo(() => getPublishedProfile(config, locale), [config, locale]);
  const cvDocs = useMemo(() => getPublishedCvDocs(config, locale), [config, locale]);
  const cvSettings = useMemo(() => getPublishedCvSettings(config, locale), [config, locale]);
  const projectsCount = useMemo(() => getPublishedProjects(config, { locale }).length, [config, locale]);
  const certificatesCount = useMemo(() => getPublishedCertificates(config, locale).length, [config, locale]);

  const cvSummary = useMemo(
    () => summarizeCvCollection(cvDocs, config?.cvSettings),
    [cvDocs, config?.cvSettings]
  );

  const [selectedRoleKey, setSelectedRoleKey] = useState<string>(() => cvDocs[0]?.roleKey || "uiux");
  const [currentPage, setCurrentPage] = useState(0);
  const [viewMode, setViewMode] = useState<"reader" | "crumple" | "pdf">("reader");
  const [resetCounter, setResetCounter] = useState(0);

  // Sync initial role from URL query (?role=uiux|graphic|frontend|itsupport)
  useEffect(() => {
    if (typeof window === "undefined" || cvDocs.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const roleParam = (params.get("role") || "").trim().toLowerCase();
    if (!roleParam) return;
    const matched = cvDocs.find(
      (d) => d.roleKey.toLowerCase() === roleParam || d.id.toLowerCase() === roleParam
    );
    if (matched) {
      setSelectedRoleKey(matched.roleKey);
      const mappedPage = ROLE_TO_PAGE_INDEX[matched.roleKey];
      if (typeof mappedPage === "number") {
        setCurrentPage(mappedPage);
      }
    }
  }, [cvDocs]);

  const activeDoc = useMemo(() => {
    if (cvDocs.length === 0) return null;
    return cvDocs.find((d) => d.roleKey === selectedRoleKey) || cvDocs[0];
  }, [cvDocs, selectedRoleKey]);

  const activeInfo = useMemo(() => {
    if (!activeDoc) return null;
    return (
      cvSummary.resolutionsById[activeDoc.id] ||
      resolveCvDocumentInfo(activeDoc, cvDocs, config?.cvSettings)
    );
  }, [activeDoc, cvSummary, cvDocs, config?.cvSettings]);

  const previewPages = activeInfo?.previewPages || [];
  const totalPages = previewPages.length;
  const safePageIndex = totalPages > 0 ? Math.min(currentPage, totalPages - 1) : 0;

  const effectiveRoleKey = activeDoc?.roleKey || "all";
  const inlineEndpointUrl = `/api/cv-pdf?role=${encodeURIComponent(effectiveRoleKey)}`;
  const downloadEndpointUrl = `/api/cv-pdf?role=${encodeURIComponent(effectiveRoleKey)}&download=1`;
  const roleDetail = ROLE_DETAILS[effectiveRoleKey] || null;

  const effectiveViewMode: "reader" | "crumple" | "pdf" =
    activeInfo?.previewMode === "pdf-embed"
      ? "pdf"
      : activeInfo?.previewMode === "images" && viewMode === "pdf"
        ? "pdf"
        : viewMode;

  const handleSelectRole = (roleKey: string) => {
    setSelectedRoleKey(roleKey);
    const nextDoc = cvDocs.find((d) => d.roleKey === roleKey);
    const nextInfo = nextDoc
      ? cvSummary.resolutionsById[nextDoc.id] ||
        resolveCvDocumentInfo(nextDoc, cvDocs, config?.cvSettings)
      : null;

    if (nextInfo?.previewMode === "pdf-embed") {
      setViewMode("pdf");
      setCurrentPage(0);
    } else {
      if (viewMode === "pdf") setViewMode("reader");
      const targetPages = nextInfo?.previewPages.length || 0;
      const mappedIdx = ROLE_TO_PAGE_INDEX[roleKey];
      setCurrentPage(
        typeof mappedIdx === "number" && mappedIdx < targetPages ? mappedIdx : 0
      );
    }

    if (typeof window !== "undefined") {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set("role", roleKey);
        window.history.replaceState(null, "", `${url.pathname}${url.search}`);
      } catch {}
    }
  };

  return (
    <div className="relative min-h-screen bg-page text-body antialiased transition-colors duration-200">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-line/60 bg-page/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href="/#cv"
            className="group inline-flex items-center gap-2 rounded-xl border border-line/70 bg-white/70 px-3.5 py-2 text-xs sm:text-sm font-semibold text-ink transition-all hover:border-brand/40 hover:text-brand dark:border-line/40 dark:bg-[#111422]/70 dark:text-slate-200 dark:hover:text-blue-400"
          >
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
            <span>{isEn ? "Back to Portfolio" : "Kembali ke Beranda"}</span>
          </Link>

          <nav aria-label={isEn ? "Portfolio Pages" : "Halaman Portofolio"} className="hidden md:flex items-center gap-1">
            <Link
              href="/projects"
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:bg-surface hover:text-ink"
            >
              {isEn ? "Projects" : "Proyek"}
            </Link>
            <Link
              href="/certificates"
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:bg-surface hover:text-ink"
            >
              {isEn ? "Certificates" : "Sertifikat"}
            </Link>
            <span className="rounded-lg bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand dark:bg-blue-500/15 dark:text-blue-400">
              CV
            </span>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden lg:inline-block font-display text-xs font-bold uppercase tracking-wider text-muted">
              {pubProfile.name}
            </span>
            <div className="h-4 w-px bg-line/60 hidden lg:block" />
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-muted">
          <Link href="/" className="hover:text-brand transition-colors">
            {isEn ? "Home" : "Beranda"}
          </Link>
          <span>/</span>
          <span className="text-ink font-medium">
            {isEn ? "Curriculum Vitae (CV ATS)" : "Curriculum Vitae (CV ATS)"}
          </span>
        </nav>

        {/* Hero Heading + Primary Actions */}
        <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-ink">
              {isEn ? "Curriculum Vitae & Career Documents" : "Curriculum Vitae & Berkas Karir"}
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm sm:text-base leading-relaxed text-body">
              {isEn
                ? "Select the role specialization below to preview or download the corresponding ATS-friendly PDF resume."
                : "Pilih fokus peran di bawah untuk melihat pratinjau langsung atau mengunduh berkas PDF CV ATS yang sesuai."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeInfo?.hasPdf && activeInfo.allowDownload ? (
              <>
                <a
                  href={downloadEndpointUrl}
                  download={activeInfo.downloadFilename}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-ink active:scale-[0.98]"
                >
                  <Download className="size-4" />
                  <span>{isEn ? "Download PDF" : "Unduh PDF"}</span>
                </a>
                <a
                  href={inlineEndpointUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-brand/50 hover:text-brand dark:border-line/60 dark:bg-[#111422] dark:text-slate-200 dark:hover:text-blue-400"
                >
                  <ExternalLink className="size-4" />
                  <span>{isEn ? "Open PDF Tab" : "Buka Tab PDF"}</span>
                </a>
              </>
            ) : activeInfo?.hasPdf && !activeInfo.allowDownload ? (
              <span className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                <Lock className="size-4" />
                <span>{isEn ? "Download restricted (view only)" : "Unduhan dikunci (hanya pratinjau)"}</span>
              </span>
            ) : null}
          </div>
        </div>

        {/* Role Selector Tabs (100% synced with Admin CV CRUD) */}
        {cvDocs.length > 0 && (
          <div className="mb-6">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-muted">
                {isEn ? "Select Role Track" : "Pilih Fokus Peran"}
              </span>
              {activeDoc?.updatedAt && (
                <span className="font-mono text-[11px] text-muted">
                  {activeDoc.updatedAt}
                </span>
              )}
            </div>
            <div
              role="tablist"
              aria-label={isEn ? "CV Role Specialization" : "Pilihan Role CV"}
              className="flex flex-wrap items-center gap-2"
            >
              {cvDocs.map((doc) => {
                const isSelected = activeDoc?.id === doc.id;
                const res = cvSummary.resolutionsById[doc.id];
                return (
                  <button
                    key={doc.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleSelectRole(doc.roleKey)}
                    className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-xs sm:text-sm font-semibold transition-all ${
                      isSelected
                        ? "border-brand bg-brand text-white shadow-sm"
                        : "border-line/80 bg-white/80 text-body hover:border-brand/40 hover:text-ink dark:border-line/50 dark:bg-[#111422]/80 dark:text-slate-300 dark:hover:text-white"
                    }`}
                  >
                    <span
                      className="size-2 rounded-full shrink-0"
                      style={{ backgroundColor: isSelected ? "#ffffff" : doc.color || "#1b45c4" }}
                    />
                    <span>{doc.title}</span>
                    {!res?.hasPdf && (
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-slate-200/70 text-muted dark:bg-slate-800"
                        }`}
                      >
                        {isEn ? "Empty" : "Kosong"}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main 2-Column Workspace: Document Viewer + Role Details */}
        {cvDocs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line/80 bg-white/60 p-12 text-center dark:border-line/40 dark:bg-[#111422]/60">
            <FileText className="mx-auto size-10 text-muted/60" />
            <p className="mt-3 text-sm font-semibold text-ink">
              {isEn
                ? "No CV documents are currently published."
                : "Belum ada berkas CV yang dipublikasikan saat ini."}
            </p>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] items-start">
            {/* Left: Document Viewer Stage */}
            <section
              aria-label={isEn ? "CV Document Viewer" : "Pratinjau Dokumen CV"}
              className="rounded-2xl border border-line/80 bg-white/90 shadow-xs overflow-hidden dark:border-line/50 dark:bg-[#111422]/90"
            >
              {/* Viewer Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/60 bg-surface/70 px-4 py-3 dark:border-line/40 dark:bg-[#0d101b]">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="size-4 shrink-0 text-brand dark:text-blue-400" />
                  <span className="text-xs sm:text-sm font-bold text-ink truncate">
                    {activeDoc?.title}
                  </span>
                  {activeInfo?.downloadFilename && (
                    <span className="hidden sm:inline-block font-mono text-[11px] text-muted truncate">
                      ({activeInfo.downloadFilename})
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {activeInfo?.previewMode === "images" && (
                    <div className="inline-flex items-center rounded-lg border border-line/70 bg-white p-0.5 dark:border-line/50 dark:bg-[#111422]">
                      <button
                        type="button"
                        onClick={() => setViewMode("reader")}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          effectiveViewMode === "reader"
                            ? "bg-brand text-white"
                            : "text-muted hover:text-ink"
                        }`}
                      >
                        {isEn ? "Document" : "Dokumen"}
                      </button>
                      {activeInfo.hasPdf && (
                        <button
                          type="button"
                          onClick={() => setViewMode("pdf")}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            effectiveViewMode === "pdf"
                              ? "bg-brand text-white"
                              : "text-muted hover:text-ink"
                          }`}
                        >
                          PDF
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setViewMode("crumple")}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          effectiveViewMode === "crumple"
                            ? "bg-brand text-white"
                            : "text-muted hover:text-ink"
                        }`}
                      >
                        <Box className="size-3" />
                        <span>3D</span>
                      </button>
                    </div>
                  )}

                  {effectiveViewMode === "crumple" && (
                    <button
                      type="button"
                      onClick={() => setResetCounter((c) => c + 1)}
                      className="inline-flex items-center gap-1 rounded-lg border border-line/70 bg-white px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-brand/50 hover:text-brand dark:border-line/50 dark:bg-[#111422] dark:text-slate-200"
                    >
                      <RotateCcw className="size-3" />
                      <span>{isEn ? "Flatten" : "Ratakan"}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Viewer Canvas / PDF Iframe */}
              {activeInfo?.previewMode === "missing" || !activeInfo ? (
                <div className="flex min-h-[420px] flex-col items-center justify-center p-8 text-center">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                    <FileWarning className="size-6" />
                  </div>
                  <h2 className="mt-4 font-display text-base font-bold text-ink">
                    {isEn ? "PDF Not Yet Uploaded for This Role" : "Berkas PDF Role Ini Belum Diunggah"}
                  </h2>
                  <p className="mt-1.5 max-w-md text-xs sm:text-sm text-muted">
                    {isEn
                      ? "Upload a dedicated PDF file for this role via Admin Panel (Credentials > CV Documents) to display it here."
                      : "Unggah file PDF khusus untuk peran ini melalui Panel Admin (Kredensial > Dokumen CV) agar tampil otomatis di halaman ini."}
                  </p>
                </div>
              ) : effectiveViewMode === "pdf" ? (
                <div className="relative h-[72vh] min-h-[540px] w-full bg-slate-100 dark:bg-slate-950">
                  <iframe
                    key={`${activeDoc?.id}-${inlineEndpointUrl}`}
                    src={`${inlineEndpointUrl}#view=FitH`}
                    title={`PDF CV - ${activeDoc?.title || pubProfile.name}`}
                    className="h-full w-full border-0"
                  />
                </div>
              ) : effectiveViewMode === "crumple" ? (
                <div className="relative flex min-h-[540px] sm:min-h-[640px] w-full flex-col items-center justify-center bg-slate-100/70 p-4 dark:bg-[#090c14]">
                  <div className="relative h-[500px] sm:h-[600px] w-full max-w-[480px]">
                    <PaperCrumple
                      src={previewPages[safePageIndex]}
                      alt={`${activeDoc?.title || "CV"} - ${isEn ? "Page" : "Halaman"} ${safePageIndex + 1}`}
                      width={390}
                      height={552}
                      releaseBehavior="restore"
                      crumpleAmount={0.85}
                      crumpleDuration={0.55}
                      releaseDuration={0.4}
                      foldCount={6}
                      foldSharpness={0.6}
                      wrinkleDepth={0.65}
                      creaseStrength={0.18}
                      paperColor="#ffffff"
                      paperTexture={0.06}
                      shadow={true}
                      shadowOpacity={0.12}
                      draggable={true}
                      returnToOrigin={true}
                      resetKey={resetCounter}
                      className="h-full w-full"
                    />
                  </div>
                  <p className="mt-2 text-center text-[11px] text-muted">
                    {isEn
                      ? "Drag to crumple or fold the CV sheet. Click Flatten to restore."
                      : "Tarik kertas untuk meremas atau melipat lembar CV. Klik Ratakan untuk memulihkan."}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center bg-slate-100/80 p-4 sm:p-6 dark:bg-[#090c14]">
                  <div className="w-full max-w-[680px] overflow-hidden rounded-xl border border-line/70 bg-white shadow-md dark:border-line/40">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewPages[safePageIndex]}
                      alt={`${activeDoc?.title || "CV"} - ${isEn ? "Page" : "Halaman"} ${safePageIndex + 1}`}
                      className="block h-auto w-full object-contain"
                    />
                  </div>
                </div>
              )}

              {/* Page Pagination Bar (for multi-page image preview) */}
              {effectiveViewMode !== "pdf" && totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-line/60 bg-surface/70 px-4 py-3 dark:border-line/40 dark:bg-[#0d101b]">
                  <button
                    type="button"
                    disabled={safePageIndex === 0}
                    onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-line/80 bg-white px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand/50 hover:text-brand disabled:opacity-40 dark:border-line/50 dark:bg-[#111422] dark:text-slate-200"
                  >
                    <ChevronLeft className="size-4" />
                    <span>{isEn ? "Prev" : "Sebelumnya"}</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {previewPages.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCurrentPage(idx)}
                        aria-label={`${isEn ? "Page" : "Halaman"} ${idx + 1}`}
                        className={`size-7 rounded-lg font-mono text-xs font-bold transition-colors ${
                          idx === safePageIndex
                            ? "bg-brand text-white"
                            : "bg-white text-muted hover:text-ink border border-line/70 dark:bg-[#111422] dark:border-line/40"
                        }`}
                      >
                        {idx + 1}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={safePageIndex >= totalPages - 1}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-line/80 bg-white px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand/50 hover:text-brand disabled:opacity-40 dark:border-line/50 dark:bg-[#111422] dark:text-slate-200"
                  >
                    <span>{isEn ? "Next" : "Berikutnya"}</span>
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              )}
            </section>

            {/* Right: Role Info Sidebar + Related Portfolio Links */}
            <aside className="space-y-4">
              <div className="rounded-2xl border border-line/80 bg-white/90 p-5 shadow-xs dark:border-line/50 dark:bg-[#111422]/90">
                <div className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: activeDoc?.color || "#1b45c4" }}
                  />
                  <h2 className="font-display text-base font-bold text-ink">
                    {activeDoc?.title}
                  </h2>
                </div>
                {(activeDoc?.subtitle || roleDetail?.subtitle) && (
                  <p className="mt-1 text-xs font-medium text-brand dark:text-blue-400">
                    {activeDoc?.subtitle || roleDetail?.subtitle}
                  </p>
                )}
                {(activeDoc?.description || roleDetail?.desc) && (
                  <p className="mt-3 text-xs sm:text-sm leading-relaxed text-body">
                    {activeDoc?.description || roleDetail?.desc}
                  </p>
                )}

                {activeInfo?.isSharedPdf && (
                  <p className="mt-3 rounded-xl border border-line/70 bg-surface/80 px-3 py-2 text-[11px] leading-relaxed text-muted dark:border-line/40 dark:bg-[#0d101b]">
                    {isEn
                      ? "Currently displaying the combined ATS CV PDF. Uploading a dedicated role PDF in Admin updates this tab automatically."
                      : "Saat ini menampilkan berkas CV ATS gabungan. Mengunggah PDF khusus role ini di Admin akan otomatis memperbarui tab ini."}
                  </p>
                )}

                {roleDetail && roleDetail.skills.length > 0 && (
                  <div className="mt-4 border-t border-line/50 pt-4 dark:border-line/30">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted">
                      {isEn ? "Core Focus" : "Fokus Kompetensi"}
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {roleDetail.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg border border-line/70 bg-surface px-2.5 py-1 text-[11px] font-medium text-ink dark:border-line/40 dark:bg-[#0d101b] dark:text-slate-200"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {roleDetail && roleDetail.tools.length > 0 && (
                  <div className="mt-4 border-t border-line/50 pt-4 dark:border-line/30">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted">
                      {isEn ? "Primary Tools" : "Alat Utama"}
                    </h3>
                    <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-muted">
                      {roleDetail.tools.join(" · ")}
                    </p>
                  </div>
                )}
              </div>

              {/* Related Portfolio Directories */}
              <div className="rounded-2xl border border-line/80 bg-white/90 p-5 shadow-xs dark:border-line/50 dark:bg-[#111422]/90">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
                  {isEn ? "Explore Portfolio" : "Jelajahi Portofolio"}
                </h3>
                <div className="mt-3 space-y-2">
                  <Link
                    href="/projects"
                    className="group flex items-center justify-between rounded-xl border border-line/70 bg-surface/60 px-3.5 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-brand/40 hover:text-brand dark:border-line/40 dark:bg-[#0d101b] dark:text-slate-200 dark:hover:text-blue-400"
                  >
                    <span className="inline-flex items-center gap-2">
                      <FolderKanban className="size-4 text-brand dark:text-blue-400" />
                      <span>
                        {isEn ? `Projects (${projectsCount})` : `Katalog Proyek (${projectsCount})`}
                      </span>
                    </span>
                    <ArrowUpRight className="size-3.5 text-muted group-hover:text-brand" />
                  </Link>
                  <Link
                    href="/certificates"
                    className="group flex items-center justify-between rounded-xl border border-line/70 bg-surface/60 px-3.5 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-brand/40 hover:text-brand dark:border-line/40 dark:bg-[#0d101b] dark:text-slate-200 dark:hover:text-blue-400"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Award className="size-4 text-brand dark:text-blue-400" />
                      <span>
                        {isEn
                          ? `Certificates (${certificatesCount})`
                          : `Sertifikasi (${certificatesCount})`}
                      </span>
                    </span>
                    <ArrowUpRight className="size-3.5 text-muted group-hover:text-brand" />
                  </Link>
                  <a
                    href={`mailto:${pubProfile.email}`}
                    className="group flex items-center justify-between rounded-xl border border-line/70 bg-surface/60 px-3.5 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-brand/40 hover:text-brand dark:border-line/40 dark:bg-[#0d101b] dark:text-slate-200 dark:hover:text-blue-400"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Mail className="size-4 text-brand dark:text-blue-400" />
                      <span>{isEn ? "Direct Email" : "Hubungi via Email"}</span>
                    </span>
                    <ArrowUpRight className="size-3.5 text-muted group-hover:text-brand" />
                  </a>
                </div>
              </div>

              {cvSettings.folderHint && (
                <p className="px-1 text-[11px] leading-relaxed text-muted">
                  {pubProfile.name} · {pubProfile.location}
                </p>
              )}
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
