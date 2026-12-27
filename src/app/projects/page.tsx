import type { Metadata } from "next";
import { ProjectsClient } from "./projects-client";

export const metadata: Metadata = {
  title: "Proyek & Portofolio | Zakaria Mujur Prasetyo",
  description:
    "Kumpulan proyek UI/UX dan frontend Zakaria Mujur Prasetyo, freelancer sejak 2020: desain antarmuka, website, dan aplikasi web.",
  alternates: {
    canonical: "/projects",
  },
  openGraph: {
    title: "Proyek & Portofolio | Zakaria Mujur Prasetyo",
    description:
      "Kumpulan proyek UI/UX dan frontend Zakaria Mujur Prasetyo, freelancer sejak 2020: desain antarmuka, website, dan aplikasi web.",
    url: "/projects",
    type: "website",
    siteName: "Zakaria Mujur Prasetyo Portfolio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Proyek & Portofolio | Zakaria Mujur Prasetyo",
    description:
      "Kumpulan proyek UI/UX dan frontend Zakaria Mujur Prasetyo, freelancer sejak 2020: desain antarmuka, website, dan aplikasi web.",
  },
};

export default function ProjectsPage() {
  return <ProjectsClient />;
}
