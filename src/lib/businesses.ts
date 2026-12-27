/**
 * Layanan yang dikelola Zakaria. Sesuai permintaannya, jabatan pendiri tidak ditulis di teks
 * publik maupun JSON-LD. Dipakai di hero, seksi Tentang, dan JSON-LD supaya
 * nama, tautan, dan @id selalu sama dengan yang dipakai di situs masing-masing usaha.
 */
export type Business = {
  id: string;
  schemaType: "Organization" | "ProfessionalService";
  schemaId: string;
  name: string;
  shortName: string;
  url: string;
  host: string;
  descId: string;
  descEn: string;
};

export const PERSON_JOB_TITLE = "UI/UX Designer & Frontend Developer";

/** Bidang keahlian untuk JSON-LD Person. */
export const PERSON_KNOWS_ABOUT = [
  "UI/UX Design",
  "User Interface Design",
  "User Experience Design",
  "Design System",
  "Wireframing & Prototyping",
  "Frontend Development",
  "Responsive Web Design",
  "Web Accessibility",
];

export const businesses: Business[] = [
  {
    id: "arahin-karier",
    schemaType: "Organization",
    schemaId: "https://karier.arahin.biz.id/#organization",
    name: "Arahin Karier",
    shortName: "Arahin Karier",
    url: "https://karier.arahin.biz.id",
    host: "karier.arahin.biz.id",
    descId: "Editor CV ATS gratis, jasa CV, surat lamaran, dan perbaikan profil LinkedIn untuk pencari kerja.",
    descEn: "Free ATS CV editor plus CV, cover letter, and LinkedIn profile services for job seekers.",
  },
  {
    id: "arah-karya-visual",
    schemaType: "ProfessionalService",
    schemaId: "https://karyavisual.arahin.biz.id/#organization",
    name: "Arah Karya Visual",
    shortName: "Arah Karya Visual (AKV)",
    url: "https://karyavisual.arahin.biz.id",
    host: "karyavisual.arahin.biz.id",
    descId: "Studio desain grafis, bumper acara, editing video, branding, dan website. Dikelola bersama Lia Nur Khasanah.",
    descEn: "Studio for graphic design, event bumpers, video editing, branding, and websites. Managed together with Lia Nur Khasanah.",
  },
];

/** Node Organization untuk @graph. Node Person menunjuk ke sini lewat `worksFor`. */
export function buildBusinessJsonLd() {
  return businesses.map((b) => ({
    "@type": b.schemaType,
    "@id": b.schemaId,
    name: b.name,
    url: b.url,
  }));
}
