/**
 * Usaha yang didirikan Zakaria. Dipakai di hero, seksi Tentang, dan JSON-LD supaya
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
  coFounder?: { name: string; url: string };
};

export const FOUNDER_JOB_TITLES = ["Founder & CEO", "UI/UX Designer & Frontend Developer"];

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
    descId: "Studio desain grafis, bumper acara, editing video, branding, dan website. Didirikan bersama Lia Nur Khasanah.",
    descEn: "Studio for graphic design, event bumpers, video editing, branding, and websites. Founded with Lia Nur Khasanah.",
    coFounder: { name: "Lia Nur Khasanah", url: "https://lianurkhasanah.my.id" },
  },
];

/** Node Organization untuk @graph, terhubung dua arah dengan node Person. */
export function buildBusinessJsonLd(personId: string) {
  return businesses.map((b) => ({
    "@type": b.schemaType,
    "@id": b.schemaId,
    name: b.name,
    url: b.url,
    founder: b.coFounder
      ? [{ "@id": personId }, { "@type": "Person", name: b.coFounder.name, url: b.coFounder.url }]
      : { "@id": personId },
  }));
}
