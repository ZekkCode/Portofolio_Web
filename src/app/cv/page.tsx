import type { Metadata } from "next";
import { CvPageClient } from "./cv-client";

export const metadata: Metadata = {
  title: "CV & Berkas Karir | Zakaria Mujur Prasetyo",
  description:
    "Lihat dan unduh Curriculum Vitae (CV ATS) Zakaria Mujur Prasetyo sesuai fokus peran: UI/UX Designer, Desainer Grafis, Frontend Developer, dan IT Support.",
  alternates: {
    canonical: "/cv",
    languages: {
      "id-ID": "/cv?lang=id",
      "en-US": "/cv?lang=en",
      "x-default": "/cv",
    },
  },
  openGraph: {
    title: "CV & Berkas Karir | Zakaria Mujur Prasetyo",
    description:
      "Lihat dan unduh Curriculum Vitae (CV ATS) Zakaria Mujur Prasetyo sesuai fokus peran: UI/UX Designer, Desainer Grafis, Frontend Developer, dan IT Support.",
    url: "/cv",
    type: "website",
    siteName: "Zakaria Mujur Prasetyo Portfolio",
  },
  twitter: {
    card: "summary_large_image",
    title: "CV & Berkas Karir | Zakaria Mujur Prasetyo",
    description:
      "Lihat dan unduh Curriculum Vitae (CV ATS) Zakaria Mujur Prasetyo sesuai fokus peran: UI/UX Designer, Desainer Grafis, Frontend Developer, dan IT Support.",
  },
};

export default function CvPage() {
  return <CvPageClient />;
}
