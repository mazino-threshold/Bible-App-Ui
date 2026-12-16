import { useSyncExternalStore } from 'react';

export interface Toast {
  id: number;
  message: string;
}

let current: Toast | null = null;
let nextId = 1;
const listeners = new Set<() => void>();

function emit(toast: Toast | null) {
  current = toast;
  listeners.forEach((listener) => listener());
}

/** Shows a short message at the bottom of the screen (from anywhere, not just components). */
export function showToast(message: string) {
  emit({ id: nextId++, message });
}

export function hideToast(id: number) {
  if (current?.id === id) emit(null);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useToast() {
  return useSyncExternalStore(subscribe, () => current);
}
