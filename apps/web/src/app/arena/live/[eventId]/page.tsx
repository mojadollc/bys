'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { authApi, type LiveDrawState, type ActivityLogEntry } from '@/lib/auth/api';
import { useSoundEngine } from '@/hooks/useSoundEngine';
import { Trophy, Ticket, Radio, Loader2, CheckCircle2, ShieldCheck, Camera, UserCheck, Play, Eye, Flag, Clock } from 'lucide-react';

function pad(n: number) { return String(n).padStart(4, '0'); }
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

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
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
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

// Casino Lucky Wheel palette — alternating dark/light pairs like the reference
const SEG_COLORS = [
  '#c0392b', '#f39c12',
  '#1a5276', '#f39c12',
  '#1e8449', '#f39c12',
  '#6c3483', '#f39c12',
  '#c0392b', '#f39c12',
  '#1a5276', '#f39c12',
  '#1e8449', '#f39c12',
  '#6c3483', '#f39c12',
];

const SEG_TEXT_COLORS = [
  '#ffffff', '#1a1a1a',
  '#ffffff', '#1a1a1a',
  '#ffffff', '#1a1a1a',
  '#ffffff', '#1a1a1a',
  '#ffffff', '#1a1a1a',
  '#ffffff', '#1a1a1a',
  '#ffffff', '#1a1a1a',
  '#ffffff', '#1a1a1a',
];

function buildWheelNums(max: number): number[] {
  const set = new Set<number>();
  while (set.size < SEGMENTS) set.add(Math.floor(Math.random() * max) + 1);
  return Array.from(set);
}

function RouletteWheel({
  ticketCount, running, slowdown, onTick, landingTarget, highlightWhenStopped,
}: {
  ticketCount: number;
  running: boolean;
  slowdown: number;
  onTick?: (isSlow: boolean) => void;
  landingTarget?: number | null;
  highlightWhenStopped?: boolean;
}) {
  const max = Math.max(ticketCount, SEGMENTS + 1);
  const [nums, setNums] = useState<number[]>(() => buildWheelNums(max));

  const angleRef        = useRef(0);
  const velRef          = useRef(TWO_PI * 4);
  const rafRef          = useRef<number>(0);
  const lastTRef        = useRef<number>(0);
  const reshuffleRef    = useRef<number>(0);
  const lockedRef       = useRef(false);
  const prevSegRef      = useRef(-1);
  const pointerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [displayAngle, setDisplayAngle]   = useState(0);
  const [landingNum, setLandingNum]       = useState<number | null>(null);
  const [studTick, setStudTick]           = useState(0);
  const snapTargetRef                     = useRef<number | null>(null);
  const [snapping, setSnapping]           = useState(false);
  const [segBlink, setSegBlink]           = useState(false);
  const [pointerDeg, setPointerDeg]       = useState(0); // mechanical bounce angle

  // Kick the pointer and play tick — called on every segment crossing
  const kickPointer = useCallback((isSlow: boolean) => {
    if (pointerTimerRef.current) clearTimeout(pointerTimerRef.current);
    setPointerDeg(isSlow ? -22 : -18);
    const snapBack = isSlow ? 180 : 120;
    pointerTimerRef.current = setTimeout(() => {
      setPointerDeg(4);
      setTimeout(() => setPointerDeg(0), 60);
    }, snapBack);
    onTick?.(isSlow);
  }, [onTick]);

  useEffect(() => {
    const id = setInterval(() => setStudTick((n) => n + 1), 120);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!highlightWhenStopped || running) return;
    const id = setInterval(() => setSegBlink((b) => !b), 300);
    return () => clearInterval(id);
  }, [highlightWhenStopped, running]);

  // Reset on new scramble
  useEffect(() => {
    if (running) {
      setNums(buildWheelNums(max));
      velRef.current = TWO_PI * 4;
      setLandingNum(null);
      reshuffleRef.current = 0;
      lockedRef.current = false;
      snapTargetRef.current = null;
      setSnapping(false);
      prevSegRef.current = -1;
      setPointerDeg(0);
    }
  }, [running, max]);

  // When landingTarget arrives (wheel stopped, winner picked), inject the winning
  // number into a random segment and animate the wheel to stop with the needle on it.
  useEffect(() => {
    if (!landingTarget || running || lockedRef.current) return;
    lockedRef.current = true;

    const winIdx = Math.floor(Math.random() * SEGMENTS);
    const newNums = buildWheelNums(max);
    newNums[winIdx] = landingTarget;
    setNums(newNums);

    const segAngle = TWO_PI / SEGMENTS;
    const segCenterAngle = winIdx * segAngle + segAngle / 2 - Math.PI / 2;
    const pointerAngle = (TWO_PI * 3) / 4;
    let targetAngle = ((pointerAngle - segCenterAngle) % TWO_PI + TWO_PI) % TWO_PI;
    targetAngle += TWO_PI * 3;

    snapTargetRef.current = targetAngle;
    setSnapping(true);
    setLandingNum(landingTarget);
  }, [landingTarget, running, max]);

  // Snap animation: ease the wheel angle toward snapTarget
  useEffect(() => {
    if (!snapping || snapTargetRef.current === null) return;
    const target = snapTargetRef.current;
    let start: number | null = null;
    const startAngle = angleRef.current;
    const DURATION = 2200;
    const segAngle = TWO_PI / SEGMENTS;

    function easeOut(t: number) { return 1 - Math.pow(1 - t, 4); }

    function frame(now: number) {
      if (start === null) start = now;
      const t = Math.min((now - start) / DURATION, 1);
      const angle = startAngle + (target - startAngle) * easeOut(t);
      angleRef.current = angle % TWO_PI;
      setDisplayAngle(angleRef.current);

      // Segment crossing detection during snap
      const totalDeg = (angle * 180) / Math.PI;
      const segDeg = (360 / SEGMENTS);
      const seg = Math.floor(totalDeg / segDeg);
      if (seg !== prevSegRef.current) {
        prevSegRef.current = seg;
        const progress = t; // 0→1, near 1 = almost stopped
        kickPointer(progress > 0.6);
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(frame);
      } else {
        setSnapping(false);
        // Final stop kick
        kickPointer(true);
      }
    }
    rafRef.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafRef.current);
  }, [snapping, kickPointer]);

  useEffect(() => {
    if (!running) {
      if (!snapping) cancelAnimationFrame(rafRef.current);
      return;
    }

    lastTRef.current = performance.now();
    const segAngle = TWO_PI / SEGMENTS;

    function frame(now: number) {
      const dt = Math.min((now - lastTRef.current) / 1000, 0.05);
      lastTRef.current = now;

      const targetVel = TWO_PI * 4 * Math.max(0, 1 - slowdown);
      velRef.current += (targetVel - velRef.current) * Math.min(dt * 3, 1);
      angleRef.current = (angleRef.current + velRef.current * dt) % TWO_PI;
      setDisplayAngle(angleRef.current);

      // Segment crossing detection
      const totalRad = angleRef.current;
      const seg = Math.floor(((totalRad % TWO_PI) + TWO_PI) % TWO_PI / segAngle);
      if (seg !== prevSegRef.current) {
        prevSegRef.current = seg;
        kickPointer(slowdown > 0.3);
      }

      if (slowdown < 0.4) {
        reshuffleRef.current += dt;
        const interval = 0.08 + slowdown * 0.3;
        if (reshuffleRef.current >= interval) {
          reshuffleRef.current = 0;
          setNums(buildWheelNums(max));
        }
      }

      rafRef.current = requestAnimationFrame(frame);
    }

    rafRef.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafRef.current);
  }, [running, slowdown, kickPointer, max, snapping]);

  const SIZE     = 540;
  const CANVAS   = SIZE + 80;
  const OFFSET   = 40;
  const CCX      = SIZE / 2 + OFFSET;
  const CCY      = SIZE / 2 + OFFSET;
  const R        = SIZE / 2 - 18;
  const RIM      = R + 12;
  const segAngle = TWO_PI / SEGMENTS;

  const glowColor   = running ? (slowdown > 0.7 ? '#ef4444' : slowdown > 0.3 ? '#f59e0b' : '#fbbf24') : '#fbbf24';
  const glowBlur    = running ? Math.round(40 + slowdown * 80) : 30;
  const glowSpread  = running ? Math.round(12 + slowdown * 28) : 8;
  const glowOpacity = running ? 0.3 + slowdown * 0.5 : 0.18;

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-dark-400 text-xs font-mono">
        Pool: <span className="text-amber-400 font-black">{ticketCount.toLocaleString()}</span> tickets
        {ticketCount > SEGMENTS && <span className="text-dark-500 ml-1">(16 shown)</span>}
      </p>

      <div className="relative mx-auto" style={{ width: 'clamp(280px, 82vw, 520px)', height: 'clamp(280px, 82vw, 520px)' }}>
        {/* Outer glow */}
        <div className="absolute inset-0 rounded-full pointer-events-none transition-all duration-300"
          style={{ boxShadow: `0 0 ${glowBlur}px ${glowSpread}px ${glowColor}`, opacity: glowOpacity }} />

        {/* Static outer rim — gold metallic ring with studs */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox={`0 0 ${CANVAS} ${CANVAS}`}>
          <defs>
            <linearGradient id="rimGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%"   stopColor="#fef3c7" />
              <stop offset="25%"  stopColor="#fbbf24" />
              <stop offset="50%"  stopColor="#f59e0b" />
              <stop offset="75%"  stopColor="#d97706" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
          </defs>
          {/* Outer dark backing ring */}
          <circle cx={CCX} cy={CCY} r={RIM + 14} fill="#1a0f00" />
          {/* Gold rim band */}
          <circle cx={CCX} cy={CCY} r={RIM + 14} fill="none" stroke="url(#rimGold)" strokeWidth="28" />
          {/* Inner rim edge */}
          <circle cx={CCX} cy={CCY} r={RIM} fill="none" stroke="#78350f" strokeWidth="2" opacity="0.8" />
          {/* Outer rim edge */}
          <circle cx={CCX} cy={CCY} r={RIM + 28} fill="none" stroke="#78350f" strokeWidth="2" opacity="0.8" />
          {/* Metallic studs — 32 bolts on the rim */}
          {Array.from({ length: 32 }).map((_, i) => {
            const a  = (i / 32) * TWO_PI - Math.PI / 2;
            const sr = RIM + 14;
            const sx = CCX + sr * Math.cos(a);
            const sy = CCY + sr * Math.sin(a);
            const isLit = (studTick + i) % 4 !== 0;
            return (
              <g key={i}>
                <circle cx={sx} cy={sy} r={6} fill="#92400e" stroke="#fbbf24" strokeWidth="1.5" />
                <circle cx={sx} cy={sy} r={3.5}
                  fill={isLit ? '#fef3c7' : '#78350f'}
                  style={isLit ? { filter: 'drop-shadow(0 0 4px #fbbf24) drop-shadow(0 0 8px #f59e0b)' } : undefined} />
              </g>
            );
          })}
          {/* Segment divider triangles on rim */}
          {Array.from({ length: SEGMENTS }).map((_, i) => {
            const a   = i * segAngle - Math.PI / 2;
            const r1  = RIM;
            const r2  = RIM + 28;
            const aL  = a - 0.04;
            const aR  = a + 0.04;
            return (
              <polygon key={i}
                points={`${CCX + r1 * Math.cos(aL)},${CCY + r1 * Math.sin(aL)} ${CCX + r1 * Math.cos(aR)},${CCY + r1 * Math.sin(aR)} ${CCX + r2 * Math.cos(a)},${CCY + r2 * Math.sin(a)}`}
                fill="#92400e" opacity="0.7" />
            );
          })}
        </svg>

        {/* Main wheel SVG — rotates */}
          <svg className="absolute inset-0 w-full h-full" viewBox={`0 0 ${CANVAS} ${CANVAS}`}
            style={{ transform: `rotate(${displayAngle}rad)`, willChange: 'transform' }}>
            <defs>
              <radialGradient id="hubGold" cx="50%" cy="50%" r="50%">
                <stop offset="0%"   stopColor="#fef9c3" />
                <stop offset="35%"  stopColor="#fbbf24" />
                <stop offset="70%"  stopColor="#d97706" />
                <stop offset="100%" stopColor="#78350f" />
              </radialGradient>
              <radialGradient id="hubShine" cx="35%" cy="30%" r="55%">
                <stop offset="0%"   stopColor="#ffffff" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </radialGradient>
              <filter id="txtShadow">
                <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodColor="#000" floodOpacity="0.8" />
              </filter>
            </defs>

            {/* Segments */}
            {nums.map((num, i) => {
              const startA  = i * segAngle - Math.PI / 2;
              const endA    = startA + segAngle;
              const midA    = startA + segAngle / 2;
              const x1 = CCX + R * Math.cos(startA); const y1 = CCY + R * Math.sin(startA);
              const x2 = CCX + R * Math.cos(endA);   const y2 = CCY + R * Math.sin(endA);
              const segColor = SEG_COLORS[i] ?? '#c0392b';
              const textColor = SEG_TEXT_COLORS[i] ?? '#ffffff';
              // Text placed at 68% radius, rotated to read outward
              const tR = R * 0.68;
              const tx = CCX + tR * Math.cos(midA);
              const ty = CCY + tR * Math.sin(midA);
              // Highlight overlay on even (dark) segments
              const hR = R * 0.42;
              const hx1 = CCX + hR * Math.cos(startA); const hy1 = CCY + hR * Math.sin(startA);
              const hx2 = CCX + hR * Math.cos(endA);   const hy2 = CCY + hR * Math.sin(endA);
              return (
                <g key={i}>
                  <path d={`M ${CCX} ${CCY} L ${x1} ${y1} A ${R} ${R} 0 0 1 ${x2} ${y2} Z`}
                    fill={segColor} stroke="#000" strokeWidth="1" />
                  {/* Subtle inner highlight arc */}
                  <path d={`M ${CCX} ${CCY} L ${hx1} ${hy1} A ${hR} ${hR} 0 0 1 ${hx2} ${hy2} Z`}
                    fill="white" opacity={i % 2 === 0 ? 0.06 : 0.03} />
                  {/* Radial gold divider line */}
                  <line x1={CCX} y1={CCY} x2={x1} y2={y1} stroke="#fbbf24" strokeWidth="1.5" opacity="0.7" />
                  <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle"
                    fontSize="19" fontFamily="monospace" fontWeight="900" fill={textColor}
                    filter="url(#txtShadow)"
                    transform={`rotate(${(midA * 180) / Math.PI + 90},${tx},${ty})`}>
                    {padTicket(num, max)}
                  </text>
                </g>
              );
            })}

            {/* Gold border ring */}
            <circle cx={CCX} cy={CCY} r={R} fill="none" stroke="#fbbf24" strokeWidth="5" opacity="0.95" />
            <circle cx={CCX} cy={CCY} r={R - 6} fill="none" stroke="#f59e0b" strokeWidth="1" opacity="0.4" />

            {/* Blinking highlight on landed segment */}
            {highlightWhenStopped && !running && landingNum !== null && (() => {
              const needleInWheel = ((-displayAngle % TWO_PI) + TWO_PI) % TWO_PI;
              const hitIdx = Math.floor(((needleInWheel + Math.PI / 2 + TWO_PI) % TWO_PI) / segAngle) % SEGMENTS;
              const sA = hitIdx * segAngle - Math.PI / 2;
              const eA = sA + segAngle;
              return (
                <path d={`M ${CCX} ${CCY} L ${CCX + R * Math.cos(sA)} ${CCY + R * Math.sin(sA)} A ${R} ${R} 0 0 1 ${CCX + R * Math.cos(eA)} ${CCY + R * Math.sin(eA)} Z`}
                  fill="white" opacity={segBlink ? 0.4 : 0} style={{ transition: 'opacity 0.15s ease' }} />
              );
            })()}

            {/* Gold studs at segment boundaries */}
            {Array.from({ length: SEGMENTS }).map((_, i) => {
              const a = i * segAngle - Math.PI / 2;
              return <circle key={i} cx={CCX + (R - 4) * Math.cos(a)} cy={CCY + (R - 4) * Math.sin(a)}
                r="5.5" fill="#fbbf24" stroke="#92400e" strokeWidth="1"
                style={{ filter: 'drop-shadow(0 0 3px #fbbf24)' }} />;
            })}

            {/* Hub spokes */}
            {Array.from({ length: 8 }).map((_, i) => {
              const a = (i / 8) * TWO_PI;
              return <line key={i} x1={CCX + 28 * Math.cos(a)} y1={CCY + 28 * Math.sin(a)}
                x2={CCX + 56 * Math.cos(a)} y2={CCY + 56 * Math.sin(a)}
                stroke="#fbbf24" strokeWidth="3" opacity="0.7" strokeLinecap="round" />;
            })}

            {/* Hub */}
            <circle cx={CCX} cy={CCY} r={58} fill="url(#hubGold)" stroke="#fbbf24" strokeWidth="4" />
            <circle cx={CCX} cy={CCY} r={58} fill="url(#hubShine)" />
            <circle cx={CCX} cy={CCY} r={28} fill="#0a0500" stroke="#f59e0b" strokeWidth="2.5" />
            {Array.from({ length: 6 }).map((_, i) => {
              const a = (i / 6) * TWO_PI;
              return <circle key={i} cx={CCX + 42 * Math.cos(a)} cy={CCY + 42 * Math.sin(a)}
                r="4.5" fill="#fbbf24" stroke="#92400e" strokeWidth="1" opacity="0.95" />;
            })}
            <circle cx={CCX} cy={CCY} r={10} fill="#fbbf24" />
            <circle cx={CCX} cy={CCY} r={5}  fill="#fff" opacity="0.7" />
          </svg>

        {/* Pointer — mechanical bouncing arrow, pivot at top cap */}
        <div
          className="absolute left-1/2 z-20"
          style={{
            top: '-1%',
            transform: `translateX(-50%) rotate(${pointerDeg}deg)`,
            transformOrigin: '50% 12%',
            transition: pointerDeg === 0 ? 'transform 60ms ease-out' : 'none',
            filter: `drop-shadow(0 0 8px #fbbf24) drop-shadow(0 2px 8px rgba(0,0,0,0.9))`,
            willChange: 'transform',
          }}
        >
          <svg width="40" height="60" viewBox="0 0 40 60">
            <polygon points="20,58 2,4 38,4" fill="#000" opacity="0.5" transform="translate(2,2)" />
            <polygon points="20,58 2,4 38,4" fill="none" stroke="#fbbf24" strokeWidth="3" />
            <polygon points="20,58 2,4 38,4" fill="#dc2626" />
            <polygon points="20,58 2,4 20,4" fill="white" opacity="0.18" />
            <rect x="2" y="2" width="36" height="10" rx="3" fill="#fbbf24" />
            <circle cx="20" cy="7" r="5" fill="#fef3c7" />
          </svg>
        </div>
      </div>

      {/* Landing number display */}
      <div className="text-center space-y-1 min-h-[4rem]">
        {!running && landingNum !== null ? (
          <>
            <p className="text-amber-400/70 text-xs uppercase tracking-widest font-bold">Wheel landed on</p>
            <p className="font-black font-mono text-5xl"
              style={{ color: '#fbbf24', textShadow: '0 0 32px #fbbf24, 0 0 64px #f59e0b55' }}>
              #{padTicket(landingNum, max)}
            </p>
          </>
        ) : running ? (
          <p className="font-black text-xl uppercase tracking-widest animate-pulse"
            style={{ color: glowColor, textShadow: `0 0 16px ${glowColor}` }}>
            {slowdown > 0.7 ? '🔥 Almost…' : slowdown > 0.3 ? '⏳ Slowing…' : '🎡 Spinning…'}
          </p>
        ) : null}
      </div>
    </div>
  );
}

// ── Scramble Countdown ────────────────────────────────────────────────────────

function ScrambleCountdown({ startedAt, durationSec, onSlowdown }: {
  startedAt: string;
  durationSec: number;
  onSlowdown: (v: number) => void;
}) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    function calc() {
      const elapsed = (Date.now() - new Date(startedAt).getTime()) / 1000;
      const rem = Math.max(0, durationSec - elapsed);
      setRemaining(rem);
      // slowdown ramps from 0 → 1 over the last 5 seconds
      const slowdown = rem <= 5 ? Math.max(0, Math.min(1, (5 - rem) / 5)) : 0;
      onSlowdown(slowdown);
    }
    calc();
    const id = setInterval(calc, 100);
    return () => clearInterval(id);
  }, [startedAt, durationSec, onSlowdown]);

  const pct = Math.max(0, (remaining / durationSec) * 100);
  const isSlow = remaining <= 5 && remaining > 0;
  const isVeryClose = remaining <= 2 && remaining > 0;

  return (
    <div className="space-y-2 text-center">
      <p className={`font-black text-5xl font-mono transition-colors duration-300 ${
        isVeryClose ? 'text-red-400 animate-pulse' : isSlow ? 'text-amber-400' : 'text-brand-400'
      }`}>
        {remaining.toFixed(1)}s
      </p>
      <div className="w-full bg-dark-700 rounded-full h-2 overflow-hidden">
        <div
          className={`h-2 rounded-full transition-all duration-100 ${
            isVeryClose ? 'bg-red-500' : isSlow ? 'bg-amber-500' : 'bg-brand-500'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {isSlow && (
        <p className={`text-xs font-bold uppercase tracking-widest animate-pulse ${
          isVeryClose ? 'text-red-400' : 'text-amber-400'
        }`}>
          {isVeryClose ? '🔥 Almost there…' : '⏳ Slowing down…'}
        </p>
      )}
    </div>
  );
}

// ── Confetti ──────────────────────────────────────────────────────────────────

function Confetti() {
  const pieces = Array.from({ length: 60 }, (_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    delay: `${Math.random() * 1.5}s`,
    color: ['#f59e0b', '#6366f1', '#10b981', '#ef4444', '#3b82f6', '#ec4899', '#f97316'][i % 7],
    size: `${6 + Math.random() * 10}px`,
  }));
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-50">
      {pieces.map((p) => (
        <div key={p.id} className="absolute top-0 animate-confetti-fall"
          style={{ left: p.left, animationDelay: p.delay, width: p.size, height: p.size,
            backgroundColor: p.color, borderRadius: Math.random() > 0.5 ? '50%' : '2px' }} />
      ))}
    </div>
  );
}

// ── Ordinal helper ────────────────────────────────────────────────────────────

function ordinal(n: number) {
  const s = ['th','st','nd','rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

// ── Waiting For Pick Card ─────────────────────────────────────────────────────

function WaitingForPickCard({ status }: { status: 'scrambled' | 'starting'; prizeLabel?: string; prizeOrdinal?: number }) {
  const [blink, setBlink] = useState(true);
  useEffect(() => {
    const id = setInterval(() => setBlink((b) => !b), 700);
    return () => clearInterval(id);
  }, []);

  const isStarting = status === 'starting';

  return (
    <div className="relative mx-auto max-w-sm">
      <div className={`absolute inset-0 rounded-3xl blur-2xl transition-all duration-700 ${
        blink
          ? (isStarting ? 'bg-indigo-500/30 scale-105' : 'bg-brand-500/30 scale-105')
          : (isStarting ? 'bg-indigo-500/10 scale-100' : 'bg-brand-500/10 scale-100')
      }`} />
      <div className={`relative border-2 rounded-3xl px-5 py-6 flex flex-col items-center gap-4 text-center transition-all duration-700 ${
        blink
          ? (isStarting
              ? 'bg-dark-800 border-indigo-400/80 shadow-2xl shadow-indigo-500/30'
              : 'bg-dark-800 border-brand-400/80 shadow-2xl shadow-brand-500/30')
          : (isStarting
              ? 'bg-dark-800 border-indigo-500/30 shadow-lg shadow-indigo-500/10'
              : 'bg-dark-800 border-brand-500/30 shadow-lg shadow-brand-500/10')
      }`}>
        <div className={`text-5xl transition-all duration-700 ${blink ? 'scale-110' : 'scale-100'}`}>
          {isStarting ? '⏳' : '🎲'}
        </div>
        <div className="space-y-2">
          <p className={`font-black text-2xl uppercase tracking-wide transition-all duration-700 ${
            blink
              ? (isStarting ? 'text-indigo-300' : 'text-brand-300')
              : (isStarting ? 'text-indigo-500' : 'text-brand-500')
          }`}>
            {isStarting ? 'Get Ready!' : 'Tickets Shuffled!'}
          </p>
          <p className={`font-semibold text-base transition-all duration-700 ${
            blink ? 'text-slate-300' : 'text-slate-400'
          }`}>
            {isStarting
              ? 'Waiting for host to scramble the tickets'
              : 'Waiting for host to pick a winner…'}
          </p>
        </div>
        <div className="flex gap-2">
          {[0,1,2,3,4].map((i) => (
            <div key={i}
              className={`w-2.5 h-2.5 rounded-full animate-pulse ${
                isStarting ? 'bg-indigo-500' : 'bg-brand-500'
              }`}
              style={{ animationDelay: `${i * 0.2}s` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Waiting Between Prizes Card ───────────────────────────────────────────────

function WaitingNextPrizeCard({ nextPrizeLabel, nextPrizeNumber }: { nextPrizeLabel: string; nextPrizeNumber: number }) {
  const [blink, setBlink] = useState(true);
  useEffect(() => {
    const id = setInterval(() => setBlink((b) => !b), 900);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="relative mx-auto max-w-sm">
      <div className={`absolute inset-0 rounded-3xl blur-2xl transition-all duration-700 ${
        blink ? 'bg-violet-500/25 scale-105' : 'bg-violet-500/8 scale-100'
      }`} />
      <div className={`relative border-2 rounded-3xl px-5 py-6 flex flex-col items-center gap-4 text-center transition-all duration-700 ${
        blink
          ? 'bg-dark-800 border-violet-400/70 shadow-2xl shadow-violet-500/25'
          : 'bg-dark-800 border-violet-500/25 shadow-lg shadow-violet-500/8'
      }`}>
        <div className={`text-5xl transition-all duration-700 ${blink ? 'scale-110' : 'scale-100'}`}>🏅</div>
        <div className="space-y-2">
          <p className={`font-black text-lg uppercase tracking-wide transition-all duration-700 ${
            blink ? 'text-violet-300' : 'text-violet-500'
          }`}>Up Next</p>
          <p className="text-white font-bold text-base">{nextPrizeLabel}</p>
          <p className="text-dark-300 text-sm">
            Waiting for host to start the {ordinal(nextPrizeNumber)} prize
          </p>
        </div>
        <div className="flex gap-2">
          {[0,1,2,3,4].map((i) => (
            <div key={i} className="w-2.5 h-2.5 rounded-full bg-violet-500 animate-pulse"
              style={{ animationDelay: `${i * 0.25}s` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Winner Card ───────────────────────────────────────────────────────────────

function WinnerCard({ pick }: { pick: LiveDrawState['picks'][0] }) {
  const [blink, setBlink] = useState(true);
  useEffect(() => {
    const id = setInterval(() => setBlink((b) => !b), 600);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="w-full max-w-lg mx-auto animate-pop-in px-1">
      <div className="bg-gradient-to-b from-amber-500/30 via-brand-500/20 to-dark-800 border-2 border-amber-400/60 rounded-3xl p-6 space-y-4 shadow-2xl shadow-amber-500/20 text-center">
        <div className="text-5xl">🏆</div>
        <p className="text-amber-400 font-bold text-xs uppercase tracking-widest">{pick.prizeLabel}</p>
        {/* Ticket number */}
        <div className="text-5xl sm:text-7xl font-black font-mono text-white drop-shadow-[0_0_30px_rgba(249,115,22,0.6)] break-all">
          #{pad(pick.ticketNumber ?? 0)}
        </div>
        {/* Winner name */}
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
          <p className="text-amber-400/80 text-sm mt-0.5">
            You won <span className="text-white font-bold">{pick.prizeLabel}</span>!
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Revealed Winners Board ────────────────────────────────────────────────────

function RevealedBoard({ picks, raffleTitle, drawnAt }: {
  picks: LiveDrawState['picks'];
  raffleTitle?: string;
  drawnAt?: string;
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

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function LiveDrawPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [state, setState] = useState<LiveDrawState | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const { playTick, playSlowTick, playBlast } = useSoundEngine();

  const handleTick = useCallback((isSlow: boolean) => {
    if (isSlow) playSlowTick(); else playTick();
  }, [playTick, playSlowTick]);

  // Scroll to top and lock body on mount
  useEffect(() => {
    window.scrollTo(0, 0);
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  // Derived display state — all driven by server data
  const [showConfetti, setShowConfetti]   = useState(false);
  const [justRevealedIdx, setJustRevealedIdx] = useState<number | null>(null);
  const [scrambleSlowdown, setScrambleSlowdown] = useState(0);
  const prevRevealedCount = useRef(0);
  const confettiTimer     = useRef<ReturnType<typeof setTimeout> | null>(null);

  const poll = useCallback(async () => {
    try {
      const s = await authApi.getLiveDrawState(eventId);
      setState(s);
    } catch { /* silent */ }
  }, [eventId]);

  useEffect(() => {
    poll();
    const id = setInterval(poll, 2000);
    return () => clearInterval(id);
  }, [poll]);

  // Trigger confetti + blast sound when a new reveal happens
  useEffect(() => {
    if (!state) return;
    const revealedCount = state.picks.filter((p) => p.isRevealed).length;
    if (revealedCount > prevRevealedCount.current) {
      prevRevealedCount.current = revealedCount;
      const latest = state.picks.filter((p) => p.isRevealed).sort((a, b) => b.prizeIndex - a.prizeIndex)[0];
      if (latest) {
        setJustRevealedIdx(latest.prizeIndex);
        setShowConfetti(true);
        playBlast();
        if (confettiTimer.current) clearTimeout(confettiTimer.current);
        confettiTimer.current = setTimeout(() => setShowConfetti(false), 6000);
      }
    }
  }, [state, playBlast]);

  if (!state) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  const totalTickets = state.raffle?.soldTickets || state.raffle?.maxTickets || 20;
  const allRevealed  = state.picks.filter((p) => p.isRevealed);

  // Scramble state derived from server
  const scrambleActive = (() => {
    if (!state.scrambleStartedAt || !state.scrambleDurationSec) return false;
    const elapsed = (Date.now() - new Date(state.scrambleStartedAt).getTime()) / 1000;
    return elapsed < state.scrambleDurationSec;
  })();

  // Current active prize = first not yet picked
  const activePrizeIdx = state.prizes.findIndex((_, i) => !state.picks.find((p) => p.prizeIndex === i));
  // Pick awaiting reveal (picked but not yet revealed)
  const activePick = state.picks.find((p) => !p.isRevealed) ?? null;
  const currentPrize = activePick
    ? state.prizes[activePick.prizeIndex]
    : activePrizeIdx >= 0 ? state.prizes[activePrizeIdx] : null;

  // The pick that was just revealed (for the winner card)
  const justRevealedPick = justRevealedIdx !== null
    ? state.picks.find((p) => p.prizeIndex === justRevealedIdx && p.isRevealed) ?? null
    : null;

  const isAllDone = state.status === 'COMPLETED' ||
    (state.prizes.length > 0 && allRevealed.length === state.prizes.length);

  // Detect whether the current scrambleStartedAt belongs to the active prize.
  // It does NOT if the last reveal happened AFTER scrambleStartedAt.
  const lastRevealedAt = allRevealed.length > 0
    ? Math.max(...state.picks.filter((p) => p.isRevealed && p.revealedAt).map((p) => new Date(p.revealedAt!).getTime()))
    : 0;
  const scrambleBelongsToCurrentPrize = state.scrambleStartedAt
    ? new Date(state.scrambleStartedAt).getTime() > lastRevealedAt
    : false;

  // Between prizes: prev prize revealed, scramble not yet started for next prize
  const isBetweenPrizes = state.status === 'LIVE'
    && !activePick
    && activePrizeIdx > 0
    && !scrambleBelongsToCurrentPrize
    && !justRevealedPick;

  // "Selecting winner" escape: if scramble ended >8s ago and still no pick, bail out of stuck state
  const [selectingTimedOut, setSelectingTimedOut] = useState(false);
  const selectingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSelectingState = state.status === 'LIVE' && !scrambleActive && !activePick
    && activePrizeIdx >= 0 && scrambleBelongsToCurrentPrize && !isBetweenPrizes;
  useEffect(() => {
    if (isSelectingState) {
      if (!selectingTimeoutRef.current) {
        selectingTimeoutRef.current = setTimeout(() => setSelectingTimedOut(true), 8000);
      }
    } else {
      if (selectingTimeoutRef.current) { clearTimeout(selectingTimeoutRef.current); selectingTimeoutRef.current = null; }
      setSelectingTimedOut(false);
    }
  }, [isSelectingState]);

  return (
    <div className="fixed inset-0 bg-dark-900 flex flex-col lg:flex-row overflow-hidden" style={{ zIndex: 9999 }}>
      {showConfetti && <Confetti />}

      <div className="pointer-events-none fixed inset-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-brand-500/5 blur-3xl" />
      </div>

      {/* ── MAIN: Draw Stage ── */}
      <div className="flex-1 flex flex-col overflow-y-auto overscroll-contain">
        {/* Top bar — mobile only */}
        <div
          className="flex items-center justify-between px-4 py-3 border-b border-dark-800 lg:hidden flex-shrink-0"
          style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-white font-bold text-sm truncate">{state.raffleTitle}</span>
          </div>
          <button
            onClick={() => setLogOpen(v => !v)}
            className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-full touch-manipulation"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Log
          </button>
        </div>

        {/* Draw content — centered */}
        <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 gap-6 z-10">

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

          {/* Prize progress pills */}
          {state.prizes.length > 1 && (
            <div className="flex flex-wrap justify-center gap-2">
              {state.prizes.map((prize, i) => {
                const pick = state.picks.find((p) => p.prizeIndex === i);
                const isRevealed = pick?.isRevealed;
                const isPicked   = !!pick && !isRevealed;
                const isActive   = i === activePrizeIdx;
                return (
                  <div key={i} className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                    isRevealed ? 'bg-green-500/15 border-green-500/40 text-green-400'
                    : isPicked  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                    : isActive  ? 'bg-brand-500/20 border-brand-500/60 text-brand-300 animate-pulse'
                                : 'bg-dark-700 border-dark-600 text-dark-400'
                  }`}>
                    {isRevealed ? '✅' : isPicked ? '🎯' : isActive ? '🎲' : '⏳'} {prize.label}
                  </div>
                );
              })}
            </div>
          )}

          {/* ── NOT LIVE YET ── */}
          {state.status !== 'LIVE' && state.status !== 'COMPLETED' && (
            <div className="text-center space-y-4">
              <div className="w-20 h-20 rounded-2xl bg-dark-700 border border-dark-600 flex items-center justify-center mx-auto">
                <Ticket className="w-10 h-10 text-dark-300" />
              </div>
              <p className="text-dark-200 text-lg">Waiting for the draw to start…</p>
              <p className="text-dark-400 text-sm">The host will begin shortly. Stay tuned!</p>
            </div>
          )}

          {/* ── LIVE: Scrambling ── */}
          {state.status === 'LIVE' && scrambleActive && (
            <div className="w-full max-w-2xl space-y-5">
              <div className="text-center space-y-1">
                <p className="text-brand-400 font-bold text-xl animate-pulse">🎲 Shuffling all tickets…</p>
                {currentPrize && <p className="text-white font-semibold">Drawing for: {currentPrize.label}</p>}
              </div>
              <ScrambleCountdown startedAt={state.scrambleStartedAt!} durationSec={state.scrambleDurationSec!} onSlowdown={setScrambleSlowdown} />
              <RouletteWheel ticketCount={totalTickets} running={true} slowdown={scrambleSlowdown} onTick={handleTick} landingTarget={null} />
              {allRevealed.length > 0 && <RevealedBoard picks={state.picks} raffleTitle={state.raffleTitle} />}
            </div>
          )}

          {/* ── LIVE: Between prizes ── */}
          {isBetweenPrizes && (
            <div className="w-full max-w-lg text-center space-y-6">
              <WaitingNextPrizeCard nextPrizeLabel={state.prizes[activePrizeIdx]?.label ?? `Prize ${activePrizeIdx + 1}`} nextPrizeNumber={activePrizeIdx + 1} />
              <RouletteWheel ticketCount={totalTickets} running={false} slowdown={0} landingTarget={null} />
              {allRevealed.length > 0 && <RevealedBoard picks={state.picks} raffleTitle={state.raffleTitle} />}
            </div>
          )}

          {/* ── LIVE: Scramble done, auto-pick in progress (brief transition) ── */}
          {isSelectingState && !selectingTimedOut && (
            <div className="w-full max-w-lg text-center space-y-6">
              <p className="text-brand-400 font-bold text-lg uppercase tracking-widest">{currentPrize?.label}</p>
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-8 h-8 text-brand-400 animate-spin" />
                <p className="text-dark-200 text-sm animate-pulse">Selecting winner…</p>
              </div>
              <RouletteWheel ticketCount={totalTickets} running={false} slowdown={0} landingTarget={null} />
              {allRevealed.length > 0 && <RevealedBoard picks={state.picks} raffleTitle={state.raffleTitle} />}
            </div>
          )}

          {/* ── LIVE: Winner picked — wheel animates to winning number, then show Reveal card ── */}
          {state.status === 'LIVE' && activePick && !activePick.isRevealed && (
            <div className="w-full max-w-2xl text-center space-y-5">
              <p className="text-brand-400 font-bold text-lg uppercase tracking-widest">{currentPrize?.label}</p>

              {/* Wheel decelerates and locks onto the winning ticket number */}
              <RouletteWheel
                ticketCount={totalTickets}
                running={false}
                slowdown={1}
                landingTarget={activePick.ticketNumber ?? null}
                highlightWhenStopped={true}
              />

              {/* Reveal the Winner card — shown after wheel settles */}
              <div className="animate-pop-in" style={{ animationDuration: '0.8s', animationDelay: '2.4s', animationFillMode: 'both' }}>
                <div className="relative mx-auto max-w-sm">
                  {/* Pulsing glow behind card */}
                  <div className="absolute inset-0 rounded-3xl blur-2xl bg-amber-500/30 animate-pulse" />
                  <div className="relative border-2 border-amber-400/70 rounded-3xl overflow-hidden"
                    style={{ background: 'linear-gradient(160deg, #1a1200 0%, #0d1117 60%)' }}>
                    {/* Gold shimmer top bar */}
                    <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg, transparent, #fbbf24, #f97316, #fbbf24, transparent)' }} />

                    <div className="px-6 py-6 flex flex-col items-center gap-4">
                      {/* Ticket number — the wheel landed here */}
                      <div className="space-y-1">
                        <p className="text-amber-400/70 text-xs font-bold uppercase tracking-widest">Wheel landed on</p>
                        <p className="font-black font-mono text-6xl text-white"
                          style={{ textShadow: '0 0 32px rgba(249,115,22,0.8), 0 0 64px rgba(249,115,22,0.4)' }}>
                          #{padTicket(activePick.ticketNumber ?? 0, totalTickets)}
                        </p>
                      </div>

                      {/* Divider */}
                      <div className="w-full h-px" style={{ background: 'linear-gradient(90deg, transparent, rgba(251,191,36,0.4), transparent)' }} />

                      {/* Mystery card */}
                      <div className="w-full rounded-2xl px-5 py-4 flex flex-col items-center gap-3"
                        style={{ background: 'rgba(251,191,36,0.06)', border: '1px solid rgba(251,191,36,0.2)' }}>
                        <div className="text-4xl animate-pulse">🎴</div>
                        <p className="text-amber-300 font-black text-xl uppercase tracking-wide">Winner Selected!</p>
                        <p className="text-slate-400 text-sm">The winning ticket has been locked in.<br />The host will reveal the winner shortly…</p>
                        <div className="flex gap-2 mt-1">
                          {[0,1,2,3,4].map((i) => (
                            <div key={i} className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"
                              style={{ animationDelay: `${i * 0.15}s` }} />
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Gold shimmer bottom bar */}
                    <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg, transparent, #f97316, #fbbf24, #f97316, transparent)' }} />
                  </div>
                </div>
              </div>

              {allRevealed.length > 0 && <RevealedBoard picks={state.picks} raffleTitle={state.raffleTitle} />}
            </div>
          )}

          {/* ── Winner just revealed ── */}
          {justRevealedPick && (
            <div className="w-full space-y-6">
              <WinnerCard pick={justRevealedPick} />
              {allRevealed.length > 1 && (
                <RevealedBoard picks={state.picks.filter((p) => p.prizeIndex !== justRevealedPick.prizeIndex)} raffleTitle={state.raffleTitle} />
              )}
              {justRevealedPick.prizeIndex + 1 < state.prizes.length && !isAllDone && (
                <p className="text-dark-400 text-sm text-center animate-pulse">⏳ Next up: {state.prizes[justRevealedPick.prizeIndex + 1]?.label}</p>
              )}
            </div>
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

          {/* Waiting for first action after going live */}
          {state.status === 'LIVE' && !scrambleActive && activePrizeIdx === 0 && !activePick && !scrambleBelongsToCurrentPrize && (
            <div className="w-full max-w-lg text-center space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-semibold">
                <Radio className="w-4 h-4 animate-pulse" /> Draw is LIVE
              </div>
              <WaitingForPickCard status="starting" />
            </div>
          )}
        </div>
      </div>

      {/* ── DESKTOP: Activity Log sidebar ── */}
      <div className="hidden lg:flex w-80 xl:w-96 bg-dark-900 border-l border-dark-700 flex-col h-full">
        <ActivityLog eventId={eventId} />
      </div>

      {/* ── MOBILE: Activity Log bottom drawer ── */}
      {logOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end" onClick={() => setLogOpen(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="relative bg-dark-900 border-t border-dark-700 rounded-t-3xl flex flex-col"
            style={{ maxHeight: '70vh' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag handle */}
            <div className="flex items-center justify-between px-4 py-3 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-dark-600 mx-auto" />
            </div>
            <div className="flex-1 min-h-0">
              <ActivityLog eventId={eventId} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
