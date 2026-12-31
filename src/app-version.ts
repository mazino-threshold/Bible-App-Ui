import Constants from 'expo-constants';
import { useSyncExternalStore } from 'react';

/** This build's version (app.json "version"), sent to the server with every request as X-App-Version. */
export const APP_VERSION = Constants.expoConfig?.version ?? '0.0.0';

// Set when the server says this version is too old. It stays set: the member has to update to carry on
let updateRequired = false;
const listeners = new Set<() => void>();

export function markUpdateRequired() {
  if (updateRequired) return;
  updateRequired = true;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** True once the server has said this app version must be updated before it can be used. */
export function useUpdateRequired(): boolean {
  return useSyncExternalStore(subscribe, () => updateRequired);
}
