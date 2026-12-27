import type { Metadata } from "next";
import { CertificatesClient } from "./certificates-client";

export const metadata: Metadata = {
  title: "Sertifikasi & Kredensial | Zakaria Mujur Prasetyo",
  description:
    "53 sertifikat Zakaria Mujur Prasetyo di bidang UI/UX, frontend, dan teknologi informasi, lengkap dengan penerbit dan tautan verifikasinya.",
  alternates: {
    canonical: "/certificates",
  },
  openGraph: {
    title: "Sertifikasi & Kredensial | Zakaria Mujur Prasetyo",
    description:
      "53 sertifikat Zakaria Mujur Prasetyo di bidang UI/UX, frontend, dan teknologi informasi, lengkap dengan penerbit dan tautan verifikasinya.",
    url: "/certificates",
    type: "website",
    siteName: "Zakaria Mujur Prasetyo Portfolio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sertifikasi & Kredensial | Zakaria Mujur Prasetyo",
    description:
      "53 sertifikat Zakaria Mujur Prasetyo di bidang UI/UX, frontend, dan teknologi informasi, lengkap dengan penerbit dan tautan verifikasinya.",
  },
};

export default function CertificatesPage() {
  return <CertificatesClient />;
}
