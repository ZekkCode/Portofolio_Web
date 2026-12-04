type GitHubRepoCacheEntry = {
  count: number;
  timestamp: number;
  inflight: Promise<number> | null;
};

const GLOBAL_GITHUB_CACHE_KEY = "__zekkGithubRepoCache" as const;
const GITHUB_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

function getCacheMap(): Map<string, GitHubRepoCacheEntry> {
  const g = globalThis as typeof globalThis & {
    [GLOBAL_GITHUB_CACHE_KEY]?: Map<string, GitHubRepoCacheEntry>;
  };
  if (!g[GLOBAL_GITHUB_CACHE_KEY]) {
    g[GLOBAL_GITHUB_CACHE_KEY] = new Map();
  }
  return g[GLOBAL_GITHUB_CACHE_KEY];
}

/**
 * Fetches the live public repository count for a GitHub username with:
 * - 1-hour in-memory cache + in-flight deduplication (0ms when warm)
 * - Fast 1.2s timeout so cold SSR never stalls TTFB
 * - Graceful fallback to the provided baseline count when offline or rate-limited
 */
export async function fetchGitHubPublicReposCount(
  username = "ZekkCode",
  fallback = 40
): Promise<number> {
  const cleanUser = (username || "ZekkCode").trim().replace(/^@/, "");
  if (!/^[a-zA-Z0-9-]{1,39}$/.test(cleanUser)) {
    return fallback;
  }

  const cacheMap = getCacheMap();
  const key = cleanUser.toLowerCase();
  const existing = cacheMap.get(key);
  const now = Date.now();

  if (existing && now - existing.timestamp < GITHUB_CACHE_TTL_MS) {
    return existing.count;
  }
  if (existing?.inflight) {
    // If we already have a previous cached value, serve it immediately (SWR) instead of blocking TTFB
    if (existing.timestamp > 0) return existing.count;
    return existing.inflight;
  }

  const run = async (): Promise<number> => {
    try {
      const headers: Record<string, string> = {
        Accept: "application/vnd.github+json",
        "User-Agent": "zakariamp-portfolio",
      };
      const token = process.env.GITHUB_TOKEN?.trim();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(cleanUser)}`, {
        headers,
        signal: AbortSignal.timeout(500),
        next: { revalidate: 3600 },
      });
      if (!res.ok) {
        return existing?.count ?? fallback;
      }
      const data = (await res.json()) as { public_repos?: unknown };
      if (typeof data.public_repos === "number" && Number.isFinite(data.public_repos) && data.public_repos > 0) {
        cacheMap.set(key, {
          count: data.public_repos,
          timestamp: Date.now(),
          inflight: null,
        });
        return data.public_repos;
      }
      return existing?.count ?? fallback;
    } catch {
      return existing?.count ?? fallback;
    }
  };

  const promise = run().finally(() => {
    const cur = cacheMap.get(key);
    if (cur && cur.inflight === promise) {
      cur.inflight = null;
    }
  });

  cacheMap.set(key, {
    count: existing?.count ?? fallback,
    timestamp: existing?.timestamp ?? 0,
    inflight: promise,
  });

  // Stale-While-Revalidate: return stale cached count immediately without blocking SSR
  if (existing && existing.timestamp > 0) {
    return existing.count;
  }

  return promise;
}
