import { QueryClient, focusManager } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';
import { watchNetwork } from '@/offline/network';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Screens show saved data at once and refresh quietly once it's a few minutes old
      staleTime: 3 * 60 * 1000,
      // Kept (and saved on the phone, see persist.ts) long enough to open the app offline days later
      gcTime: 7 * 24 * 60 * 60 * 1000,
      // ApiErrors like 401/404 won't fix themselves; only retry once for flaky connections
      retry: 1,
    },
    mutations: {
      // Fail straight away when offline (with a message) rather than waiting silently for the connection
      networkMode: 'always',
    },
  },
});

// Refetch when the app comes back to the foreground, e.g. the next morning (web does this by itself)
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
}

watchNetwork();
