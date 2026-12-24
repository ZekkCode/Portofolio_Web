import { ArrowUpRight } from "lucide-react";
import { businesses } from "@/lib/businesses";

/** Dua usaha yang didirikan Zakaria, tampil di seksi Tentang. */
export function FounderBusinesses({ locale }: { locale: "id" | "en" }) {
  const isEn = locale === "en";

  return (
    <div id="usaha" className="scroll-mt-24 border-t border-line/60 pt-10 sm:pt-12 dark:border-line/40">
      <h3 className="font-display text-lg sm:text-xl font-bold tracking-tight text-ink">
        {isEn ? "Businesses I founded" : "Usaha yang saya dirikan"}
      </h3>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2">
        {businesses.map((b) => (
          <li key={b.id} className="min-w-0">
            <a
              href={b.url}
              target="_blank"
              rel="noopener"
              className="group flex h-full flex-col rounded-2xl border border-line/80 bg-white p-5 transition-colors duration-200 hover:border-brand/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:border-line/60 dark:bg-[#111422]"
            >
              <span className="font-display text-base font-bold text-ink transition-colors group-hover:text-brand dark:group-hover:text-blue-400">
                {b.shortName}
              </span>
              <span className="mt-2 flex-1 text-sm leading-relaxed text-body">
                {isEn ? b.descEn : b.descId}
              </span>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand dark:text-blue-400">
                {b.host}
                <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
