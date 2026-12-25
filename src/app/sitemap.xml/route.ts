import { NextResponse } from "next/server";
import { fetchPublishedContentFast } from "@/lib/content/public-content";
import { buildSitemapIndexXml, getSafeLastMod, resolveSitemapBaseUrl } from "@/lib/seo/sitemap-generator";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const config = await fetchPublishedContentFast(4000);
  const baseUrl = resolveSitemapBaseUrl(request, config);
  const lastMod = getSafeLastMod(config);
  const xml = buildSitemapIndexXml(baseUrl, lastMod, config);

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
