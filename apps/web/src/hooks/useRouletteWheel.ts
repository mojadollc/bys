import { useRef, useCallback, useEffect } from 'react';

// ── Animation State Machine ───────────────────────────────────────────────────
// States: IDLE → PREPARING → SPINNING → DECELERATING → STOPPING → COMPLETED
// Transitions are strictly controlled to prevent double-spin

export type WheelState = 'IDLE' | 'PREPARING' | 'SPINNING' | 'DECELERATING' | 'STOPPING' | 'COMPLETED';

export interface WheelAnimation {
  state: WheelState;
  angle: number;
  velocity: number;
  startAngle: number;
  targetAngle: number;
  startTime: number;
  duration: number;
  isComplete: boolean;
}

export function useRouletteWheel() {
  // ── Mutable refs for animation state (never trigger re-renders) ───────────
  const stateRef = useRef<WheelState>('IDLE');
  const angleRef = useRef(0);
  const velocityRef = useRef(0);
  const rafRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const startAngleRef = useRef<number>(0);
  const targetAngleRef = useRef<number>(0);
  const durationRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number>(0);
  
  // ── Guards to prevent duplicate animations ────────────────────────────────
  const spinGuardRef = useRef<string>('');  // Unique key for each spin session
  const snapGuardRef = useRef<string>('');  // Unique key for each snap session
  const isAnimatingRef = useRef(false);

  // ── Reset animation state ─────────────────────────────────────────────────
  const reset = useCallback(() => {
    stateRef.current = 'IDLE';
    angleRef.current = 0;
    velocityRef.current = 0;
    cancelAnimationFrame(rafRef.current);
    isAnimatingRef.current = false;
    spinGuardRef.current = '';
    snapGuardRef.current = '';
  }, []);

  // ── Start spin animation ──────────────────────────────────────────────────
  const startSpin = useCallback((speed: number, guardKey: string): boolean => {
    // Guard: prevent duplicate spins
    if (isAnimatingRef.current && spinGuardRef.current === guardKey) {
      return false;
    }
    
    // Guard: must be in IDLE or COMPLETED state to start new spin
    if (stateRef.current !== 'IDLE' && stateRef.current !== 'COMPLETED') {
      return false;
    }

    stateRef.current = 'SPINNING';
    isAnimatingRef.current = true;
    spinGuardRef.current = guardKey;
    velocityRef.current = speed; // initialise velocity so the RAF loop actually moves
    
    // Reset animation
    cancelAnimationFrame(rafRef.current);
    startTimeRef.current = performance.now();
    startAngleRef.current = angleRef.current;
    targetAngleRef.current = angleRef.current + (speed * 2 * Math.PI * 4); // 4 rotations at start
    durationRef.current = 0; // No duration limit for spin phase
    
    lastFrameTimeRef.current = startTimeRef.current;
    
    // Start RAF loop
    const spinFrame = (now: number) => {
      if (!isAnimatingRef.current) return;
      
      const dt = (now - lastFrameTimeRef.current) / 1000;
      lastFrameTimeRef.current = now;
      
      // Continue spinning at constant velocity
      angleRef.current += velocityRef.current * dt;
      
      rafRef.current = requestAnimationFrame(spinFrame);
    };
    
    rafRef.current = requestAnimationFrame(spinFrame);
    return true;
  }, []);

  // ── Decelerate to stop ────────────────────────────────────────────────────
  const startDeceleration = useCallback((targetAngle: number, duration: number, guardKey: string): boolean => {
    // Guard: must be in SPINNING state
    if (stateRef.current !== 'SPINNING') {
      return false;
    }
    
    // Guard: prevent duplicate deceleration for same session
    if (snapGuardRef.current === guardKey) {
      return false;
    }

    stateRef.current = 'DECELERATING';
    snapGuardRef.current = guardKey;
    
    cancelAnimationFrame(rafRef.current);
    startTimeRef.current = performance.now();
    startAngleRef.current = angleRef.current;
    targetAngleRef.current = targetAngle;
    durationRef.current = duration;
    velocityRef.current = 0; // Will be calculated in snap phase
    
    // Start deceleration RAF
    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
    
    const decelFrame = (now: number) => {
      if (!isAnimatingRef.current) return;
      
      const elapsed = now - startTimeRef.current;
      const t = Math.min(elapsed / durationRef.current, 1);
      const eased = easeOutCubic(t);
      
      // Interpolate angle
      const start = startAngleRef.current;
      const end = targetAngleRef.current;
      angleRef.current = start + (end - start) * eased;
      
      if (t < 1) {
        rafRef.current = requestAnimationFrame(decelFrame);
      } else {
        // Animation complete
        angleRef.current = targetAngleRef.current;
        stateRef.current = 'COMPLETED';
        isAnimatingRef.current = false;
      }
    };
    
    rafRef.current = requestAnimationFrame(decelFrame);
    return true;
  }, []);

  // ── Get current animation state ───────────────────────────────────────────
  const getAnimationState = useCallback((): WheelAnimation => {
    return {
      state: stateRef.current,
      angle: angleRef.current,
      velocity: velocityRef.current,
      startAngle: startAngleRef.current,
      targetAngle: targetAngleRef.current,
      startTime: startTimeRef.current,
      duration: durationRef.current,
      isComplete: stateRef.current === 'COMPLETED',
    };
  }, []);

  // ── Cleanup on unmount ────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      isAnimatingRef.current = false;
    };
  }, []);

  return {
    state: stateRef.current,
    angle: angleRef.current,
    isAnimating: isAnimatingRef.current,
    isComplete: stateRef.current === 'COMPLETED',
    reset,
    startSpin,
    startDeceleration,
    getAnimationState,
  };
}
