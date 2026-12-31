import { createContext, use, useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { getMe, logout } from '@/api/auth';
import { setAuthToken, setForbiddenHandler, setUnauthorizedHandler } from '@/api/client';
import { setCacheOwner } from '@/api/persist';
import { queryClient } from '@/api/query-client';
import type { User } from '@/api/types';
import { getSavedPushToken, savePushToken } from '@/notifications/push';
import { getItem, setItem } from './storage';

const TOKEN_KEY = 'session.token';
// The user is kept too, so the app opens straight away (and offline) before /me answers
const USER_KEY = 'session.user';
// Set the first time anyone signs in on this phone and kept after signing out,
// so a fresh install opens on Register and a returning member on Sign in
const SIGNED_IN_BEFORE_KEY = 'device.signedInBefore';

interface Session {
  isLoading: boolean;
  user: User | null;
  /** No one has ever signed in on this phone (e.g. the app was just installed), so show Register first. */
  isFirstTime: boolean;
  /** The most recent signed-in user, still set while the app moves away from signed-in screens. */
  lastUser: User | null;
  signIn: (token: string, user: User) => Promise<void>;
  signOut: () => Promise<void>;
  /** Signs out on this device only (the server has already ended the session), leaving a message for the sign-in screen. */
  signOutLocally: (notice?: string) => Promise<void>;
  /** A message for the signed-out screens, e.g. after the account was deleted. */
  notice: string | null;
  clearNotice: () => void;
  /** Replace the stored user, e.g. after the profile is edited. */
  setUser: (user: User) => void;
}

const SessionContext = createContext<Session | null>(null);

/** A user saved by an older version of the app had reminderFrequency ('off' meant no reminders) instead of remindersEnabled. */
function fromSaved(saved: User & { reminderFrequency?: string }): User {
  if (typeof saved.remindersEnabled === 'boolean') return saved;
  const { reminderFrequency, ...user } = saved;
  return { ...user, remindersEnabled: reminderFrequency !== 'off' };
}

export function useSession() {
  const session = use(SessionContext);
  if (!session) throw new Error('useSession must be used inside <SessionProvider>');
  return session;
}

/** The signed-in user. Only use inside screens that require sign-in. */
export function useUser(): User {
  const { user, lastUser } = useSession();
  const current = user ?? lastUser;
  if (!current) throw new Error('useUser called while signed out');
  return current;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUserState] = useState<User | null>(null);
  // Kept after sign-out, so screens still on their way out can render once more without crashing
  const [lastUser, setLastUser] = useState<User | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isFirstTime, setIsFirstTime] = useState(false);

  const clear = useCallback(async () => {
    setAuthToken(null);
    setUserState(null);
    // Don't leave one person's readings cached (in memory or saved on the phone) for the next person.
    // Unsent ticks are kept: they're only ever sent for the same user, after signing in again
    setCacheOwner(null);
    queryClient.clear();
    await Promise.all([setItem(TOKEN_KEY, null), setItem(USER_KEY, null)]);
  }, []);

  const setUser = useCallback((next: User) => {
    setUserState(next);
    setLastUser(next);
    setItem(USER_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const signIn = useCallback(
    async (token: string, next: User) => {
      setNotice(null);
      setAuthToken(token);
      setCacheOwner(next.id);
      await setItem(TOKEN_KEY, token);
      setIsFirstTime(false);
      setItem(SIGNED_IN_BEFORE_KEY, '1').catch(() => {});
      setUser(next);
    },
    [setUser],
  );

  const signOut = useCallback(async () => {
    // Tell the server (with this device's push token, so its reminders stop),
    // but sign out on this device even if that fails (e.g. offline)
    const pushToken = await getSavedPushToken().catch(() => null);
    await logout(pushToken ?? undefined).catch(() => {});
    await savePushToken(null).catch(() => {});
    await clear();
  }, [clear]);

  const signOutLocally = useCallback(
    async (message?: string) => {
      setNotice(message ?? null);
      // The server has already dropped this device's push token
      await savePushToken(null).catch(() => {});
      await clear();
    },
    [clear],
  );

  const clearNotice = useCallback(() => setNotice(null), []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clear().catch(() => {});
    });
    return () => setUnauthorizedHandler(null);
  }, [clear]);

  // A 403 can mean this user's role changed (e.g. admin access removed by another admin).
  // Refreshing the user hides the Admin tab, which moves them out of the admin screens.
  useEffect(() => {
    let refreshing = false;
    setForbiddenHandler(() => {
      if (refreshing) return;
      refreshing = true;
      getMe()
        .then(setUser)
        .catch(() => {})
        .finally(() => {
          refreshing = false;
        });
    });
    return () => setForbiddenHandler(null);
  }, [setUser]);

  // Restore the session saved on this device, then refresh the user in the background
  useEffect(() => {
    (async () => {
      try {
        const [token, savedUser, signedInBefore] = await Promise.all([
          getItem(TOKEN_KEY),
          getItem(USER_KEY),
          getItem(SIGNED_IN_BEFORE_KEY),
        ]);
        // Signed in on an app version from before this was saved: remember it now
        if (token && !signedInBefore) setItem(SIGNED_IN_BEFORE_KEY, '1').catch(() => {});
        if (!token || !savedUser) {
          setIsFirstTime(!token && !signedInBefore);
          setCacheOwner(null);
          return;
        }
        setAuthToken(token);
        const saved = fromSaved(JSON.parse(savedUser));
        setCacheOwner(saved.id);
        setUserState(saved);
        setLastUser(saved);
        // A 401 signs out via the unauthorized handler; any other failure (e.g. offline) keeps the saved user
        getMe()
          .then(setUser)
          .catch(() => {});
      } catch {
        await clear();
      } finally {
        setIsLoading(false);
      }
    })();
  }, [clear, setUser]);

  const value = useMemo(
    () => ({ isLoading, user, isFirstTime, lastUser, signIn, signOut, signOutLocally, notice, clearNotice, setUser }),
    [isLoading, user, isFirstTime, lastUser, signIn, signOut, signOutLocally, notice, clearNotice, setUser],
  );

  return <SessionContext value={value}>{children}</SessionContext>;
}
