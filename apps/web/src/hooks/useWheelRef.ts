import { useRef, useCallback } from 'react';

// ── Wheel Ref Interface ───────────────────────────────────────────────────────
export interface WheelRef {
  reset: () => void;
}

// ── Expose wheel reset function via ref ───────────────────────────────────────
export function useWheelRef() {
  const wheelRef = useRef<WheelRef | null>(null);

  const resetWheel = useCallback(() => {
    if (wheelRef.current) {
      wheelRef.current.reset();
    }
  }, []);

  return { wheelRef, resetWheel };
}
