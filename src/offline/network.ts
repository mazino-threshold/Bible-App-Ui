import { onlineManager } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/**
 * Tells React Query when the phone goes on or offline: queries pause instead of failing, refetch when the
 * connection comes back, and the offline banner and tick queue follow the same state.
 * Only isConnected is used: Android reports isInternetReachable false on some working networks (VPNs, etc.).
 * Web keeps React Query's own browser online/offline events.
 */
export function watchNetwork() {
  if (Platform.OS === 'web') return;
  onlineManager.setEventListener((setOnline) => {
    const update = (state: Network.NetworkState) => setOnline(state.isConnected !== false);
    Network.getNetworkStateAsync().then(update, () => {});
    const subscription = Network.addNetworkStateListener(update);
    return () => subscription.remove();
  });
}

export function useIsOnline() {
  return useSyncExternalStore(
    (listener) => onlineManager.subscribe(listener),
    () => onlineManager.isOnline(),
  );
}
