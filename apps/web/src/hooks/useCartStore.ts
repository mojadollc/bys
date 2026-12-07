import { useSyncExternalStore } from 'react';

type Listener = () => void;

let count = 0;
const listeners = new Set<Listener>();

function subscribe(l: Listener) {
  listeners.add(l);
  return () => listeners.delete(l);
}
function getSnapshot() { return count; }

export function setCartCount(n: number) {
  if (n === count) return;
  count = n;
  listeners.forEach((l) => l());
}

// Selector-based hook — mirrors zustand API used in MobileNav
export function useCartStore<T>(selector: (s: { count: number }) => T): T {
  return selector({ count: useSyncExternalStore(subscribe, getSnapshot, getSnapshot) });
}
