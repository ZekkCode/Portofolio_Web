import { getSupabaseClient, getServiceRoleClient, isSupabaseConfigured } from "@/lib/supabase";
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server";
import { normalizeConfig, defaultSiteConfig, type SiteConfig } from "@/lib/site-config";
import {
  isStrictLocalCmsStore,
  readLocalCmsDoc,
} from "@/lib/content/local-cms-store";
import { shouldUseLocalRevisions } from "@/lib/content/revisions";

type PublishedContentCache = {
  snapshot: SiteConfig | null;
  updatedAt: string | undefined;
  timestamp: number;
  inflight: Promise<{
    config: SiteConfig;
    updatedAt?: string;
    provider: "local-store" | "supabase" | "default";
  }> | null;
};

const GLOBAL_CACHE_KEY = "__zekkPublishedContentCache" as const;
const MEMORY_TTL_MS = 300 * 1000; // 5 min fresh window; stale served instantly via SWR

function getPublishedCache(): PublishedContentCache {
  const g = globalThis as typeof globalThis & {
    [GLOBAL_CACHE_KEY]?: PublishedContentCache;
  };
  if (!g[GLOBAL_CACHE_KEY]) {
    g[GLOBAL_CACHE_KEY] = {
      snapshot: null,
      updatedAt: undefined,
      timestamp: 0,
      inflight: null,
    };
  }
  return g[GLOBAL_CACHE_KEY];
}

export async function fetchPublishedContentWithMeta(options?: {
  bypassCache?: boolean;
}): Promise<{
  config: SiteConfig;
  updatedAt?: string;
  provider: "local-store" | "supabase" | "default";
}> {
  const cache = getPublishedCache();
  const now = Date.now();
  const useLocalStore = shouldUseLocalRevisions();
  const providerTag = useLocalStore ? "local-store" : "supabase";

  if (!options?.bypassCache && cache.snapshot && now - cache.timestamp < MEMORY_TTL_MS) {
    return {
      config: cache.snapshot,
      updatedAt: cache.updatedAt,
      provider: providerTag,
    };
  }

  if (!options?.bypassCache && !cache.snapshot && cache.inflight) {
    return cache.inflight;
  }

  const runFetch = async (): Promise<{
    config: SiteConfig;
    updatedAt?: string;
    provider: "local-store" | "supabase" | "default";
  }> => {
    // Gunakan penyimpan lokal hanya jika mode local store memang aktif (konsisten dengan /api/config)
    if (useLocalStore) {
      const localDoc = await readLocalCmsDoc<Partial<SiteConfig>>("current");
      if (localDoc?.config) {
        cache.snapshot = normalizeConfig(localDoc.config);
        cache.updatedAt = localDoc.updated_at;
        cache.timestamp = Date.now();
        return {
          config: cache.snapshot,
          updatedAt: localDoc.updated_at,
          provider: "local-store",
        };
      }
    }

    if (!isSupabaseConfigured() || isStrictLocalCmsStore()) {
      return {
        config: defaultSiteConfig,
        provider: "default",
      };
    }

    try {
      const supabase = getServiceRoleClient() || getSupabaseClient();
      if (!supabase) {
        return { config: defaultSiteConfig, provider: "default" };
      }

      const { data, error } = await supabase
        .from("site_config")
        .select("config, updated_at")
        .eq("id", "current")
        .maybeSingle();

      if (error || !data || !data.config) {
        const { data: mainData } = await supabase
          .from("site_config")
          .select("config, updated_at")
          .eq("id", "main")
          .maybeSingle();

        if (mainData?.config) {
          cache.snapshot = normalizeConfig(mainData.config as Partial<SiteConfig>);
          cache.updatedAt = mainData.updated_at;
          cache.timestamp = Date.now();
          return {
            config: cache.snapshot,
            updatedAt: mainData.updated_at,
            provider: "supabase",
          };
        }

        return { config: defaultSiteConfig, provider: "default" };
      }

      cache.snapshot = normalizeConfig(data.config as Partial<SiteConfig>);
      cache.updatedAt = data.updated_at;
      cache.timestamp = Date.now();
      return {
        config: cache.snapshot,
        updatedAt: data.updated_at,
        provider: "supabase",
      };
    } catch {
      return { config: defaultSiteConfig, provider: "default" };
    }
  };

  if (options?.bypassCache) {
    return runFetch();
  }

  // Stale-While-Revalidate: serve cached snapshot in 0ms and refresh in background
  if (cache.snapshot) {
    if (!cache.inflight) {
      const bgPromise = runFetch().finally(() => {
        if (cache.inflight === bgPromise) {
          cache.inflight = null;
        }
      });
      cache.inflight = bgPromise;
      void bgPromise.catch(() => {});
    }
    return {
      config: cache.snapshot,
      updatedAt: cache.updatedAt,
      provider: providerTag,
    };
  }

  const promise = runFetch().finally(() => {
    if (cache.inflight === promise) {
      cache.inflight = null;
    }
  });
  cache.inflight = promise;
  return promise;
}

/**
 * Mengambil konfigurasi konten terpublikasi (Published Only) dari storage aktif.
 * Digunakan oleh Server Components (layout.tsx, page.tsx, sitemap, SEO) dan API routes.
 */
export async function fetchPublishedContent(): Promise<SiteConfig> {
  const res = await fetchPublishedContentWithMeta();
  return res.config;
}

/**
 * Mengambil konfigurasi terpublikasi dengan batas waktu untuk endpoint crawler (/robots.txt dan sitemap)
 * agar cold-start database tidak pernah memicu timeout pada Googlebot atau Lighthouse.
 */
export async function fetchPublishedContentFast(timeoutMs = 250): Promise<SiteConfig> {
  const cache = getPublishedCache();
  if (cache.snapshot) {
    if (Date.now() - cache.timestamp >= MEMORY_TTL_MS) {
      void fetchPublishedContentWithMeta().catch(() => {});
    }
    return cache.snapshot;
  }

  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    const raced = await Promise.race([
      fetchPublishedContentWithMeta().then((res) => res.config),
      new Promise<SiteConfig>((resolve) => {
        timer = setTimeout(() => resolve(cache.snapshot ?? defaultSiteConfig), timeoutMs);
      }),
    ]);
    return raced;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Mengambil konfigurasi Draf (untuk halaman /admin/preview terotentikasi).
 * Jika draf belum ada, fallback ke konten terpublikasi saat ini.
 */
export async function fetchDraftOrPublishedContent(): Promise<{
  config: SiteConfig;
  isDraft: boolean;
  updatedAt?: string;
  publishedUpdatedAt?: string;
}> {
  const published = await fetchPublishedContentWithMeta({ bypassCache: true });

  if (shouldUseLocalRevisions()) {
    const localDraft = await readLocalCmsDoc<Partial<SiteConfig>>("draft");
    if (localDraft?.config) {
      return {
        config: normalizeConfig(localDraft.config),
        isDraft: true,
        updatedAt: localDraft.updated_at,
        publishedUpdatedAt: published.updatedAt,
      };
    }
  }

  if (isSupabaseConfigured() && !isStrictLocalCmsStore()) {
    try {
      const supabase =
        getServiceRoleClient() ||
        (await createServerSupabaseClient().catch(() => null)) ||
        getSupabaseClient();
      if (supabase) {
        const { data } = await supabase
          .from("site_config")
          .select("config, updated_at")
          .eq("id", "draft")
          .maybeSingle();

        if (data?.config) {
          return {
            config: normalizeConfig(data.config as Partial<SiteConfig>),
            isDraft: true,
            updatedAt: data.updated_at,
            publishedUpdatedAt: published.updatedAt,
          };
        }
      }
    } catch {
      // Fallback cleanly to published
    }
  }

  return {
    config: published.config,
    isDraft: false,
    updatedAt: published.updatedAt,
    publishedUpdatedAt: published.updatedAt,
  };
}

/**
 * Invalidate server memory cache saat admin mempublikasikan perubahan baru.
 */
export function invalidatePublishedContentCache() {
  const cache = getPublishedCache();
  cache.snapshot = null;
  cache.updatedAt = undefined;
  cache.timestamp = 0;
}
