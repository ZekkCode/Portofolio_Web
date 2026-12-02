export interface CommunityLink {
  labelId: string;
  labelEn: string;
  url: string;
}

export interface CommunityBrandMeta {
  key: string;
  shortLabel: string;
  logo: string;
  accentFrom: string;
  accentTo: string;
  badgeBgClass: string;
  badgeTextClass: string;
  motto?: string;
  links: CommunityLink[];
}

const COMMUNITY_BRANDS: Array<{
  match: RegExp;
  meta: CommunityBrandMeta;
}> = [
  {
    match: /himatif/i,
    meta: {
      key: "himatif",
      shortLabel: "HIMATIF",
      logo: "/images/orgs/himatif-utm.webp",
      accentFrom: "#1D4ED8",
      accentTo: "#F59E0B",
      badgeBgClass: "bg-blue-500/10 dark:bg-blue-400/15",
      badgeTextClass: "text-blue-700 dark:text-blue-300",
      links: [
        {
          labelId: "Linktree HIMATIF UTM",
          labelEn: "HIMATIF UTM Linktree",
          url: "https://linktr.ee/himatifutm",
        },
        {
          labelId: "Instagram @himatifutm",
          labelEn: "Instagram @himatifutm",
          url: "https://www.instagram.com/himatifutm/",
        },
      ],
    },
  },
  {
    match: /koalisi|komunitas linux/i,
    meta: {
      key: "koalisi",
      shortLabel: "KOALISI",
      logo: "/images/orgs/koalisi-utm.svg",
      accentFrom: "#059669",
      accentTo: "#0EA5E9",
      badgeBgClass: "bg-emerald-500/10 dark:bg-emerald-400/15",
      badgeTextClass: "text-emerald-700 dark:text-emerald-300",
      links: [],
    },
  },
  {
    match: /google developer groups|gdgoc/i,
    meta: {
      key: "gdgoc",
      shortLabel: "GDGoC",
      logo: "/images/orgs/gdgoc-utm.webp",
      accentFrom: "#4285F4",
      accentTo: "#34A853",
      badgeBgClass: "bg-sky-500/10 dark:bg-sky-400/15",
      badgeTextClass: "text-sky-700 dark:text-sky-300",
      links: [
        {
          labelId: "Instagram @gdgoc.trunojoyo",
          labelEn: "Instagram @gdgoc.trunojoyo",
          url: "https://www.instagram.com/gdgoc.trunojoyo/",
        },
      ],
    },
  },
  {
    match: /eecom|engineering english/i,
    meta: {
      key: "eecom",
      shortLabel: "EECOM",
      logo: "/images/orgs/eecom-utm.webp",
      accentFrom: "#0284C7",
      accentTo: "#2563EB",
      badgeBgClass: "bg-indigo-500/10 dark:bg-indigo-400/15",
      badgeTextClass: "text-indigo-700 dark:text-indigo-300",
      motto: "Be EECOM, Be Enjoy, Be Happy",
      links: [
        {
          labelId: "Website UKM-FT EECOM",
          labelEn: "UKM-FT EECOM Website",
          url: "https://ukmfteecom.vercel.app/",
        },
        {
          labelId: "Profil di Prodi Informatika UTM",
          labelEn: "Informatics UTM Profile",
          url: "https://informatika.trunojoyo.ac.id/unit-kegiatan-mahasiswa/8",
        },
        {
          labelId: "Instagram @ukmfteecom",
          labelEn: "Instagram @ukmfteecom",
          url: "https://www.instagram.com/ukmfteecom/",
        },
      ],
    },
  },
  {
    match: /triple[\s-]?c/i,
    meta: {
      key: "triple-c",
      shortLabel: "Triple-C",
      logo: "/images/orgs/triplec-utm.webp",
      accentFrom: "#D97706",
      accentTo: "#DC2626",
      badgeBgClass: "bg-amber-500/10 dark:bg-amber-400/15",
      badgeTextClass: "text-amber-700 dark:text-amber-300",
      links: [
        {
          labelId: "Website Resmi Triple-C",
          labelEn: "Official Triple-C Website",
          url: "https://www.triplec.or.id/",
        },
      ],
    },
  },
];

export function resolveCommunityBrand(orgName?: string | null): CommunityBrandMeta | null {
  const raw = (orgName || "").trim();
  if (!raw) return null;
  for (const entry of COMMUNITY_BRANDS) {
    if (entry.match.test(raw)) {
      return entry.meta;
    }
  }
  return null;
}

export function getCommunityShortLabel(orgName?: string | null): string {
  const brand = resolveCommunityBrand(orgName);
  if (brand) return brand.shortLabel;
  const raw = (orgName || "").trim();
  if (!raw) return "ORG";
  return raw.split(/\s+/)[0] || raw;
}
