export interface ClientCacheEntry<T> {
  data: T;
  version: string | null;
  cachedAt: number;
}

export interface CreateClientCacheOptions {
  namespace: string;
  staleTimeMs?: number;
  gcTimeMs?: number;
  persist?: boolean;
}

const CACHE_KEY_PREFIX = "aureva.cache.v1:";
const clearRegistry = new Set<() => void>();

export function clearAllRegisteredClientCaches(): void {
  clearRegistry.forEach((clearFn) => clearFn());
  if (typeof window !== "undefined") {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (
          key &&
          (key.startsWith(CACHE_KEY_PREFIX) ||
            key.startsWith("aureva.wardrobe.cache.v1:"))
        ) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => window.localStorage.removeItem(key));
    } catch {
      // Ignore storage errors
    }
  }
}

/**
 * Standard client-side cache for all AUREVA data modules:
 * - In-memory cache with configurable staleTime & gcTime
 * - In-flight request deduplication
 * - Optional localStorage persistence keyed by scope (e.g. userId or city)
 * - Optional lightweight version/updated_at check before full refetch
 * - Automatic registry cleanup on user logout
 */
export function createClientResourceCache<T>({
  namespace,
  staleTimeMs = 3 * 60 * 1000, // 3 minutes
  gcTimeMs = 20 * 60 * 1000, // 20 minutes
  persist = true,
}: CreateClientCacheOptions) {
  const memory = new Map<string, ClientCacheEntry<T>>();
  const gcTimers = new Map<string, number>();
  const inFlight = new Map<string, Promise<ClientCacheEntry<T>>>();

  const storageKey = (scope: string) =>
    `${CACHE_KEY_PREFIX}${namespace}:${scope}`;

  const scheduleGc = (scope: string) => {
    if (typeof window === "undefined") return;
    const prev = gcTimers.get(scope);
    if (prev) window.clearTimeout(prev);
    const timer = window.setTimeout(() => {
      memory.delete(scope);
      gcTimers.delete(scope);
    }, gcTimeMs);
    gcTimers.set(scope, timer);
  };

  const read = (scope: string): ClientCacheEntry<T> | null => {
    const inMem = memory.get(scope);
    if (inMem) {
      scheduleGc(scope);
      return inMem;
    }
    if (!persist || typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(storageKey(scope));
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<ClientCacheEntry<T>>;
      if (parsed.data === undefined || typeof parsed.cachedAt !== "number") {
        return null;
      }
      const entry: ClientCacheEntry<T> = {
        data: parsed.data,
        version: parsed.version ?? null,
        cachedAt: parsed.cachedAt,
      };
      memory.set(scope, entry);
      scheduleGc(scope);
      return entry;
    } catch {
      return null;
    }
  };

  const write = (scope: string, entry: ClientCacheEntry<T>) => {
    memory.set(scope, entry);
    scheduleGc(scope);
    if (!persist || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(storageKey(scope), JSON.stringify(entry));
    } catch {
      // Ignore storage quota errors
    }
  };

  const invalidate = (scope: string) => {
    memory.delete(scope);
    const timer = gcTimers.get(scope);
    if (timer && typeof window !== "undefined") {
      window.clearTimeout(timer);
    }
    gcTimers.delete(scope);
    if (persist && typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(storageKey(scope));
      } catch {
        // Ignore storage errors
      }
    }
  };

  const clearNamespace = () => {
    memory.clear();
    if (typeof window !== "undefined") {
      gcTimers.forEach((t) => window.clearTimeout(t));
      gcTimers.clear();
      if (persist) {
        try {
          const prefix = `${CACHE_KEY_PREFIX}${namespace}:`;
          const keysToRemove: string[] = [];
          for (let i = 0; i < window.localStorage.length; i += 1) {
            const k = window.localStorage.key(i);
            if (k && k.startsWith(prefix)) keysToRemove.push(k);
          }
          keysToRemove.forEach((k) => window.localStorage.removeItem(k));
        } catch {
          // Ignore storage errors
        }
      }
    }
  };

  clearRegistry.add(clearNamespace);

  async function getOrFetch({
    scope,
    fetcher,
    checkVersion,
    forceRefresh = false,
  }: {
    scope: string;
    fetcher: () => Promise<{ data: T; version?: string | null }>;
    checkVersion?: () => Promise<string | null>;
    forceRefresh?: boolean;
  }): Promise<ClientCacheEntry<T>> {
    const existing = read(scope);

    if (
      !forceRefresh &&
      existing &&
      Date.now() - existing.cachedAt < staleTimeMs
    ) {
      return existing;
    }

    const dedupeKey = `${scope}:${forceRefresh ? "force" : "revalidate"}`;
    const pending = inFlight.get(dedupeKey);
    if (pending) return pending;

    const promise = (async () => {
      if (!forceRefresh && existing && checkVersion) {
        try {
          const remoteVersion = await checkVersion();
          if (remoteVersion !== null && remoteVersion === existing.version) {
            const refreshed: ClientCacheEntry<T> = {
              ...existing,
              cachedAt: Date.now(),
            };
            write(scope, refreshed);
            return refreshed;
          }
        } catch {
          // Fall back to full fetch if version check fails
        }
      }

      const result = await fetcher();
      const entry: ClientCacheEntry<T> = {
        data: result.data,
        version: result.version ?? null,
        cachedAt: Date.now(),
      };
      write(scope, entry);
      return entry;
    })().finally(() => {
      inFlight.delete(dedupeKey);
    });

    inFlight.set(dedupeKey, promise);
    return promise;
  }

  return {
    getSync: (scope: string) => read(scope)?.data ?? null,
    getOrFetch,
    invalidate,
    clearNamespace,
  };
}
