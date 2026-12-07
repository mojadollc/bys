'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { authApi, type LiveDrawState, type ActivityLogEntry } from '@/lib/auth/api';
import { useSoundEngine } from '@/hooks/useSoundEngine';
import { createWheelAudio, type WheelAudio } from '@/hooks/wheelAudio';
import { Trophy, Radio, Loader2, CheckCircle2, ShieldCheck, Camera, UserCheck, Play, Eye, Flag, Clock, Volume2, VolumeX } from 'lucide-react';
import { isSoundEnabled, setSoundEnabled } from '@/hooks/useSoundEngine';

function pad(n: number) { return String(n).padStart(4, '0'); }
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

// ── Brand colors ──────────────────────────────────────────────────────────────
const BRAND = { gold: '#F0AE02', orange: '#E6603A', pink: '#FF2878', blue: '#3997FF', purple: '#8338EC', yellow: '#FFBE0B' };

// ── Activity Log ──────────────────────────────────────────────────────────────

const LOG_ICONS: Record<string, React.ReactNode> = {
  EVENT_CREATED:       <Flag className="w-3.5 h-3.5 text-blue-400" />,
  SNAPSHOT_TAKEN:      <Camera className="w-3.5 h-3.5 text-indigo-400" />,
  WITNESS_ADDED:       <UserCheck className="w-3.5 h-3.5 text-violet-400" />,
  WITNESS_APPROVED:    <UserCheck className="w-3.5 h-3.5 text-emerald-400" />,
  LEGAL_AUTH_RECORDED: <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />,
  DRAW_STARTED:        <Radio className="w-3.5 h-3.5 text-red-400" />,
  TICKET_PICKED:       <Play className="w-3.5 h-3.5 text-brand-400" />,
  WINNER_REVEALED:     <Eye className="w-3.5 h-3.5 text-amber-400" />,
  DRAW_COMPLETED:      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />,
};

function ActivityLog({ eventId }: { eventId: string }) {
  const [entries, setEntries] = useState<ActivityLogEntry[]>([]);
  const [newSeqs, setNewSeqs] = useState<Set<number>>(new Set());
  const prevLen  = useRef(0);
  const bottomRef = useRef<HTMLDivElement>(null);

  const poll = useCallback(async () => {
    try {
      const log = await authApi.getActivityLog(eventId);
      if (log.entries.length > prevLen.current) {
        const added = new Set(log.entries.slice(prevLen.current).map((e) => e.seq));
        setNewSeqs(added);
        setTimeout(() => setNewSeqs(new Set()), 3000);
        prevLen.current = log.entries.length;
        setEntries(log.entries);
        setTimeout(() => {
          const container = bottomRef.current?.parentElement;
          container?.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
        }, 100);
      }
    } catch { /* silent */ }
  }, [eventId]);

  useEffect(() => { poll(); const id = setInterval(poll, 3000); return () => clearInterval(id); }, [poll]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-dark-700 flex-shrink-0">
        <ShieldCheck className="w-4 h-4 text-emerald-400" />
        <span className="text-xs font-bold text-white uppercase tracking-widest">Live Transparency Log</span>
        <span className="ml-auto text-xs text-dark-400">{entries.length} actions</span>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2 min-h-0">
        {entries.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-dark-500">
            <Clock className="w-6 h-6" />
            <p className="text-xs">Waiting for draw activity…</p>
          </div>
        )}
        {entries.map((e) => (
          <div key={e.seq} className={`rounded-xl border px-3 py-2.5 space-y-1.5 transition-all duration-500 ${
            newSeqs.has(e.seq)
              ? 'border-brand-500/60 bg-brand-500/10 shadow-lg shadow-brand-500/10'
              : 'border-dark-700 bg-dark-800/60'
          }`}>
            <div className="flex items-center gap-2">
              <span className="flex-shrink-0">{LOG_ICONS[e.type] ?? <Clock className="w-3.5 h-3.5 text-dark-400" />}</span>
              <span className="text-white text-xs font-semibold leading-tight flex-1">{e.label}</span>
              <span className="text-dark-500 text-xs font-mono flex-shrink-0">{fmtTime(e.at)}</span>
            </div>
            <p className="text-dark-300 text-xs leading-relaxed pl-5">{e.detail}</p>
            {e.proof && (
              <p className="text-dark-500 text-xs font-mono break-all leading-tight pl-5">
                🔐 {e.proof.length > 40 ? `${e.proof.slice(0, 20)}…${e.proof.slice(-12)}` : e.proof}
              </p>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <div className="px-3 py-2 border-t border-dark-700 flex-shrink-0">
        <p className="text-dark-500 text-xs text-center">Every admin action is recorded here in real-time</p>
      </div>
    </div>
  );
}

// ── Roulette Wheel ────────────────────────────────────────────────────────────

const SEGMENTS = 16;
const TWO_PI   = Math.PI * 2;

function padTicket(n: number, max: number) {
  const digits = max >= 10000 ? 5 : 4;
  return String(n).padStart(digits, '0');
}

const SEG_COLORS = [
  '#06B6D4', '#22C55E', '#0EA5E9', '#06B6D4',
  '#16A34A', '#22C55E', '#0284C7', '#0EA5E9',
  '#06B6D4', '#22C55E', '#0EA5E9', '#06B6D4',
  '#16A34A', '#22C55E', '#0284C7', '#0EA5E9',
];
const SEG_TEXT_COLORS = [
  '#ffffff', '#064E3B', '#ffffff', '#ffffff',
  '#ffffff', '#064E3B', '#ffffff', '#ffffff',
  '#ffffff', '#064E3B', '#ffffff', '#ffffff',
  '#ffffff', '#064E3B', '#ffffff', '#ffffff',
];

// Build 16 unique random ticket numbers sampled from the full range [1..maxTicket]
function buildWheelNums(maxTicket: number): number[] {
  const nums: number[] = [];
  const seen = new Set<number>();
  const count = Math.min(SEGMENTS, maxTicket);
  while (nums.length < count) {
    const n = Math.floor(Math.random() * maxTicket) + 1;
    if (!seen.has(n)) { seen.add(n); nums.push(n); }
  }
  return nums;
}

// Sample only eligible tickets; repeat valid entries when the pool is smaller than the wheel.
function sampleFromPool(pool: number[] | undefined, maxTicket: number): number[] {
  if (!pool?.length) return buildWheelNums(maxTicket);
  if (pool.length < SEGMENTS) return Array.from({ length: SEGMENTS }, (_, index) => pool[index % pool.length]!);
  const sample = pool.slice(0, SEGMENTS);
  for (let i = SEGMENTS; i < pool.length; i++) {
    const j = Math.floor(Math.random() * (i + 1));
    if (j < SEGMENTS) sample[j] = pool[i]!;
  }
  return sample;
}

function RouletteWheel({
  totalTickets,
  ticketNumbers,
  running,
  slowdown,
  onTick,
  landingTarget,
  drawingSequence,
  sessionKey,
  highlightWhenStopped,
  hideNumbers,
  idle,
  wheelSpeed = 4,
  onSnapDone,
}: {
  totalTickets: number;
  ticketNumbers?: number[];
  drawingSequence?: number[];
  sessionKey?: string | null;
  running: boolean;
  slowdown: number;
  onTick?: (isSlow: boolean) => void;
  landingTarget?: number | null;
  highlightWhenStopped?: boolean;
  hideNumbers?: boolean;
  idle?: boolean;
  wheelSpeed?: number;
  onSnapDone?: () => void;
}) {
  const max = totalTickets;
  // Use actual ticket numbers from API if provided, otherwise generate random sample
  const [nums, setNums] = useState<number[]>(() =>
    sampleFromPool(ticketNumbers, totalTickets)
  );

  const angleRef        = useRef(0);
  const velRef          = useRef(TWO_PI * wheelSpeed);
  const rafRef          = useRef<number>(0);
  const lastTRef        = useRef<number>(0);
  const reshuffleRef    = useRef<number>(0);
  const lockedRef       = useRef(false);
  const prevSegRef      = useRef(-1);
  const pointerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioRef        = useRef<WheelAudio | null>(null);
  const snapStartVelRef = useRef(0);
  const wasRunningRef   = useRef(false);
  const startedSessionRef = useRef<string | null>(null);
  const stoppedRef      = useRef(false);
  const snappingRef     = useRef(false);
  const snapTargetRef   = useRef<number | null>(null);
  const winIdxRef       = useRef<number>(-1);

  // ── Stable refs for values that change frequently — RAF loops read these
  // directly so the effects never need to re-run when they change ──────────
  const slowdownRef       = useRef(slowdown);
  const wheelSpeedRef     = useRef(wheelSpeed);
  const onTick_Ref        = useRef(onTick);
  const onSnapDone_Ref    = useRef(onSnapDone);
  const totalTicketsRef   = useRef(totalTickets);
  const ticketNumbersRef  = useRef(ticketNumbers);
  const drawingSequenceRef = useRef(drawingSequence);
  useEffect(() => { drawingSequenceRef.current = drawingSequence; }, [drawingSequence]);
  useEffect(() => { slowdownRef.current      = slowdown;       }, [slowdown]);
  useEffect(() => { wheelSpeedRef.current    = wheelSpeed;     }, [wheelSpeed]);
  useEffect(() => { onTick_Ref.current       = onTick;         }, [onTick]);
  useEffect(() => { onSnapDone_Ref.current   = onSnapDone;     }, [onSnapDone]);
  useEffect(() => { totalTicketsRef.current  = totalTickets;   }, [totalTickets]);
  useEffect(() => { ticketNumbersRef.current = ticketNumbers;  }, [ticketNumbers]);

  const [displayAngle, setDisplayAngle] = useState(0);
  const [landingNum, setLandingNum]     = useState<number | null>(null);
  const [studTick, setStudTick]         = useState(0);
  const [segBlink, setSegBlink]         = useState(false);
  const [pointerDeg, setPointerDeg]     = useState(0);
  const [glowPulse, setGlowPulse]       = useState(false);
  const glowPulseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // kickPointer lives in a ref so snap/spin RAF closures never capture a stale version
  const kickPointerRef = useRef((isSlow: boolean) => {
    if (pointerTimerRef.current) clearTimeout(pointerTimerRef.current);
    const deflect  = isSlow ? -28 : -14;
    const snapBack = isSlow ? 240 : 90;
    setPointerDeg(deflect);
    pointerTimerRef.current = setTimeout(() => {
      setPointerDeg(6);
      setTimeout(() => setPointerDeg(0), 60);
    }, snapBack);
    setGlowPulse(true);
    if (glowPulseTimer.current) clearTimeout(glowPulseTimer.current);
    glowPulseTimer.current = setTimeout(() => setGlowPulse(false), isSlow ? 200 : 70);
    audioRef.current?.playTick(isSlow);
    onTick_Ref.current?.(isSlow);
  });

  useEffect(() => {
    const id = setInterval(() => setStudTick((n) => n + 1), 120);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!highlightWhenStopped || running) return;
    const id = setInterval(() => setSegBlink((b) => !b), 300);
    return () => clearInterval(id);
  }, [highlightWhenStopped, running]);

  // ── running transition: only react to true→false / false→true edges ──────
  useEffect(() => {
    if (running && !wasRunningRef.current) {
      const sessionIdentity = sessionKey ?? 'legacy-session';
      if (startedSessionRef.current === sessionIdentity) return;
      startedSessionRef.current = sessionIdentity;
      wasRunningRef.current = true;
      cancelAnimationFrame(rafRef.current);
      audioRef.current?.dispose();
      audioRef.current = createWheelAudio();
      audioRef.current?.startMotor(1200);
      setNums(sampleFromPool(ticketNumbersRef.current, totalTicketsRef.current));
      velRef.current = TWO_PI * wheelSpeedRef.current;
      setLandingNum(null);
      reshuffleRef.current = 0;
      lockedRef.current = false;
      snapTargetRef.current = null;
      snappingRef.current = false;
      stoppedRef.current = false;  // reset for new prize draw
      winIdxRef.current = -1;
      prevSegRef.current = -1;
      setPointerDeg(0);

      // ── Single persistent spin RAF — reads slowdownRef/wheelSpeedRef directly ──
      lastTRef.current = performance.now();
      const segAngle = TWO_PI / SEGMENTS;
      function spinFrame(now: number) {
        // Stop immediately if running was set to false — do NOT drain
        if (!wasRunningRef.current) return;
        const dt = Math.min((now - lastTRef.current) / 1000, 0.05);
        lastTRef.current = now;
        const sd = slowdownRef.current;
        const targetVel = TWO_PI * wheelSpeedRef.current * Math.max(0, 1 - sd);
        velRef.current += (targetVel - velRef.current) * Math.min(dt * 2.2, 1);
        angleRef.current += velRef.current * dt;
        setDisplayAngle(angleRef.current % TWO_PI);
        if (sd > 0.05) {
          const pitch = 28 + (220 - 28) * Math.pow(Math.max(0, 1 - sd), 1.6);
          audioRef.current?.setMotorPitch(Math.max(pitch, 28), 180);
        }
        const seg = Math.floor(((angleRef.current % TWO_PI) + TWO_PI) % TWO_PI / segAngle);
        if (seg !== prevSegRef.current) { prevSegRef.current = seg; kickPointerRef.current(sd > 0.35); }
        if (sd < 0.25) {
          reshuffleRef.current += dt;
          const interval = 0.06 + sd * 0.5;
          if (reshuffleRef.current >= interval) {
            reshuffleRef.current = 0;
            setNums(sampleFromPool(ticketNumbersRef.current, totalTicketsRef.current));
          }
        }
        rafRef.current = requestAnimationFrame(spinFrame);
      }
      rafRef.current = requestAnimationFrame(spinFrame);

    } else if (!running && wasRunningRef.current) {
      wasRunningRef.current = false;
      // Cancel the spin RAF immediately — prevents spin frames from racing with snap frames
      cancelAnimationFrame(rafRef.current);
      audioRef.current?.stopMotor();
    }
  }, [running]); // ← only [running] — slowdown/wheelSpeed changes NEVER restart this effect

  // ── landingTarget: set up snap once, guarded by lockedRef ────────────────
  useEffect(() => {
    // Guard: running must be false AND spin RAF must be stopped (wasRunningRef is false)
    // AND lockedRef must be false (no snap already in progress)
    if (!landingTarget || running || wasRunningRef.current || lockedRef.current || stoppedRef.current) return;
    
    lockedRef.current = true;
    const committedSequence = drawingSequenceRef.current ?? [];
    const newNums = committedSequence.length
      ? committedSequence.slice(0, SEGMENTS)
      : sampleFromPool(ticketNumbersRef.current, totalTicketsRef.current);
    while (newNums.length < SEGMENTS && committedSequence.length > 0) {
      newNums.push(committedSequence[newNums.length % committedSequence.length]!);
    }
    if (!newNums.includes(landingTarget)) newNums[0] = landingTarget;
    const winIdx = Math.max(0, newNums.indexOf(landingTarget));
    setNums(newNums);
    winIdxRef.current = winIdx;
    const segAngle = TWO_PI / SEGMENTS;
    const segCenterAngle = winIdx * segAngle + segAngle / 2 - Math.PI / 2;
    const pointerAngle = -Math.PI / 2;
    const deltaToWinningSlice = ((pointerAngle - segCenterAngle - angleRef.current) % TWO_PI + TWO_PI) % TWO_PI;
    const minimumTravel = 6 * TWO_PI;
    const delta = deltaToWinningSlice + Math.max(0, Math.ceil((minimumTravel - deltaToWinningSlice) / TWO_PI)) * TWO_PI;
    snapTargetRef.current = angleRef.current + delta;
    snapStartVelRef.current = Math.max(velRef.current, 0.1);
    snappingRef.current = true;
    setLandingNum(landingTarget);

    // ── Single snap RAF — no external deps, reads only refs ──────────────
    cancelAnimationFrame(rafRef.current);
    const target   = snapTargetRef.current;
    const startAngle = angleRef.current;
    const distance = target - startAngle;
    const DURATION = Math.min(4000, Math.max(1800, (distance / (snapStartVelRef.current + 0.5)) * 900));
    const sa = TWO_PI / SEGMENTS;
    let snapStart: number | null = null;

    function easeDecel(t: number) { return 1 - Math.pow(1 - t, 3); }

    function snapFrame(now: number) {
      if (!snappingRef.current) return;
      if (snapStart === null) snapStart = now;
      const t = Math.min((now - snapStart) / DURATION, 1);
      const angle = startAngle + distance * easeDecel(t);
      angleRef.current = angle;
      setDisplayAngle(angle % TWO_PI);
      const seg = Math.floor(((angle % TWO_PI) + TWO_PI) % TWO_PI / sa);
      if (seg !== prevSegRef.current) { prevSegRef.current = seg; kickPointerRef.current(t > 0.4); }
      if (audioRef.current && t < 0.98) {
        const pitch = 28 + (220 - 28) * Math.pow(1 - easeDecel(t), 1.4);
        audioRef.current.setMotorPitch(Math.max(pitch, 28), 120);
      }
      if (t < 1) {
        rafRef.current = requestAnimationFrame(snapFrame);
      } else {
        angleRef.current = target;
        setDisplayAngle(target % TWO_PI);
        snappingRef.current = false;
        stoppedRef.current  = true;
        kickPointerRef.current(true);
        audioRef.current?.stopMotor();
        audioRef.current?.playCelebration();
        setTimeout(() => { audioRef.current?.dispose(); audioRef.current = null; }, 3600);
        onSnapDone_Ref.current?.();
      }
    }
    rafRef.current = requestAnimationFrame(snapFrame);
  }, [landingTarget, running]); // ← no kickPointer/totalTickets/onSnapDone — all via refs

  // ── Idle mode: slow auto-spin with no audio ──────────────────────────────
  const idleRafRef = useRef<number>(0);
  const idleAngleRef = useRef(0);
  const [idleAngle, setIdleAngle] = useState(0);
  const [idleLitMap, setIdleLitMap] = useState<boolean[]>(() => Array.from({ length: 20 }, () => true));
  const idleLightTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!idle || running) return;
    // Slow constant spin
    let last = performance.now();
    function frame(now: number) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      idleAngleRef.current = (idleAngleRef.current + TWO_PI * 0.18 * dt) % TWO_PI;
      setIdleAngle(idleAngleRef.current);
      idleRafRef.current = requestAnimationFrame(frame);
    }
    idleRafRef.current = requestAnimationFrame(frame);
    // Random light show: every 120ms pick a random pattern
    idleLightTimer.current = setInterval(() => {
      const PATTERNS = [
        // chase forward
        (i: number, t: number) => (i + t) % 4 !== 0,
        // chase backward
        (i: number, t: number) => (20 - i + t) % 4 !== 0,
        // alternating pairs
        (i: number, t: number) => Math.floor((i + t) / 2) % 2 === 0,
        // every other
        (i: number, t: number) => (i + t) % 2 === 0,
        // all on
        () => true,
        // random sparkle
        () => Math.random() > 0.35,
      ];
      const tick = Math.floor(Date.now() / 120);
      const patternIdx = Math.floor(tick / 8) % PATTERNS.length;
      const fn = PATTERNS[patternIdx]!;
      setIdleLitMap(Array.from({ length: 20 }, (_, i) => fn(i, tick % 8)));
    }, 120);
    return () => {
      cancelAnimationFrame(idleRafRef.current);
      if (idleLightTimer.current) clearInterval(idleLightTimer.current);
    };
  }, [idle, running]);

  const SIZE = 540; const CANVAS = SIZE + 80; const OFFSET = 40;
  const CCX = SIZE / 2 + OFFSET; const CCY = SIZE / 2 + OFFSET;
  const R = SIZE / 2 - 18; const RIM = R + 12;
  const segAngle = TWO_PI / SEGMENTS;

  // Chase offset: advances with wheel angle — lights chase around the rim in sync with spin
  // Scale by 20 studs over full rotation, offset by studTick for extra animation at low speed
  const chaseOffset = Math.floor((displayAngle / TWO_PI) * 20 + studTick * 0.5) % 20;
  // Speed-dependent gap: at full speed tight chase (gap=2 → 10 off, 10 on), slowing opens up
  // slowdown=0 → gap=2 (fast chase), slowdown=0.5 → gap=4, slowdown=0.8 → gap=7, stopped → all on
  const speedFraction = running ? Math.max(0, 1 - slowdown) : 0;
  const chaseGap = running
    ? Math.max(2, Math.round(2 + (1 - speedFraction) * 6))   // 2 at full speed → 8 near stop
    : 0;                                                       // 0 = all on when stopped
  // Victory flash: all lights blink gold when stopped on a number
  const victoryFlash = !running && landingNum !== null;

  // Idle glow cycles through brand colors
  const IDLE_GLOW_COLORS = ['#06B6D4', '#22C55E', '#0EA5E9', '#16A34A', '#0284C7'];
  const idleGlowColor = IDLE_GLOW_COLORS[Math.floor(studTick / 3) % IDLE_GLOW_COLORS.length] ?? '#06B6D4';

  const renderAngle = idle ? idleAngle : displayAngle;
  const sd = slowdown;
  const glowColor = idle ? idleGlowColor : (running ? (sd > 0.7 ? '#16A34A' : sd > 0.3 ? '#0EA5E9' : '#22C55E') : '#06B6D4');
  const glowBlur = idle ? 22 : (running ? Math.round(40 + sd * 80) : 30) + (glowPulse ? 30 : 0);
  const glowSpread = idle ? 5 : (running ? Math.round(12 + sd * 28) : 8) + (glowPulse ? 10 : 0);
  const glowOpacity = idle ? 0.20 : (running ? 0.3 + sd * 0.5 : 0.18) + (glowPulse ? 0.25 : 0);

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="flex items-center gap-2 text-xs font-mono">
        <span className="text-dark-400">Pool:</span>
        <span className="text-amber-400 font-black">{totalTickets.toLocaleString()}</span>
        <span className="text-dark-400">tickets</span>
        {totalTickets > SEGMENTS && (
          <span className="text-dark-600 bg-dark-800 border border-dark-700 px-1.5 py-0.5 rounded text-[10px]">
            {SEGMENTS} sampled live
          </span>
        )}
      </div>
      <div className="relative mx-auto" style={{ width: 'clamp(280px, 82vw, 520px)', height: 'clamp(280px, 82vw, 520px)' }}>
        <div className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            boxShadow: `0 0 ${glowBlur}px ${glowSpread}px ${glowColor}`,
            opacity: glowOpacity,
            transition: glowPulse ? 'none' : 'box-shadow 0.3s ease, opacity 0.3s ease',
          }} />
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox={`0 0 ${CANVAS} ${CANVAS}`}>
          <circle cx={CCX} cy={CCY} r={RIM + 18} fill="#0E7490" />
          <circle cx={CCX} cy={CCY} r={RIM + 18} fill="none" stroke="#0284C7" strokeWidth="2" />
          {Array.from({ length: 20 }).map((_, i) => {
            const a = (i / 20) * TWO_PI - Math.PI / 2;
            const sr = RIM + 9; const sx = CCX + sr * Math.cos(a); const sy = CCY + sr * Math.sin(a);
            const chasePos = (i + chaseOffset) % 20;
            const isLit = idle
              ? (idleLitMap[i] ?? true)
              : victoryFlash
                ? studTick % 2 === 0
                : chaseGap === 0
                  ? true
                  : chasePos % chaseGap !== 0;
            const STUD_COLORS = ['#22C55E', '#06B6D4', '#0EA5E9', '#16A34A', '#0284C7'];
            const litColor = idle
              ? STUD_COLORS[(i + Math.floor(studTick / 2)) % STUD_COLORS.length] ?? '#22C55E'
              : victoryFlash ? '#22C55E' : STUD_COLORS[(i + chaseOffset) % STUD_COLORS.length] ?? '#22C55E';
            return (
              <circle key={i} cx={sx} cy={sy} r={5.5}
                fill={isLit ? litColor : '#083344'} opacity={isLit ? 1 : 0.35}
                style={isLit ? { filter: `drop-shadow(0 0 7px ${litColor}) drop-shadow(0 0 3px ${litColor})` } : undefined} />
            );
          })}
        </svg>
        <svg className="absolute inset-0 w-full h-full" viewBox={`0 0 ${CANVAS} ${CANVAS}`}
          style={{ transform: `rotate(${renderAngle}rad)`, willChange: 'transform' }}>
          <defs>
            <radialGradient id="hubBYS" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#22C55E" />
              <stop offset="60%" stopColor="#06B6D4" />
              <stop offset="100%" stopColor="#0284C7" />
            </radialGradient>
            <filter id="txtShadow">
              <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodColor="#000" floodOpacity="0.8" />
            </filter>
          </defs>
          {nums.map((num, i) => {
            const startA = i * segAngle - Math.PI / 2; const endA = startA + segAngle; const midA = startA + segAngle / 2;
            const x1 = CCX + R * Math.cos(startA); const y1 = CCY + R * Math.sin(startA);
            const x2 = CCX + R * Math.cos(endA);   const y2 = CCY + R * Math.sin(endA);
            const tR = R * 0.68; const tx = CCX + tR * Math.cos(midA); const ty = CCY + tR * Math.sin(midA);
            return (
              <g key={i}>
                <path d={`M ${CCX} ${CCY} L ${x1} ${y1} A ${R} ${R} 0 0 1 ${x2} ${y2} Z`}
                  fill={SEG_COLORS[i] ?? '#06B6D4'} stroke="#0E7490" strokeWidth="2" />
                {!hideNumbers && (
                  <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle"
                    fontSize="18" fontFamily="monospace" fontWeight="900" fill={SEG_TEXT_COLORS[i] ?? '#ffffff'}
                    filter="url(#txtShadow)"
                    transform={`rotate(${(midA * 180) / Math.PI + 90},${tx},${ty})`}>
                    {padTicket(num, max)}
                  </text>
                )}
              </g>
            );
          })}
          {highlightWhenStopped && !running && landingNum !== null && winIdxRef.current >= 0 && (() => {
            // Use the stored winIdx directly — this is the exact segment the winner was placed in
            const hitIdx = winIdxRef.current;
            const sA = hitIdx * segAngle - Math.PI / 2; const eA = sA + segAngle;
            // Full gold cover that blinks on/off hard
            return (
              <>
                {/* Solid gold fill — blinks fully on/off */}
                <path d={`M ${CCX} ${CCY} L ${CCX + R * Math.cos(sA)} ${CCY + R * Math.sin(sA)} A ${R} ${R} 0 0 1 ${CCX + R * Math.cos(eA)} ${CCY + R * Math.sin(eA)} Z`}
                  fill="#22C55E" opacity={segBlink ? 1 : 0}
                  style={{ filter: 'drop-shadow(0 0 18px #22C55E) drop-shadow(0 0 8px #06B6D4)', transition: 'opacity 0.12s ease' }} />
                {/* Bright white flash overlay on blink-on */}
                <path d={`M ${CCX} ${CCY} L ${CCX + R * Math.cos(sA)} ${CCY + R * Math.sin(sA)} A ${R} ${R} 0 0 1 ${CCX + R * Math.cos(eA)} ${CCY + R * Math.sin(eA)} Z`}
                  fill="#ffffff" opacity={segBlink ? 0.35 : 0}
                  style={{ transition: 'opacity 0.12s ease' }} />
              </>
            );
          })()}
          <circle cx={CCX} cy={CCY} r={R} fill="none" stroke="#0E7490" strokeWidth="3" opacity="0.9" />
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i / 8) * TWO_PI;
            return <line key={i} x1={CCX + 28 * Math.cos(a)} y1={CCY + 28 * Math.sin(a)}
              x2={CCX + 52 * Math.cos(a)} y2={CCY + 52 * Math.sin(a)}
              stroke="#0E7490" strokeWidth="3" opacity="0.8" strokeLinecap="round" />;
          })}
          <circle cx={CCX} cy={CCY} r={52} fill="#22C55E" stroke="#0E7490" strokeWidth="4" />
          <circle cx={CCX} cy={CCY} r={28} fill="#06B6D4" stroke="#22C55E" strokeWidth="2" />
          <text x={CCX} y={CCY} textAnchor="middle" dominantBaseline="middle" fontSize="22" fill="#ffffff" fontWeight="900">✶</text>
        </svg>
        <div className="absolute left-1/2 z-20"
          style={{ top: '-3.5%', transform: `translateX(-50%) rotate(${pointerDeg}deg)`,
            transformOrigin: '50% 80%', transition: pointerDeg === 0 ? 'transform 60ms ease-out' : 'none',
            filter: 'drop-shadow(0 7px 0 rgba(6,182,212,0.4))', willChange: 'transform' }}>
          <svg width="44" height="56" viewBox="0 0 68 82" overflow="visible">
            <path d="M34 78 5 13Q0 2 13 2h42q13 0 8 11L34 78Z"
              fill="#22C55E" stroke="#0E7490" strokeWidth="5" strokeLinejoin="round" />
            <circle cx="34" cy="15" r="7" fill="#06B6D4" />
          </svg>
        </div>
      </div>
      <div className="text-center space-y-1 min-h-[4rem]">
        {!running && landingNum !== null && !hideNumbers ? (
          <>
            <p className="text-bys-yellow/70 text-xs uppercase tracking-widest font-bold">Wheel landed on</p>
            <p className="font-black font-mono text-5xl"
              style={{ color: '#FFBE0B', textShadow: '0 0 32px #FFBE0B, 0 0 64px #FB560755' }}>
              #{padTicket(landingNum, max)}
            </p>
          </>
        ) : running ? (
          <p className="font-black text-xl uppercase tracking-widest animate-pulse"
            style={{ color: glowColor, textShadow: `0 0 16px ${glowColor}` }}>
            {sd > 0.7 ? '🔥 Almost…' : sd > 0.3 ? '⏳ Slowing…' : '🎡 Spinning…'}
          </p>
        ) : null}
      </div>
    </div>
  );
}

// ── Scramble Countdown ────────────────────────────────────────────────────────

function ScrambleCountdown({ startedAt, durationSec, onSlowdown }: {
  startedAt: string; durationSec: number; onSlowdown: (v: number) => void;
}) {
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    function calc() {
      const elapsed = (Date.now() - new Date(startedAt).getTime()) / 1000;
      const rem = Math.max(0, durationSec - elapsed);
      setRemaining(rem);
      onSlowdown(rem <= 5 ? Math.max(0, Math.min(1, (5 - rem) / 5)) : 0);
    }
    calc(); const id = setInterval(calc, 100); return () => clearInterval(id);
  }, [startedAt, durationSec, onSlowdown]);

  const pct = Math.max(0, (remaining / durationSec) * 100);
  const isSlow = remaining <= 5 && remaining > 0;
  const isVeryClose = remaining <= 2 && remaining > 0;
  return (
    <div className="space-y-2 text-center">
      <p className={`font-black text-5xl font-mono transition-colors duration-300 ${
        isVeryClose ? 'text-red-400 animate-pulse' : isSlow ? 'text-amber-400' : 'text-brand-400'
      }`}>{remaining.toFixed(1)}s</p>
      <div className="w-full bg-dark-700 rounded-full h-2 overflow-hidden">
        <div className={`h-2 rounded-full transition-all duration-100 ${
          isVeryClose ? 'bg-red-500' : isSlow ? 'bg-amber-500' : 'bg-brand-500'
        }`} style={{ width: `${pct}%` }} />
      </div>
      {isSlow && (
        <p className={`text-xs font-bold uppercase tracking-widest animate-pulse ${
          isVeryClose ? 'text-red-400' : 'text-amber-400'
        }`}>{isVeryClose ? '🔥 Almost there…' : '⏳ Slowing down…'}</p>
      )}
    </div>
  );
}

// ── Grand Confetti — 3-blast cannon ──────────────────────────────────────────

const CONFETTI_COLORS = [BRAND.gold, BRAND.orange, BRAND.pink, BRAND.blue, BRAND.purple, BRAND.yellow, '#ffffff'];

function ConfettiBurst({ seed, pieces: pieceCount = 90 }: { seed: number; pieces?: number }) {
  const pieces = Array.from({ length: pieceCount }, (_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    delay: `${Math.random() * 0.5}s`,
    dur: `${2 + Math.random() * 2.5}s`,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? BRAND.gold,
    w: `${6 + Math.random() * 10}px`,
    h: `${6 + Math.random() * 10}px`,
    isCircle: Math.random() > 0.45,
    rot: `${Math.floor(Math.random() * 360)}deg`,
  }));
  const cannonL = Array.from({ length: 40 }, (_, i) => ({
    id: i,
    w: `${7 + Math.random() * 9}px`, h: `${7 + Math.random() * 9}px`,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? BRAND.gold,
    circle: Math.random() > 0.5,
    dur: `${0.65 + Math.random() * 0.7}s`,
    cx: `${60 + Math.random() * 280}px`,
    cy: `${-(80 + Math.random() * 300)}px`,
    delay: `${Math.random() * 0.25}s`,
  }));
  const cannonR = Array.from({ length: 40 }, (_, i) => ({
    id: i,
    w: `${7 + Math.random() * 9}px`, h: `${7 + Math.random() * 9}px`,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? BRAND.gold,
    circle: Math.random() > 0.5,
    dur: `${0.65 + Math.random() * 0.7}s`,
    cx: `${-(60 + Math.random() * 280)}px`,
    cy: `${-(80 + Math.random() * 300)}px`,
    delay: `${Math.random() * 0.25}s`,
  }));
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: 9998 }}>
      {/* Left cannon */}
      <div className="absolute bottom-0 left-0 w-1 h-1">
        {cannonL.map((p) => (
          <div key={p.id} className="absolute animate-cannon-left"
            style={{
              width: p.w, height: p.h, backgroundColor: p.color,
              borderRadius: p.circle ? '50%' : '3px',
              '--dur': p.dur, '--cx': p.cx, '--cy': p.cy,
              animationDelay: p.delay,
            } as React.CSSProperties} />
        ))}
      </div>
      {/* Right cannon */}
      <div className="absolute bottom-0 right-0 w-1 h-1">
        {cannonR.map((p) => (
          <div key={p.id} className="absolute animate-cannon-right"
            style={{
              width: p.w, height: p.h, backgroundColor: p.color,
              borderRadius: p.circle ? '50%' : '3px',
              '--dur': p.dur, '--cx': p.cx, '--cy': p.cy,
              animationDelay: p.delay,
            } as React.CSSProperties} />
        ))}
      </div>
      {/* Rain */}
      {pieces.map((p) => (
        <div key={`${seed}-${p.id}`} className="absolute top-0 animate-confetti-fall"
          style={{
            left: p.left, animationDelay: p.delay, animationDuration: p.dur,
            width: p.w, height: p.h, backgroundColor: p.color,
            borderRadius: p.isCircle ? '50%' : '3px',
            transform: `rotate(${p.rot})`,
          }} />
      ))}
    </div>
  );
}

function GrandConfetti({ blastCount, pieces }: { blastCount: number; pieces: number }) {
  const [waves, setWaves] = useState<number[]>([]);
  const prevBlast = useRef(0);
  useEffect(() => {
    if (blastCount <= 0) { setWaves([]); prevBlast.current = 0; return; }
    if (blastCount > prevBlast.current) {
      prevBlast.current = blastCount;
      setWaves((w) => [...w, Date.now()]);
    }
  }, [blastCount]);
  if (waves.length === 0) return null;
  return <>{waves.map((seed) => <ConfettiBurst key={seed} seed={seed} pieces={pieces} />)}</>;
}

// ── Mystery Ticket (public waits for admin reveal) ────────────────────────────

function MysteryTicket({ ticketNumber, totalTickets }: { ticketNumber: number | null; totalTickets: number }) {
  const [blink, setBlink] = useState(true);
  useEffect(() => { const id = setInterval(() => setBlink((b) => !b), 600); return () => clearInterval(id); }, []);

  return (
    <div className="relative flex flex-col items-center gap-6 py-4">
      {/* Cinematic spotlight */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        <div className="w-96 h-96 rounded-full animate-spotlight"
          style={{ background: 'radial-gradient(circle, rgba(240,174,2,0.25) 0%, transparent 70%)' }} />
      </div>

      <p className="text-amber-400 font-black text-2xl sm:text-3xl uppercase tracking-widest text-center animate-pulse z-10">
        🏆 WE HAVE A WINNER!
      </p>
      <p className="text-slate-300 text-sm text-center z-10">THE WINNING TICKET IS READY TO BE REVEALED!</p>

      {/* Floating golden ticket */}
      <div className="relative z-10 animate-ticket-float">
        <div className="animate-golden-glow rounded-2xl">
          <div className="relative w-64 sm:w-80 rounded-2xl overflow-hidden border-4"
            style={{ borderColor: BRAND.gold, background: 'linear-gradient(135deg, #1a1000 0%, #0d0800 100%)' }}>
            {/* Gold shimmer bar */}
            <div className="h-2 w-full" style={{ background: `linear-gradient(90deg, transparent, ${BRAND.gold}, ${BRAND.orange}, ${BRAND.gold}, transparent)` }} />
            <div className="px-6 py-8 flex flex-col items-center gap-4">
              <div className="text-6xl">🎴</div>
              <div className="text-center space-y-1">
                <p className="text-amber-400/60 text-xs font-bold uppercase tracking-widest">Winning Ticket</p>
                <p className="font-black font-mono text-5xl text-white"
                  style={{ textShadow: `0 0 24px ${BRAND.gold}` }}>
                  #{ticketNumber !== null ? String(ticketNumber).padStart(totalTickets >= 10000 ? 5 : 4, '0') : '?????'}
                </p>
              </div>
              <div className="flex gap-2 mt-2">
                {[0,1,2,3,4].map((i) => (
                  <div key={i} className="w-2.5 h-2.5 rounded-full animate-pulse"
                    style={{ backgroundColor: BRAND.gold, animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
            <div className="h-2 w-full" style={{ background: `linear-gradient(90deg, transparent, ${BRAND.orange}, ${BRAND.gold}, ${BRAND.orange}, transparent)` }} />
          </div>
        </div>
      </div>

      <div className={`z-10 rounded-2xl px-6 py-3 border transition-all duration-500 ${
        blink ? 'border-amber-400/60 bg-amber-500/10' : 'border-amber-400/20 bg-amber-500/5'
      }`}>
        <p className={`text-sm font-bold text-center transition-all duration-500 ${blink ? 'text-amber-300' : 'text-amber-500'}`}>
          ARE YOU READY?
        </p>
      </div>
    </div>
  );
}

// ── Winner Reveal Card — full-screen cinematic modal ─────────────────────────

function nameInitials(name: string | null | undefined): string {
  if (!name) return '?';
  return name.trim().split(/\s+/).map((w) => w[0]?.toUpperCase() ?? '').join('').slice(0, 3);
}

function WinnerRevealCard({ pick, raffleTitle, prizeLabel }: {
  pick: LiveDrawState['picks'][0];
  raffleTitle: string;
  prizeLabel: string;
}) {
  // phase: ticket → initials → name → full
  const [phase, setPhase] = useState<0 | 1 | 2 | 3>(0);
  const digits = (pick.ticketNumber ?? 0) >= 10000 ? 5 : 4;
  const ticketStr = String(pick.ticketNumber ?? 0).padStart(digits, '0');
  const initials = nameInitials(pick.winnerName);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 900);   // show initials on ticket
    const t2 = setTimeout(() => setPhase(2), 2000);  // reveal full name
    const t3 = setTimeout(() => setPhase(3), 3200);  // show prize details
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

  return (
    // Full-screen overlay
    <div className="fixed inset-0 flex items-center justify-center z-[9990] px-4"
      style={{ background: 'radial-gradient(ellipse at center, rgba(240,174,2,0.18) 0%, rgba(0,0,0,0.92) 70%)' }}>

      {/* Spotlight beam */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="w-[700px] h-[700px] rounded-full animate-spotlight"
          style={{ background: 'radial-gradient(circle, rgba(240,174,2,0.22) 0%, transparent 65%)' }} />
      </div>

      <div className="relative w-full max-w-md flex flex-col items-center gap-5 z-10">

        {/* Prize label badge */}
        <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full border-2 animate-pop-in"
          style={{ borderColor: BRAND.gold, background: 'rgba(240,174,2,0.12)' }}>
          <span className="text-lg">🏆</span>
          <span className="text-white font-black text-sm uppercase tracking-widest">{prizeLabel}</span>
        </div>

        {/* CONGRATULATIONS */}
        <p className="text-amber-400 font-black text-xl sm:text-3xl uppercase tracking-widest text-center animate-pulse">
          🎉 CONGRATULATIONS! 🎉
        </p>

        {/* Animated ticket card */}
        <div className="w-full animate-winner-entrance"
          style={{ filter: `drop-shadow(0 0 40px ${BRAND.gold}) drop-shadow(0 0 80px ${BRAND.orange}88)` }}>
          <div className="relative rounded-3xl overflow-hidden border-4 text-center"
            style={{ borderColor: BRAND.gold, background: 'linear-gradient(160deg, #1a0e00 0%, #0d0800 50%, #0a0d1a 100%)' }}>

            {/* Shimmer top */}
            <div className="h-2 w-full" style={{ background: `linear-gradient(90deg, transparent, ${BRAND.gold}, ${BRAND.orange}, ${BRAND.gold}, transparent)` }} />

            <div className="px-6 py-8 space-y-4">
              {/* Ticket number — digit-by-digit reveal */}
              <div>
                <p className="text-amber-400/60 text-xs font-bold uppercase tracking-widest mb-2">Winning Ticket</p>
                <div className="flex items-center justify-center gap-1">
                  <span className="text-amber-400/80 font-black font-mono text-4xl sm:text-6xl">#</span>
                  {ticketStr.split('').map((d, i) => (
                    <span key={i} className="font-black font-mono text-4xl sm:text-6xl transition-all duration-300"
                      style={{
                        color: '#ffffff',
                        textShadow: `0 0 30px ${BRAND.gold}, 0 0 60px ${BRAND.orange}88`,
                        opacity: phase >= 0 ? 1 : 0,
                        transform: phase >= 0 ? 'translateY(0) scale(1)' : 'translateY(20px) scale(0.5)',
                        transitionDelay: `${i * 80}ms`,
                      }}>
                      {d}
                    </span>
                  ))}
                </div>
              </div>

              {/* Initials circle — appears at phase 1 */}
              <div className={`flex flex-col items-center gap-2 transition-all duration-700 ${
                phase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
              }`} style={{ transitionDelay: '0ms' }}>
                <div className="w-20 h-20 rounded-full flex items-center justify-center border-4 shadow-2xl"
                  style={{
                    borderColor: BRAND.gold,
                    background: `linear-gradient(135deg, ${BRAND.purple}, ${BRAND.orange})`,
                    boxShadow: `0 0 32px ${BRAND.gold}88`,
                  }}>
                  <span className="text-white font-black text-2xl tracking-tight">{initials}</span>
                </div>
                <p className="text-amber-400/70 text-xs font-bold uppercase tracking-widest">Winner</p>
              </div>

              {/* Full name — appears at phase 2 */}
              {phase >= 2 && (
                <div className="animate-winner-entrance border-t pt-4" style={{ borderColor: `${BRAND.gold}33` }}>
                  <p className="text-white font-black text-2xl sm:text-4xl break-words leading-tight">
                    {pick.winnerName}
                  </p>
                </div>
              )}

              {/* Prize details — appears at phase 3 */}
              {phase >= 3 && (
                <div className="animate-winner-entrance rounded-2xl px-4 py-3 border"
                  style={{ borderColor: `${BRAND.gold}33`, background: 'rgba(240,174,2,0.06)' }}>
                  <p className="text-amber-400 font-bold text-sm">{prizeLabel}</p>
                  <p className="text-slate-400 text-xs mt-0.5">{raffleTitle}</p>
                </div>
              )}
            </div>

            {/* Shimmer bottom */}
            <div className="h-2 w-full" style={{ background: `linear-gradient(90deg, transparent, ${BRAND.orange}, ${BRAND.gold}, ${BRAND.orange}, transparent)` }} />
          </div>
        </div>

        {/* Blast congratulations text */}
        {phase >= 2 && (
          <div className="flex flex-wrap justify-center gap-3 animate-winner-entrance">
            {['🎊','🎉','🏆','🎊','🎉'].map((e, i) => (
              <span key={i} className="text-3xl animate-bounce" style={{ animationDelay: `${i * 0.12}s` }}>{e}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Winner Card (already revealed, board view) ────────────────────────────────

function WinnerCard({ pick }: { pick: LiveDrawState['picks'][0] }) {
  const [blink, setBlink] = useState(true);
  useEffect(() => { const id = setInterval(() => setBlink((b) => !b), 600); return () => clearInterval(id); }, []);
  return (
    <div className="w-full max-w-lg mx-auto animate-pop-in px-1">
      <div className="bg-gradient-to-b from-amber-500/30 via-brand-500/20 to-dark-800 border-2 border-amber-400/60 rounded-3xl p-6 space-y-4 shadow-2xl shadow-amber-500/20 text-center">
        <div className="text-5xl">🏆</div>
        <p className="text-amber-400 font-bold text-xs uppercase tracking-widest">{pick.prizeLabel}</p>
        <div className="text-5xl sm:text-7xl font-black font-mono text-white drop-shadow-[0_0_30px_rgba(249,115,22,0.6)] break-all">
          #{pad(pick.ticketNumber ?? 0)}
        </div>
        <div className="border-t border-dark-600 pt-4 space-y-1">
          <p className="text-dark-300 text-xs uppercase tracking-widest">Winner</p>
          <p className="text-2xl sm:text-3xl font-black text-white break-words">{pick.winnerName}</p>
        </div>
        <div className={`rounded-2xl px-4 py-3 border transition-all duration-300 ${
          blink ? 'bg-amber-500/20 border-amber-400/60 shadow-lg shadow-amber-500/20' : 'bg-amber-500/5 border-amber-400/20'
        }`}>
          <p className={`font-black text-lg transition-all duration-300 ${blink ? 'text-amber-300' : 'text-amber-500'}`}>
            🎉 Congratulations!
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Revealed Winners Board ────────────────────────────────────────────────────

function RevealedBoard({ picks, raffleTitle, drawnAt }: {
  picks: LiveDrawState['picks']; raffleTitle?: string; drawnAt?: string;
}) {
  const revealed = picks.filter((p) => p.isRevealed);
  if (revealed.length === 0) return null;
  return (
    <div className="w-full max-w-lg space-y-3">
      <div className="flex items-center gap-2 justify-center">
        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
        <p className="text-emerald-400 text-xs font-bold uppercase tracking-widest">Prizes Awarded</p>
      </div>
      {(raffleTitle || drawnAt) && (
        <div className="text-center space-y-0.5">
          {raffleTitle && <p className="text-white font-semibold text-sm">{raffleTitle}</p>}
          {drawnAt && <p className="text-dark-400 text-xs">{new Date(drawnAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</p>}
        </div>
      )}
      {revealed.map((p) => (
        <div key={p.prizeIndex} className="relative overflow-hidden bg-gradient-to-r from-emerald-500/10 via-dark-800 to-dark-800 border border-emerald-500/30 rounded-2xl px-5 py-4 flex items-center gap-4">
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500 rounded-l-2xl" />
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center flex-shrink-0">
            <Trophy className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-emerald-400 text-xs font-bold uppercase tracking-wider">{p.prizeLabel}</p>
            <p className="text-white font-black text-base truncate">{p.winnerName}</p>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-dark-400 text-xs">Ticket</p>
            <p className="text-brand-400 font-black font-mono text-lg">#{pad(p.ticketNumber ?? 0)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Waiting cards ─────────────────────────────────────────────────────────────

function WaitingForPickCard({ status, ticketCount = 20 }: { status: 'scrambled' | 'starting'; ticketCount?: number }) {
  const [blink, setBlink] = useState(true);
  useEffect(() => { const id = setInterval(() => setBlink((b) => !b), 700); return () => clearInterval(id); }, []);
  const isStarting = status === 'starting';
  return (
    <div className="relative mx-auto max-w-sm">
      <div className={`absolute inset-0 rounded-3xl blur-2xl transition-all duration-700 ${
        blink ? (isStarting ? 'bg-indigo-500/30 scale-105' : 'bg-brand-500/30 scale-105')
               : (isStarting ? 'bg-indigo-500/10 scale-100' : 'bg-brand-500/10 scale-100')
      }`} />
      <div className={`relative border-2 rounded-3xl px-5 py-6 flex flex-col items-center gap-4 text-center transition-all duration-700 ${
        blink ? (isStarting ? 'bg-dark-800 border-indigo-400/80 shadow-2xl shadow-indigo-500/30'
                             : 'bg-dark-800 border-brand-400/80 shadow-2xl shadow-brand-500/30')
               : (isStarting ? 'bg-dark-800 border-indigo-500/30' : 'bg-dark-800 border-brand-500/30')
      }`}>
        {!isStarting && (
          <div className={`text-5xl transition-all duration-700 ${blink ? 'scale-110' : 'scale-100'}`}>🎲</div>
        )}
        <div className="space-y-2">
          <p className={`font-black text-2xl uppercase tracking-wide transition-all duration-700 ${
            blink ? (isStarting ? 'text-indigo-300' : 'text-brand-300') : (isStarting ? 'text-indigo-500' : 'text-brand-500')
          }`}>{isStarting ? 'Get Ready!' : 'Tickets Shuffled!'}</p>
          <p className={`font-semibold text-base transition-all duration-700 ${blink ? 'text-slate-300' : 'text-slate-400'}`}>
            {isStarting ? 'Waiting for host to Roll the Roulette Wheel' : 'Waiting for host to pick a winner…'}
          </p>
        </div>
        {isStarting && (
          <div className="w-full mt-2">
            <RouletteWheel
              totalTickets={ticketCount}
              running={false}
              slowdown={0}
              landingTarget={null}
              idle={true}
              hideNumbers={false}
              wheelSpeed={4}
            />
          </div>
        )}
        <div className="flex gap-2">
          {[0,1,2,3,4].map((i) => (
            <div key={i} className={`w-2.5 h-2.5 rounded-full animate-pulse ${isStarting ? 'bg-indigo-500' : 'bg-brand-500'}`}
              style={{ animationDelay: `${i * 0.2}s` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

function ordinal(n: number) {
  const s = ['th','st','nd','rd']; const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

function WaitingNextPrizeCard({ nextPrizeLabel, nextPrizeNumber }: { nextPrizeLabel: string; nextPrizeNumber: number }) {
  const [blink, setBlink] = useState(true);
  useEffect(() => { const id = setInterval(() => setBlink((b) => !b), 900); return () => clearInterval(id); }, []);
  return (
    <div className="relative mx-auto max-w-sm">
      <div className={`absolute inset-0 rounded-3xl blur-2xl transition-all duration-700 ${blink ? 'bg-violet-500/25 scale-105' : 'bg-violet-500/8 scale-100'}`} />
      <div className={`relative border-2 rounded-3xl px-5 py-6 flex flex-col items-center gap-4 text-center transition-all duration-700 ${
        blink ? 'bg-dark-800 border-violet-400/70 shadow-2xl shadow-violet-500/25' : 'bg-dark-800 border-violet-500/25'
      }`}>
        <div className={`text-5xl transition-all duration-700 ${blink ? 'scale-110' : 'scale-100'}`}>🏅</div>
        <div className="space-y-2">
          <p className={`font-black text-lg uppercase tracking-wide transition-all duration-700 ${blink ? 'text-violet-300' : 'text-violet-500'}`}>Up Next</p>
          <p className="text-white font-bold text-base">{nextPrizeLabel}</p>
          <p className="text-dark-300 text-sm">Waiting for host to start the {ordinal(nextPrizeNumber)} prize</p>
        </div>
        <div className="flex gap-2">
          {[0,1,2,3,4].map((i) => (
            <div key={i} className="w-2.5 h-2.5 rounded-full bg-violet-500 animate-pulse" style={{ animationDelay: `${i * 0.25}s` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function LiveDrawPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [state, setState] = useState<LiveDrawState | null>(null);
  const [auditVerification, setAuditVerification] = useState<Record<number, 'verified' | 'mismatch' | 'unavailable'>>({});
  const [logOpen, setLogOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [wheelSpeed, setWheelSpeed] = useState(4);
  const [confettiIntensity, setConfettiIntensity] = useState(3);
  const { playTick, playSlowTick, playTicketReveal, playWinnerBlast, playCrowdCheer, playFireworks, playVictoryMusic, playApplause, playWhistle } = useSoundEngine();

  const handleTick = useCallback((isSlow: boolean) => {
    if (isSlow) playSlowTick(); else playTick();
  }, [playTick, playSlowTick]);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
    // Load admin wheel settings
    const savedSpeed = localStorage.getItem('bys-wheel-speed');
    const savedConfetti = localStorage.getItem('bys-confetti-intensity');
    if (savedSpeed) setWheelSpeed(parseFloat(savedSpeed));
    if (savedConfetti) setConfettiIntensity(parseInt(savedConfetti));
    window.scrollTo(0, 0);
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  // Poll localStorage every 2s so admin slider changes propagate to the public screen live
  useEffect(() => {
    const id = setInterval(() => {
      const s = localStorage.getItem('bys-wheel-speed');
      const c = localStorage.getItem('bys-confetti-intensity');
      if (s) setWheelSpeed((prev) => { const n = parseFloat(s); return n !== prev ? n : prev; });
      if (c) setConfettiIntensity((prev) => { const n = parseInt(c); return n !== prev ? n : prev; });
    }, 2000);
    return () => clearInterval(id);
  }, []);
  function toggleSound() { const next = !soundOn; setSoundOn(next); setSoundEnabled(next); }

  // ── Celebration state ──────────────────────────────────────────────────────
  const [confettiBlasts, setConfettiBlasts] = useState(0);
  const [confettiPieces, setConfettiPieces] = useState(90); // Base pieces
  const [justRevealedIdx, setJustRevealedIdx] = useState<number | null>(null);
  const [scrambleSlowdown, setScrambleSlowdown] = useState(0);
  const prevRevealedCount = useRef(0);
  const prevPickCount = useRef(0);
  const confettiTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const celebrationFiredRef = useRef<Set<number>>(new Set());

  const pollInFlightRef = useRef(false);
  const poll = useCallback(async () => {
    if (pollInFlightRef.current) return;
    pollInFlightRef.current = true;
    try {
      const latestState = await authApi.getLiveDrawState(eventId);
      setState(latestState);
    } catch {
      // A temporary connection failure leaves the last confirmed draw state visible.
    } finally {
      pollInFlightRef.current = false;
    }
  }, [eventId]);

  const verifyShuffleCommitment = useCallback(async (pick: LiveDrawState['picks'][number]) => {
    if (!state?.drawEventId || !pick.shuffleHash || !pick.shuffledTicketNumbers || !globalThis.crypto?.subtle) {
      setAuditVerification((previous) => ({ ...previous, [pick.prizeIndex]: 'unavailable' }));
      return;
    }
    try {
      const canonicalPayload = JSON.stringify({
        drawEventId: state.drawEventId,
        prizeIndex: pick.prizeIndex,
        shuffledTicketNumbers: pick.shuffledTicketNumbers,
      });
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonicalPayload));
      const actualHash = Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, '0')).join('');
      setAuditVerification((previous) => ({
        ...previous,
        [pick.prizeIndex]: actualHash === pick.shuffleHash ? 'verified' : 'mismatch',
      }));
    } catch {
      setAuditVerification((previous) => ({ ...previous, [pick.prizeIndex]: 'unavailable' }));
    }
  }, [state?.drawEventId]);

  useEffect(() => { poll(); const id = setInterval(poll, 2000); return () => clearInterval(id); }, [poll]);

  // Detect new pick (wheel stopped) → mystery phase (no confetti yet)
  useEffect(() => {
    if (!state) return;
    const stoppedPicks = state.picks.filter((p) => p.wheelPhase === 'stopped');
    if (stoppedPicks.length > prevPickCount.current) {
      prevPickCount.current = stoppedPicks.length;
    }
  }, [state]);

  // Adjust confetti pieces based on intensity
  useEffect(() => {
    setConfettiPieces(90 * confettiIntensity);
  }, [confettiIntensity]);

  // Detect new reveal → 3-blast cinematic sequence with intensity scaling
  useEffect(() => {
    if (!state) return;
    const revealedCount = state.picks.filter((p) => p.isRevealed).length;
    if (revealedCount > prevRevealedCount.current) {
      prevRevealedCount.current = revealedCount;
      const latest = state.picks.filter((p) => p.isRevealed).sort((a, b) => b.prizeIndex - a.prizeIndex)[0];
      if (latest && !celebrationFiredRef.current.has(latest.prizeIndex)) {
        celebrationFiredRef.current.add(latest.prizeIndex);
        setJustRevealedIdx(latest.prizeIndex);
        // Reset blast counter so GrandConfetti fires fresh waves
        setConfettiBlasts(0);
        // Blast 1 — immediate confetti + winner blast + applause
        setConfettiBlasts(1); playTicketReveal(); playWinnerBlast(); playApplause();
        // Blast 2 — crowd cheer + whistle at 1.8s
        setTimeout(() => { setConfettiBlasts(2); playFireworks(); playCrowdCheer(); playWhistle(); }, 1800);
        // Blast 3 — victory music at 3.6s
        setTimeout(() => { setConfettiBlasts(3); playVictoryMusic(); playFireworks(); }, 3600);
        // Clear after 14s
        if (confettiTimer.current) clearTimeout(confettiTimer.current);
        confettiTimer.current = setTimeout(() => { setConfettiBlasts(0); setJustRevealedIdx(null); }, 14000);
      }
    }
  }, [state, playTicketReveal, playWinnerBlast, playCrowdCheer, playFireworks, playVictoryMusic, playApplause, playWhistle]);

  // ── Derived state ──────────────────────────────────────────────────────────
  const totalTickets = state?.raffle?.soldTickets || state?.raffle?.maxTickets || 20;
  const allRevealed  = state?.picks.filter((p) => p.isRevealed) ?? [];

  const scrambleActive = (() => {
    if (!state?.scrambleStartedAt || !state?.scrambleDurationSec) return false;
    return (Date.now() - new Date(state.scrambleStartedAt).getTime()) / 1000 < state.scrambleDurationSec;
  })();

  const activePrizeIdx = state?.prizes.findIndex((_, i) => !state.picks.find((p) => p.prizeIndex === i)) ?? -1;
  const activePick = state?.picks.find((p) => !p.isRevealed) ?? null;
  const currentPrize = activePick
    ? state?.prizes[activePick.prizeIndex]
    : activePrizeIdx >= 0 ? state?.prizes[activePrizeIdx] : null;

  const justRevealedPick = justRevealedIdx !== null
    ? state?.picks.find((p) => p.prizeIndex === justRevealedIdx && p.isRevealed) ?? null
    : null;

  const isAllDone = state?.status === 'COMPLETED' ||
    ((state?.prizes.length ?? 0) > 0 && allRevealed.length === (state?.prizes.length ?? 0));

  // scrambleBelongsToCurrentPrize: the scramble timestamp must be newer than
  // the PREVIOUS prize's revealedAt (not lastRevealedAt globally), so prize N's
  // scramble is never blocked by prize N-1's reveal timestamp.
  const prevPrizeRevealedAt = activePrizeIdx > 0
    ? (() => {
        const prevPick = state?.picks.find((p) => p.prizeIndex === activePrizeIdx - 1);
        return prevPick?.revealedAt ? new Date(prevPick.revealedAt).getTime() : 0;
      })()
    : 0;
  const scrambleBelongsToCurrentPrize = state?.scrambleStartedAt
    ? new Date(state.scrambleStartedAt).getTime() > prevPrizeRevealedAt : false;

  const isBetweenPrizes = state?.status === 'LIVE'
    && !activePick && activePrizeIdx > 0
    && !scrambleBelongsToCurrentPrize && !justRevealedPick;

  const isSelectingState = state?.status === 'LIVE' && !scrambleActive && !activePick
    && activePrizeIdx >= 0 && scrambleBelongsToCurrentPrize && !isBetweenPrizes;

  // ── Single wheel phase state machine ──────────────────────────────────────
  // 'spinning'  = scramble active (running=true)
  // 'snapping'  = scramble ended, wheel decelerating to winner slice
  // 'stopped'   = wheel fully stopped on winner slice (mystery phase)
  // 'idle'      = no active prize / between prizes
  type WheelMode = 'idle' | 'spinning' | 'snapping' | 'stopped';
  const [wheelMode, setWheelMode] = useState<WheelMode>('idle');
  const wheelModeRef = useRef<WheelMode>('idle');
  const snapFiredForRef = useRef<string>(''); // scrambleStartedAt that triggered current snap

  useEffect(() => {
    if (!state) return;
    const sat = state.scrambleStartedAt ?? null;
    const pick = state.picks.find((p) => !p.isRevealed) ?? null;

    if (scrambleActive) {
      if (wheelModeRef.current !== 'spinning') {
        wheelModeRef.current = 'spinning';
        setWheelMode('spinning');
        // Reset snap guard AND stoppedRef so this new scramble can spin and snap
        snapFiredForRef.current = '';
      }
      return;
    }

    if (!scrambleActive && sat && pick && !pick.isRevealed) {
      // Scramble just ended and we have a pick — transition to snapping (once per scramble)
      if (snapFiredForRef.current !== sat) {
        snapFiredForRef.current = sat;
        wheelModeRef.current = 'snapping';
        setWheelMode('snapping');
      }
      return;
    }

    // No active pick or scramble — idle (between prizes or before first spin)
    // Only reset to idle if we were NOT in snapping/stopped — those persist until next spin
    if (wheelModeRef.current === 'spinning') {
      wheelModeRef.current = 'idle';
      setWheelMode('idle');
      snapFiredForRef.current = '';
    }
  }, [state, scrambleActive]);

  // Called by RouletteWheel when snap animation completes
  const handleSnapDone = useCallback(() => {
    wheelModeRef.current = 'stopped';
    setWheelMode('stopped');
  }, []);

  const isWheelSnapping = wheelMode === 'snapping';
  const isMysteryPhase  = wheelMode === 'stopped' && !!(activePick && !activePick.isRevealed);

  const [selectingTimedOut, setSelectingTimedOut] = useState(false);
  const selectingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (isSelectingState) {
      if (!selectingTimeoutRef.current)
        selectingTimeoutRef.current = setTimeout(() => setSelectingTimedOut(true), 8000);
    } else {
      if (selectingTimeoutRef.current) { clearTimeout(selectingTimeoutRef.current); selectingTimeoutRef.current = null; }
      setSelectingTimedOut(false);
    }
  }, [isSelectingState]);

  if (!state) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-dark-900 flex flex-col lg:flex-row overflow-hidden" style={{ zIndex: 9999 }}>
      {/* Winner reveal — full-screen cinematic overlay */}
      {justRevealedPick && (
        <WinnerRevealCard
          pick={justRevealedPick}
          raffleTitle={state.raffleTitle}
          prizeLabel={justRevealedPick.prizeLabel}
        />
      )}

      {/* Confetti layer — 3 sequential blasts */}
      <GrandConfetti blastCount={confettiBlasts} pieces={confettiPieces} />

      {/* Ambient glow */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-brand-500/5 blur-3xl" />
        {isMysteryPhase && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full animate-spotlight"
            style={{ background: 'radial-gradient(circle, rgba(240,174,2,0.08) 0%, transparent 70%)' }} />
        )}
      </div>

      {/* ── MAIN: Draw Stage ── */}
      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto overscroll-contain">
        {/* Top bar — mobile */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-dark-800 lg:hidden flex-shrink-0"
          style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-white font-bold text-sm truncate">{state.raffleTitle}</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={toggleSound}
              className={`p-1.5 rounded-lg border transition-colors ${soundOn ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' : 'text-dark-400 border-dark-700'}`}>
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button onClick={() => setLogOpen(v => !v)}
              className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-full touch-manipulation">
              <ShieldCheck className="w-3.5 h-3.5" /> Log
            </button>
          </div>
        </div>

        {/* Draw content */}
        <div className="flex-1 flex flex-col items-center justify-center px-4 py-4 gap-4 z-10 min-h-0">

          {/* Header */}
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-semibold mb-4">
              <Radio className="w-4 h-4 animate-pulse" /> LIVE DRAW
            </div>
            <h1 className="text-2xl sm:text-5xl font-black text-white">{state.raffleTitle}</h1>
            <p className="text-dark-200 mt-2 text-sm">
              {state.prizes.length} prize{state.prizes.length !== 1 ? 's' : ''} · Watch live
            </p>
          </div>

          {/* Prize scoreboard — always visible during live draw */}
          {state.prizes.length > 0 && (
            <div className="w-full max-w-lg">
              <div className="rounded-2xl border border-dark-700 bg-dark-800/80 overflow-hidden">
                <div className="px-4 py-2 border-b border-dark-700 flex items-center gap-2">
                  <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-xs font-black text-white uppercase tracking-widest">Prize Draw Order</span>
                </div>
                <div className="divide-y divide-dark-700">
                  {state.prizes.map((prize, i) => {
                    const pick = state.picks.find((p) => p.prizeIndex === i);
                    const isRevealed = pick?.isRevealed;
                    const isPicked = !!pick && !isRevealed;
                    const isActive = i === activePrizeIdx || (!!activePick && activePick.prizeIndex === i);
                    return (
                      <div key={i} className={`flex items-center gap-3 px-4 py-3 transition-all ${
                        isActive ? 'bg-brand-500/10' : ''
                      }`}>
                        <span className="text-lg flex-shrink-0">
                          {isRevealed ? '✅' : isPicked ? '🎯' : isActive ? '🎲' : '⏳'}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-bold truncate ${
                            isRevealed ? 'text-emerald-400'
                            : isPicked  ? 'text-amber-400'
                            : isActive  ? 'text-brand-300'
                                        : 'text-dark-400'
                          }`}>{prize.label}</p>
                          {isRevealed && pick && (
                            <p className="text-xs text-dark-300 truncate">{pick.winnerName} · #{String(pick.ticketNumber ?? 0).padStart(4, '0')}</p>
                          )}
                          {isActive && !isRevealed && !isPicked && (
                            <p className="text-xs text-brand-400 animate-pulse">Spinning now…</p>
                          )}
                          {isPicked && (
                            <p className="text-xs text-amber-400 animate-pulse">Winner selected — awaiting reveal</p>
                          )}
                        </div>
                        {isActive && !isRevealed && (
                          <span className="flex-shrink-0 w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ── NOT LIVE YET: standby idle wheel ── */}
          {state.status !== 'LIVE' && state.status !== 'COMPLETED' && (
            <div className="w-full max-w-2xl flex flex-col items-center gap-5">
              <div className="text-center space-y-2">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-sm font-semibold"
                  style={{ background: 'rgba(131,56,236,0.1)', borderColor: 'rgba(131,56,236,0.3)', color: '#a78bfa' }}>
                  <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
                  STANDBY — Draw Starting Soon
                </div>
                <h2 className="text-white font-black text-xl">{state.raffleTitle}</h2>
                <p className="text-dark-400 text-sm">The host will begin shortly. Stay tuned!</p>
              </div>
              <RouletteWheel
                totalTickets={totalTickets}
                running={false}
                slowdown={0}
                landingTarget={null}
                idle={true}
                hideNumbers={false}
                wheelSpeed={wheelSpeed}
              />
            </div>
          )}

          {/* ── LIVE: Between prizes ── */}
          {isBetweenPrizes && (
            <div className="w-full max-w-2xl flex flex-col items-center gap-5">
              <WaitingNextPrizeCard nextPrizeLabel={state.prizes[activePrizeIdx]?.label ?? `Prize ${activePrizeIdx + 1}`} nextPrizeNumber={activePrizeIdx + 1} />
              <RouletteWheel totalTickets={totalTickets} running={false} slowdown={0} landingTarget={null} idle={true} />
            </div>
          )}

          {/* ── LIVE: Scramble done, no pick yet — waiting for host to pick ── */}
          {isSelectingState && (
            <div className="w-full max-w-2xl flex flex-col items-center gap-5">
              {currentPrize && (
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-amber-500/40 bg-amber-500/10">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  <p className="text-white font-black text-sm">Now Drawing: {currentPrize.label}</p>
                </div>
              )}
              <RouletteWheel totalTickets={totalTickets} running={false} slowdown={0} landingTarget={null} idle={true} />
              <div className="space-y-1 text-center">
                <p className="text-amber-400 font-black text-lg uppercase tracking-widest animate-pulse">🎯 Selecting Winner…</p>
                <p className="text-slate-400 text-sm">{selectingTimedOut ? 'Waiting for host to pick…' : 'Host is picking the winning ticket'}</p>
              </div>
            </div>
          )}

          {/* ── LIVE: Single persistent wheel — mounted for the ENTIRE live session ──
               NEVER use a key prop here — remounting resets lockedRef and causes double-spin.
               Props (running / landingTarget) drive the state machine inside RouletteWheel. */}
          {state.status === 'LIVE' && (
            <div className={`w-full max-w-2xl space-y-5 transition-all duration-300 ${
              scrambleActive || isWheelSnapping || isMysteryPhase || wheelMode === 'spinning'
                ? 'opacity-100 pointer-events-auto'
                : 'opacity-0 pointer-events-none absolute'
            }`}>
              {currentPrize && (
                <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border ${
                  isMysteryPhase
                    ? 'border-amber-400/60 bg-amber-500/10'
                    : 'border-brand-500/40 bg-brand-500/10'
                }`}>
                  <span className={`w-2 h-2 rounded-full animate-pulse ${
                    isMysteryPhase ? 'bg-amber-400' : 'bg-brand-400'
                  }`} />
                  <p className="text-white font-black text-sm">
                    {isMysteryPhase ? '🎯' : '🎲'} {currentPrize.label}
                  </p>
                </div>
              )}
              {scrambleActive && (
                <ScrambleCountdown
                  startedAt={state.scrambleStartedAt!}
                  durationSec={state.scrambleDurationSec!}
                  onSlowdown={setScrambleSlowdown}
                />
              )}
              {/* NO key prop — wheel stays mounted for the entire live session */}
              <RouletteWheel
                totalTickets={totalTickets}
                ticketNumbers={state.ticketNumbers}
                drawingSequence={activePick?.shuffledTicketNumbers}
                sessionKey={state.scrambleStartedAt}
                running={scrambleActive}
                slowdown={scrambleActive ? scrambleSlowdown : 0}
                onTick={handleTick}
                landingTarget={!scrambleActive && (isWheelSnapping || isMysteryPhase) && activePick ? activePick.ticketNumber : null}
                highlightWhenStopped={isMysteryPhase}
                hideNumbers={!scrambleActive}
                wheelSpeed={wheelSpeed}
                onSnapDone={handleSnapDone}
              />
              {isMysteryPhase && (
                <div className="space-y-2 animate-pop-in text-center">
                  <p className="text-amber-400 font-black text-xl uppercase tracking-widest animate-pulse">✋ Ticket Picked!</p>
                  <p className="text-slate-300 text-sm">Waiting for host to reveal the winner…</p>
                </div>
              )}
            </div>
          )}

          {/* ── Winner just revealed — shown as fixed overlay above, board below ── */}
          {justRevealedPick && allRevealed.length > 1 && (
            <RevealedBoard picks={state.picks.filter((p) => p.prizeIndex !== justRevealedPick.prizeIndex)} raffleTitle={state.raffleTitle} />
          )}
          {justRevealedPick && justRevealedPick.prizeIndex + 1 < state.prizes.length && !isAllDone && (
            <p className="text-dark-400 text-sm text-center animate-pulse">⏳ Next up: {state.prizes[justRevealedPick.prizeIndex + 1]?.label}</p>
          )}

          {/* ── ALL DONE ── */}
          {isAllDone && !justRevealedPick && (
            <div className="w-full max-w-lg text-center space-y-4 px-2">
              <div className="text-5xl">🎊</div>
              <h2 className="text-2xl sm:text-4xl font-black text-white">Draw Complete!</h2>
              <p className="text-dark-200 text-sm">All prizes have been awarded. Congratulations to all winners!</p>
              <RevealedBoard picks={state.picks} raffleTitle={state.raffleTitle} drawnAt={new Date().toISOString()} />
            </div>
          )}

          {/* ── LIVE: Waiting for host to start first prize (prize idx 0, no scramble yet) ── */}
          {state.status === 'LIVE' && !scrambleActive && activePrizeIdx === 0 && !activePick && !scrambleBelongsToCurrentPrize && (
            <div className="w-full max-w-2xl flex flex-col items-center gap-5">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-semibold">
                <Radio className="w-4 h-4 animate-pulse" /> Draw is LIVE
              </div>
              {state.prizes[0] && (
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-indigo-500/40 bg-indigo-500/10">
                  <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
                  <p className="text-white font-black text-sm">Now Drawing: {state.prizes[0].label}</p>
                </div>
              )}
              <RouletteWheel totalTickets={totalTickets} running={false} slowdown={0} landingTarget={null} idle={true} />
              <div className="space-y-1 text-center">
                <p className="text-indigo-300 font-black text-xl uppercase tracking-widest animate-pulse">Get Ready!</p>
                <p className="text-slate-400 text-sm">Waiting for host to Roll the Roulette Wheel</p>
              </div>
            </div>
          )}
        </div>
        {state.picks.length > 0 && (
          <section aria-labelledby="draw-audit-title" className="mx-auto mb-6 w-full max-w-3xl rounded-2xl border border-dark-700 bg-dark-900 p-4 sm:p-5">
            <h2 id="draw-audit-title" className="text-white text-lg font-black">Public draw audit</h2>
            <p className="mt-1 text-sm text-dark-300">Each ticket is selected and locked on the server before the wheel lands. The same persisted shuffle sequence drives the wheel and the public result.</p>
            {state.snapshot && (
              <div className="mt-3 rounded-xl border border-dark-700 bg-dark-800/60 p-3 text-xs text-dark-300">
                <p className="font-semibold text-dark-100">Frozen entry snapshot · {state.snapshot.ticketCount.toLocaleString()} tickets · {state.snapshot.participantCount.toLocaleString()} participants</p>
                <p className="mt-1">Recorded {new Date(state.snapshot.createdAt).toLocaleString()}</p>
                <p className="mt-1 break-all font-mono">Pool SHA-256: {state.snapshot.ticketPoolHash}</p>
              </div>
            )}
            <div className="mt-4 flex flex-col gap-3">
              {state.picks.map((pick) => {
                const resultVisible = pick.isRevealed || (activePick?.prizeIndex === pick.prizeIndex && isMysteryPhase);
                return (
                  <details key={pick.prizeIndex} className="rounded-xl border border-dark-700 bg-dark-800/60 p-3">
                    <summary className="cursor-pointer text-sm font-semibold text-white">
                      {pick.prizeLabel} · {resultVisible ? `Ticket #${pick.ticketNumber ?? '—'}` : 'Winner locked'} · {pick.eligibleCount?.toLocaleString() ?? '—'} eligible
                    </summary>
                    <dl className="mt-3 flex flex-col gap-2 text-xs text-dark-300">
                      <div>
                        <dt className="font-semibold text-dark-200">Locked at</dt>
                        <dd>{pick.pickedAt ? new Date(pick.pickedAt).toLocaleString() : '—'}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-dark-200">SHA-256 commitment</dt>
                        <dd className="break-all font-mono">{pick.shuffleHash ?? 'Unavailable'}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-dark-200">Persisted shuffle sequence</dt>
                        <dd className="mt-1 max-h-40 overflow-auto break-all rounded-lg bg-dark-950 p-2 font-mono text-[11px]" tabIndex={0}>
                          {resultVisible ? pick.shuffledTicketNumbers?.join(', ') ?? 'Sequence unavailable' : 'Sequence shown after the wheel lands'}
                        </dd>
                        {resultVisible && pick.shuffleHashFormat === 'legacy-ticket-id-sequence' && (
                          <p className="mt-2 text-xs text-dark-400">This older draw committed to internal ticket IDs, so its hash cannot be checked against the public ticket-number sequence.</p>
                        )}
                        {resultVisible && pick.shuffleHashFormat === 'ordered-ticket-number-sequence-v1' && pick.shuffledTicketNumbers?.length && pick.shuffleHash && (
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <button type="button" onClick={() => void verifyShuffleCommitment(pick)} className="rounded-lg border border-dark-600 px-3 py-1.5 font-semibold text-dark-100 hover:bg-dark-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400">
                              Verify commitment
                            </button>
                            <span aria-live="polite" className="text-xs">
                              {auditVerification[pick.prizeIndex] === 'verified' ? 'Hash matches this sequence' : auditVerification[pick.prizeIndex] === 'mismatch' ? 'Hash does not match' : auditVerification[pick.prizeIndex] === 'unavailable' ? 'Browser verification unavailable' : ''}
                            </span>
                          </div>
                        )}
                      </div>
                    </dl>
                  </details>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* ── DESKTOP: Activity Log sidebar ── */}
      <div className="hidden lg:flex w-80 xl:w-96 bg-dark-900 border-l border-dark-700 flex-col h-full">
        <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
          <span className="text-xs text-dark-400">Sound</span>
          <button onClick={toggleSound}
            className={`p-1.5 rounded-lg border transition-colors ${soundOn ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' : 'text-dark-400 border-dark-700'}`}>
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
        <ActivityLog eventId={eventId} />
      </div>

      {/* ── MOBILE: Activity Log bottom drawer ── */}
      {logOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end" onClick={() => setLogOpen(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="relative bg-dark-900 border-t border-dark-700 rounded-t-3xl flex flex-col"
            style={{ maxHeight: '70vh' }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-3 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-dark-600 mx-auto" />
            </div>
            <div className="flex-1 min-h-0"><ActivityLog eventId={eventId} /></div>
          </div>
        </div>
      )}
    </div>
  );
}
