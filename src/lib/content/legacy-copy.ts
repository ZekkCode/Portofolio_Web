/**
 * Teks bawaan versi lama yang masih tersimpan di CMS.
 *
 * Teks profil, layanan, dan SEO sekarang menonjolkan pengalaman UI/UX dan frontend serta
 * "aktif freelance sejak 2020", tanpa nama bahasa pemrograman atau framework. CMS menyimpan
 * salinan teks bawaan lama walau tidak pernah diedit, jadi salinan yang PERSIS sama diganti
 * saat config dibaca. Teks yang ditulis sendiri lewat /admin tidak disentuh.
 */
export const DEFAULT_SEO_KEYWORDS = [
  "Zakaria Mujur Prasetyo",
  "ZakariaMP",
  "ZekkTech",
  "ZekkCode",
  "UI/UX Designer",
  "Frontend Developer",
  "Freelance UI/UX Designer",
  "Freelance Frontend Developer",
  "Jasa Desain UI/UX",
  "Jasa Pembuatan Website",
  "Mojokerto",
  "Universitas Trunojoyo Madura",
];

const LEGACY_COPY = new Map<string, string>([
  [
    "Mahasiswa Teknik Informatika asal Mojokerto. Merancang antarmuka di Figma, membangun aplikasi web dengan Next.js & TypeScript, serta mengeksplorasi interaksi 3D fisik.",
    "UI/UX designer dan frontend developer asal Mojokerto, aktif freelance sejak 2020. Merancang antarmuka yang mudah dipakai, lalu mewujudkannya menjadi website yang responsif.",
  ],
  [
    "Informatics student from Mojokerto. Designing interfaces in Figma, developing responsive web applications with Next.js & TypeScript, and exploring physical 3D interactions.",
    "UI/UX designer and frontend developer from Mojokerto, freelancing since 2020. I design easy-to-use interfaces and turn them into responsive websites.",
  ],
  [
    "Mahasiswa Teknik Informatika Universitas Trunojoyo Madura (angkatan 2024) yang mendalami UI/UX design dan rekayasa frontend web sejak 2020. Terbiasa merancang design system di Figma dan mengimplementasikannya ke Next.js serta TypeScript.",
    "Aktif sebagai freelancer sejak 2020 di bidang UI/UX design dan frontend web. Terbiasa menyusun user flow, wireframe, prototipe, dan design system, lalu membangunnya menjadi website yang responsif. Saat ini mahasiswa Teknik Informatika Universitas Trunojoyo Madura (angkatan 2024).",
  ],
  [
    "Informatics Engineering student at Universitas Trunojoyo Madura (class of 2024) focusing on UI/UX design and frontend web engineering since 2020. Designs systems in Figma and builds responsive applications with Next.js and TypeScript.",
    "Freelancing since 2020 in UI/UX design and frontend web development. I work through user flows, wireframes, prototypes, and design systems, then build them into responsive websites. Currently an Informatics Engineering student at Universitas Trunojoyo Madura (class of 2024).",
  ],
  [
    "Pembangunan website dan aplikasi web yang cepat, responsif, dan mudah diakses menggunakan Next.js dan Tailwind CSS.",
    "Pembangunan website dan aplikasi web yang cepat, responsif, dan mudah diakses, dari desain sampai siap dipakai.",
  ],
  [
    "Building fast, responsive, and accessible web applications with Next.js, TypeScript, and Tailwind CSS.",
    "Building fast, responsive, and accessible websites and web applications, from design to launch.",
  ],
  [
    "Desain Figma diserahkan lengkap dengan auto-layout, komponen terstruktur, dan panduan token. Untuk implementasi frontend, kode ditulis menggunakan Next.js dan TypeScript yang modular dan siap dihubungkan ke backend.",
    "Desain Figma diserahkan lengkap dengan auto-layout, komponen terstruktur, dan panduan token. Untuk implementasi frontend, kode disusun modular dan siap dihubungkan ke backend.",
  ],
  [
    "Figma files are delivered with strict auto-layout, tokenized variables, responsive variants, and structured design tokens. Frontend implementations are modular Next.js and TypeScript components ready for API integration.",
    "Figma files are delivered with strict auto-layout, tokenized variables, responsive variants, and structured design tokens. Frontend implementations are modular components ready for API integration.",
  ],
  [
    "Figma files are delivered with auto-layout, structured components, and design tokens. For frontend builds, code is structured in modular Next.js and TypeScript, ready for backend integration.",
    "Figma files are delivered with auto-layout, structured components, and design tokens. For frontend builds, code is modular and ready for backend integration.",
  ],
  [
    "Next.js & TypeScript Systems",
    "Responsive Web Interfaces",
  ],
  [
    "Fokus aplikasi web Next.js App Router, TypeScript strict, Three.js, dan aksesibilitas.",
    "Fokus antarmuka web yang responsif, cepat, interaktif, dan mudah diakses.",
  ],
  [
    "Focused on Next.js App Router, strict TypeScript, Three.js, and web performance.",
    "Focused on responsive, fast, interactive, and accessible web interfaces.",
  ],
  [
    "Next.js App Router & SSR",
    "Responsive Web Development",
  ],
  [
    "React & Strict TypeScript",
    "Component-Based UI",
  ],
  [
    "Tailwind CSS & GSAP Animation",
    "Web Animation & Interaction",
  ],
  [
    "WebGL / Three.js Physics",
    "Interactive 3D on the Web",
  ],
  [
    "Portofolio Zakaria Mujur Prasetyo (ZakariaMP), UI/UX designer dan frontend developer di Mojokerto, Jawa Timur. Lihat karya desain, website, dan kontaknya.",
    "Zakaria Mujur Prasetyo, UI/UX designer dan frontend developer di Mojokerto. Aktif freelance sejak 2020. Lihat karya desain, website, dan kontaknya.",
  ],
  [
    "Portfolio of Zakaria Mujur Prasetyo (ZakariaMP), UI/UX designer and frontend developer in Mojokerto, Indonesia. See design work, websites, and contact details.",
    "Zakaria Mujur Prasetyo, UI/UX designer and frontend developer in Mojokerto, Indonesia. Freelancing since 2020. See design work, websites, and contact details.",
  ],
  [
    "Portofolio Zakaria Mujur Prasetyo (ZakariaMP), UI/UX Designer & Frontend Developer di Mojokerto. Merancang antarmuka Figma dan aplikasi web Next.js & TypeScript.",
    "Zakaria Mujur Prasetyo, UI/UX designer dan frontend developer di Mojokerto. Aktif freelance sejak 2020. Lihat karya desain, website, dan kontaknya.",
  ],
  [
    "Portfolio of Zakaria Mujur Prasetyo (ZakariaMP), UI/UX Designer and Frontend Developer in Mojokerto. Designing Figma systems and Next.js TypeScript web apps.",
    "Zakaria Mujur Prasetyo, UI/UX designer and frontend developer in Mojokerto, Indonesia. Freelancing since 2020. See design work, websites, and contact details.",
  ],
]);

/** Nama teknologi yang dibuang dari kata kunci SEO dan daftar alat di CV. */
const TECH_NAMES = new Set(["Next.js", "React", "TypeScript", "JavaScript", "TailwindCSS", "Tailwind CSS", "Three.js"]);

function replaceStrings<T>(value: T): T {
  if (typeof value === "string") return (LEGACY_COPY.get(value.trim()) ?? value) as T;
  if (Array.isArray(value)) return value.map(replaceStrings) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, replaceStrings(v)])) as T;
  }
  return value;
}

export const withoutTechNames = (items: string[]) => items.filter((item) => !TECH_NAMES.has(item));

type LegacyShape = {
  generalProfile?: unknown;
  services?: unknown;
  faq?: unknown;
  seo?: { keywords?: string[] };
  cvDocs?: { roleKey?: string; tools?: string[] }[];
};

export function refreshLegacyCopy<T extends LegacyShape>(raw: T): T {
  if (!raw || typeof raw !== "object") return raw;
  const next = { ...raw };
  if (next.generalProfile) next.generalProfile = replaceStrings(next.generalProfile);
  if (next.services) next.services = replaceStrings(next.services);
  if (next.faq) next.faq = replaceStrings(next.faq);
  if (next.seo && typeof next.seo === "object") {
    const seo = replaceStrings(next.seo);
    if (Array.isArray(seo.keywords) && seo.keywords.some((k) => TECH_NAMES.has(k))) {
      seo.keywords = Array.from(new Set([...withoutTechNames(seo.keywords), ...DEFAULT_SEO_KEYWORDS]));
    }
    next.seo = seo;
  }
  if (Array.isArray(next.cvDocs)) {
    next.cvDocs = next.cvDocs.map((doc) => {
      if (!doc || typeof doc !== "object") return doc;
      const fresh = replaceStrings(doc);
      if (Array.isArray(fresh.tools) && (fresh.roleKey === "frontend" || fresh.roleKey === "uiux")) {
        fresh.tools = withoutTechNames(fresh.tools);
      }
      return fresh;
    });
  }
  return next;
}
