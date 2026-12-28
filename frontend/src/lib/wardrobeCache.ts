import {
  fetchWardrobeItemsApi,
  fetchWardrobeMetaApi,
  type ApiWardrobeItem,
} from "@/lib/api";
import {
  clearAllRegisteredClientCaches,
  createClientResourceCache,
} from "@/lib/clientCache";

export const WARDROBE_STALE_TIME_MS = 3 * 60 * 1000; // 3 minutes
export const WARDROBE_GC_TIME_MS = 20 * 60 * 1000; // 20 minutes

export interface WardrobeCacheEntry {
  items: ApiWardrobeItem[];
  latestUpdatedAt: string | null;
  itemCount: number;
  cachedAt: number;
}

const wardrobeResourceCache = createClientResourceCache<ApiWardrobeItem[]>({
  namespace: "wardrobe",
  staleTimeMs: WARDROBE_STALE_TIME_MS,
  gcTimeMs: WARDROBE_GC_TIME_MS,
  persist: true,
});

function computeVersion(
  latestUpdatedAt: string | null,
  itemCount: number,
): string {
  return `${latestUpdatedAt ?? "none"}:${itemCount}`;
}

function computeLatestUpdatedAt(items: ApiWardrobeItem[]): string | null {
  let latest: string | null = null;
  for (const item of items) {
    const ts = item.updated_at || item.created_at;
    if (ts && (!latest || ts > latest)) {
      latest = ts;
    }
  }
  return latest;
}

export function getCachedWardrobeSync(userId: string): ApiWardrobeItem[] | null {
  if (!userId) return null;
  return wardrobeResourceCache.getSync(userId);
}

export async function loadWardrobeWithCache({
  userId,
  accessToken,
  forceRefresh = false,
}: {
  userId: string;
  accessToken: string;
  forceRefresh?: boolean;
}): Promise<WardrobeCacheEntry> {
  const entry = await wardrobeResourceCache.getOrFetch({
    scope: userId,
    forceRefresh,
    checkVersion: async () => {
      const meta = await fetchWardrobeMetaApi(accessToken);
      return computeVersion(meta.latestUpdatedAt, meta.itemCount);
    },
    fetcher: async () => {
      const { items } = await fetchWardrobeItemsApi(accessToken);
      const latestUpdatedAt = computeLatestUpdatedAt(items);
      return {
        data: items,
        version: computeVersion(latestUpdatedAt, items.length),
      };
    },
  });

  return {
    items: entry.data,
    latestUpdatedAt: computeLatestUpdatedAt(entry.data),
    itemCount: entry.data.length,
    cachedAt: entry.cachedAt,
  };
}

export function invalidateWardrobeCache(userId: string): void {
  if (!userId) return;
  wardrobeResourceCache.invalidate(userId);
}

export function clearAllWardrobeCaches(): void {
  clearAllRegisteredClientCaches();
}
