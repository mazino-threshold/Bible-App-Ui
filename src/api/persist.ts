import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PersistedClient, Persister, PersistQueryClientOptions } from '@tanstack/react-query-persist-client';

/*
 * Saves selected query data on the phone so screens open straight away (and offline) from what was
 * last loaded, then refresh in the background. The saved data is tagged with the signed-in user and
 * is never restored for anyone else.
 */

const STORAGE_KEY = 'query-cache.v1';
const WRITE_DELAY_MS = 1000;

/** Queries worth keeping between launches, by the first part of their key. */
const PERSISTED_QUERIES = new Set(['my-week', 'community-links', 'schedule', 'today-passage']);

/** undefined until the session has worked out who (if anyone) is signed in. */
let owner: string | null | undefined;
let ownerKnown: () => void;
const ownerReady = new Promise<void>((resolve) => {
  ownerKnown = resolve;
});

let pending: PersistedClient | null = null;
let writeTimer: ReturnType<typeof setTimeout> | null = null;

/** Called by the session: who the cached data belongs to. null (signed out) deletes what's saved. */
export function setCacheOwner(userId: string | null) {
  const changed = owner !== undefined && owner !== userId;
  owner = userId;
  ownerKnown();
  if (!userId || changed) removeSaved();
}

function removeSaved() {
  if (writeTimer) clearTimeout(writeTimer);
  writeTimer = null;
  pending = null;
  AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
}

function write() {
  writeTimer = null;
  if (!pending || !owner) return;
  const data = JSON.stringify({ userId: owner, client: pending });
  pending = null;
  AsyncStorage.setItem(STORAGE_KEY, data).catch(() => {});
}

const persister: Persister = {
  // Called on every cache change, so writes are batched (at most one a second)
  persistClient(client) {
    if (!owner) return;
    pending = client;
    writeTimer ??= setTimeout(write, WRITE_DELAY_MS);
  },
  async restoreClient() {
    await ownerReady;
    if (!owner) return undefined;
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    return saved?.userId === owner ? (saved.client as PersistedClient) : undefined;
  },
  removeClient: removeSaved,
};

export const persistOptions: Omit<PersistQueryClientOptions, 'queryClient'> = {
  persister,
  // Long enough to open the app offline after a weekend away
  maxAge: 7 * 24 * 60 * 60 * 1000,
  buster: 'v1',
  dehydrateOptions: {
    shouldDehydrateQuery: (query) =>
      query.state.status === 'success' && PERSISTED_QUERIES.has(String(query.queryKey[0])),
  },
};
