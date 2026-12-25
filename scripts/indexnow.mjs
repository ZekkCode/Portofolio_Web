// Memberi tahu Bing, Yandex, dan mesin pencari lain yang memakai IndexNow.
// Kunci ini memang publik: filenya harus bisa dibuka di https://<situs>/<kunci>.txt
const SITE = "https://www.zakariamp.my.id";
const KEY = "2b00e530ad2956e944a5470a169b136e";
// Isi SINCE_DAYS untuk hanya mengirim URL yang lastmod-nya baru.
const sinceDays = Number(process.env.SINCE_DAYS || 0);

async function text(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${url} menjawab ${res.status}`);
  return res.text();
}

const pick = (xml, tag) => xml.match(new RegExp(`<${tag}>\\s*([^<]+?)\\s*</${tag}>`))?.[1];
const unescape = (value) => value.replaceAll("&amp;", "&");

async function collect(sitemap) {
  const xml = await text(sitemap);
  const children = [...xml.matchAll(/<sitemap>[\s\S]*?<\/sitemap>/g)].map(([block]) => pick(block, "loc"));
  if (children.length > 0) return (await Promise.all(children.map(collect))).flat();
  return [...xml.matchAll(/<url>[\s\S]*?<\/url>/g)].map(([block]) => ({
    loc: unescape(pick(block, "loc")),
    lastmod: pick(block, "lastmod"),
  }));
}

if ((await text(`${SITE}/${KEY}.txt`)).trim() !== KEY) throw new Error("File kunci IndexNow belum tayang");

const entries = await collect(`${SITE}/sitemap.xml`);
const limit = Date.now() - sinceDays * 86_400_000;
const urlList = [
  ...new Set(
    entries
      .filter((entry) => !sinceDays || (entry.lastmod && Date.parse(entry.lastmod) >= limit))
      .map((entry) => entry.loc),
  ),
];

if (urlList.length === 0) {
  console.log("Tidak ada URL baru.");
} else {
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(SITE).host, key: KEY, urlList }),
    signal: AbortSignal.timeout(30_000),
  });
  console.log(`${urlList.length} URL dikirim, IndexNow menjawab ${res.status}`);
  if (!res.ok) throw new Error(await res.text());
}
