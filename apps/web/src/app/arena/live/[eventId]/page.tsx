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
function randomNum() { return Math.floor(Math.random() * 9999) + 1; }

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

const SEGMENTS = 16; // number of wheel segments
const TWO_PI   = Math.PI * 2;

// Christmas light colors for the rim ring
const XMAS_BULB_COLORS = [
  { on: '#ef4444', off: '#7f1d1d', glow: 'rgba(239,68,68,0.9)' },
  { on: '#22c55e', off: '#14532d', glow: 'rgba(34,197,94,0.9)' },
  { on: '#facc15', off: '#713f12', glow: 'rgba(250,204,21,0.9)' },
  { on: '#3b82f6', off: '#1e3a5f', glow: 'rgba(59,130,246,0.9)' },
  { on: '#f97316', off: '#7c2d12', glow: 'rgba(249,115,22,0.9)' },
  { on: '#ec4899', off: '#831843', glow: 'rgba(236,72,153,0.9)' },
];

function padTicket(n: number, max: number) {
  const digits = max >= 10000 ? 5 : 4;
  return String(n).padStart(digits, '0');
}

// Segment colors — vibrant Lucky-Wheel casino palette (8 colors × 2)
const SEG_COLORS = [
  '#dc2626', // red
  '#2563eb', // blue
  '#16a34a', // green
  '#d97706', // amber
  '#7c3aed', // violet
  '#0891b2', // cyan
  '#db2777', // pink
  '#ea580c', // orange
  '#dc2626', '#2563eb', '#16a34a', '#d97706',
  '#7c3aed', '#0891b2', '#db2777', '#ea580c',
];

// Lighter tint for text contrast per segment
const SEG_TEXT: Record<string, string> = {
  '#dc2626': '#fecaca',
  '#2563eb': '#bfdbfe',
  '#16a34a': '#bbf7d0',
  '#d97706': '#fde68a',
  '#7c3aed': '#ddd6fe',
  '#0891b2': '#a5f3fc',
  '#db2777': '#fbcfe8',
  '#ea580c': '#fed7aa',
};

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
  /** When true and wheel is stopped on a target, blink the landed segment */
  highlightWhenStopped?: boolean;
}) {
  const max = Math.max(ticketCount, SEGMENTS + 1);
  const [nums, setNums] = useState<number[]>(() => buildWheelNums(max));

  const angleRef     = useRef(0);
  const velRef       = useRef(TWO_PI * 4);
  const rafRef       = useRef<number>(0);
  const lastTRef     = useRef<number>(0);
  const reshuffleRef = useRef<number>(0);
  // Track whether we've already locked the wheel onto the target
  const lockedRef    = useRef(false);
  const [displayAngle, setDisplayAngle] = useState(0);
  const [landingNum, setLandingNum]     = useState<number | null>(null);
  const [lightTick, setLightTick]       = useState(0);
  // Snap animation state: null = not snapping, number = target angle
  const snapTargetRef = useRef<number | null>(null);
  const [snapping, setSnapping]         = useState(false);
  // Blink state for the landed segment highlight
  const [segBlink, setSegBlink]         = useState(false);

  useEffect(() => {
    const id = setInterval(() => setLightTick((n) => n + 1), 350);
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
    }
  }, [running, max]);

  // When landingTarget arrives (wheel stopped, winner picked), inject the winning
  // number into a random segment and animate the wheel to stop with the needle on it.
  useEffect(() => {
    if (!landingTarget || running || lockedRef.current) return;
    lockedRef.current = true;

    // Place the winning number at a random segment index
    const winIdx = Math.floor(Math.random() * SEGMENTS);
    const newNums = buildWheelNums(max);
    newNums[winIdx] = landingTarget;
    setNums(newNums);

    // Compute the angle the wheel must be at so the needle (top = 270° = 3π/2)
    // points at the center of segment winIdx.
    // Segment i center angle (from SVG start = -π/2): i * segAngle + segAngle/2 - π/2
    const segAngle = TWO_PI / SEGMENTS;
    const segCenterAngle = winIdx * segAngle + segAngle / 2 - Math.PI / 2;
    // Needle is at top (3π/2). We need: (3π/2 - wheelAngle) mod 2π = segCenterAngle
    // => wheelAngle = 3π/2 - segCenterAngle  (mod 2π)
    const pointerAngle = (TWO_PI * 3) / 4;
    let targetAngle = ((pointerAngle - segCenterAngle) % TWO_PI + TWO_PI) % TWO_PI;
    // Add extra full rotations so the wheel visibly decelerates into position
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
    const DURATION = 2200; // ms

    function easeOut(t: number) {
      return 1 - Math.pow(1 - t, 4); // quartic ease-out
    }

    function frame(now: number) {
      if (start === null) start = now;
      const t = Math.min((now - start) / DURATION, 1);
      const angle = startAngle + (target - startAngle) * easeOut(t);
      angleRef.current = angle % TWO_PI;
      setDisplayAngle(angleRef.current);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(frame);
      } else {
        setSnapping(false);
      }
    }
    rafRef.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafRef.current);
  }, [snapping]);

  useEffect(() => {
    if (!running) {
      if (!snapping) cancelAnimationFrame(rafRef.current);
      return;
    }

    lastTRef.current = performance.now();

    function frame(now: number) {
      const dt = Math.min((now - lastTRef.current) / 1000, 0.05);
      lastTRef.current = now;

      const targetVel = TWO_PI * 4 * Math.max(0, 1 - slowdown);
      velRef.current += (targetVel - velRef.current) * Math.min(dt * 3, 1);
      angleRef.current = (angleRef.current + velRef.current * dt) % TWO_PI;
      setDisplayAngle(angleRef.current);

      if (slowdown < 0.4) {
        reshuffleRef.current += dt;
        const interval = 0.08 + slowdown * 0.3;
        if (reshuffleRef.current >= interval) {
          reshuffleRef.current = 0;
          setNums(buildWheelNums(max));
        }
      }

      onTick?.(slowdown > 0.3);
      rafRef.current = requestAnimationFrame(frame);
    }

    rafRef.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafRef.current);
  }, [running, slowdown, onTick, max, snapping]);

  // Responsive size: clamp between 280px (mobile) and 460px (desktop)
  const SIZE   = 460;
  const CX     = SIZE / 2;
  const CY     = SIZE / 2;
  const R      = SIZE / 2 - 14;
  const segAngle = TWO_PI / SEGMENTS;

  // Glow color based on slowdown
  const glowColor   = slowdown > 0.7 ? '#ef4444' : slowdown > 0.3 ? '#f59e0b' : '#f97316';
  const glowBlur    = Math.round(30 + slowdown * 80);
  const glowSpread  = Math.round(10 + slowdown * 30);
  const glowOpacity = 0.25 + slowdown * 0.55;

  // Outer decorative rim radius — bulbs extend ~16px beyond this
  const RIM = R + 14;
  // SVG canvas needs extra room for the bulbs
  const CANVAS = SIZE + 80;
  const OFFSET = 40; // shift CX/CY to center in larger canvas
  const CCX = CX + OFFSET;
  const CCY = CY + OFFSET;

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-dark-400 text-xs font-mono">
        Pool: <span className="text-amber-400 font-black">{ticketCount.toLocaleString()}</span> tickets in draw
        {ticketCount > SEGMENTS && (
          <span className="text-dark-500 ml-1">(showing 16 at a time)</span>
        )}
      </p>

      {/* Wheel container — square, responsive, centered */}
      <div
        className="relative mx-auto"
        style={{
          width:  'clamp(280px, 80vw, 500px)',
          height: 'clamp(280px, 80vw, 500px)',
        }}
      >
          {/* Outer animated glow ring */}
          <div
            className="absolute inset-0 rounded-full pointer-events-none transition-all duration-300"
            style={{
              boxShadow: `0 0 ${glowBlur}px ${glowSpread}px ${glowColor}`,
              opacity: glowOpacity,
            }}
          />

          {/* Rotating decorative outer rim (studs + arcs) — separate SVG so it can spin independently */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox={`0 0 ${CANVAS} ${CANVAS}`}
            style={{
              animation: running ? `spin-rim ${Math.max(0.4, 2 - slowdown * 1.6)}s linear infinite` : 'none',
            }}
          >
            <defs>
              <radialGradient id="rimRingGrad" cx="50%" cy="50%" r="50%">
                <stop offset="88%" stopColor="transparent" />
                <stop offset="94%" stopColor="#fbbf24" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.2" />
              </radialGradient>
            </defs>
            {/* Outer decorative ring fill */}
            <circle cx={CCX} cy={CCY} r={RIM} fill="url(#rimRingGrad)" />
            {/* Outer border */}
            <circle cx={CCX} cy={CCY} r={RIM} fill="none" stroke="#fbbf24" strokeWidth="3" opacity="0.9" />
            <circle cx={CCX} cy={CCY} r={RIM + 5} fill="none" stroke="#f59e0b" strokeWidth="1" opacity="0.35" />
            {/* Christmas bulbs around the rim circle — 32 bulbs */}
            {Array.from({ length: 32 }).map((_, i) => {
              const a      = (i / 32) * TWO_PI - Math.PI / 2;
              const wireR  = RIM + 2;
              const capR   = RIM + 8;
              const bodyR  = RIM + 16;
              const wx = CCX + wireR * Math.cos(a);
              const wy = CCY + wireR * Math.sin(a);
              const cx2 = CCX + capR  * Math.cos(a);
              const cy2 = CCY + capR  * Math.sin(a);
              const bx  = CCX + bodyR * Math.cos(a);
              const by  = CCY + bodyR * Math.sin(a);
              const c   = XMAS_BULB_COLORS[i % XMAS_BULB_COLORS.length]!;
              const isOn = (lightTick + i) % 3 !== 0;
              const rot  = (a * 180) / Math.PI + 90;
              return (
                <g key={i}>
                  <line x1={wx} y1={wy} x2={cx2} y2={cy2} stroke="rgba(180,180,180,0.45)" strokeWidth="1" />
                  <rect x={cx2 - 2.5} y={cy2 - 2} width={5} height={4} fill="#555" rx="1"
                    transform={`rotate(${rot},${cx2},${cy2})`} />
                  <ellipse cx={bx} cy={by} rx={5} ry={7} fill={isOn ? c.on : c.off}
                    transform={`rotate(${rot},${bx},${by})`}
                    style={isOn ? { filter: `drop-shadow(0 0 5px ${c.glow}) drop-shadow(0 0 10px ${c.glow})` } : undefined} />
                </g>
              );
            })}
          </svg>

          {/* Main wheel SVG — rotates with displayAngle */}
          <svg
            className="absolute inset-0 w-full h-full"
            viewBox={`0 0 ${CANVAS} ${CANVAS}`}
            style={{ transform: `rotate(${displayAngle}rad)`, willChange: 'transform' }}
          >
            <defs>
              <radialGradient id="hubGrad2" cx="50%" cy="50%" r="50%">
                <stop offset="0%"   stopColor="#fef3c7" />
                <stop offset="40%"  stopColor="#fbbf24" />
                <stop offset="75%"  stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#78350f" />
              </radialGradient>
              <radialGradient id="hubInner" cx="40%" cy="35%" r="60%">
                <stop offset="0%"   stopColor="#ffffff" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </radialGradient>
              <filter id="segShadow" x="-5%" y="-5%" width="110%" height="110%">
                <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#000" floodOpacity="0.5" />
              </filter>
            </defs>

            {/* Segments */}
            {nums.map((num, i) => {
              const startA = i * segAngle - Math.PI / 2;
              const endA   = startA + segAngle;
              const x1 = CCX + R * Math.cos(startA);
              const y1 = CCY + R * Math.sin(startA);
              const x2 = CCX + R * Math.cos(endA);
              const y2 = CCY + R * Math.sin(endA);
              const midA = startA + segAngle / 2;
              const tR = R * 0.66;
              const tx = CCX + tR * Math.cos(midA);
              const ty = CCY + tR * Math.sin(midA);
              const segColor = SEG_COLORS[i] ?? '#dc2626';
              const textColor = SEG_TEXT[segColor] ?? '#fef3c7';
              const iR = R * 0.35;
              const ix1 = CCX + iR * Math.cos(startA);
              const iy1 = CCY + iR * Math.sin(startA);
              const ix2 = CCX + iR * Math.cos(endA);
              const iy2 = CCY + iR * Math.sin(endA);
              return (
                <g key={i}>
                  <path d={`M ${CCX} ${CCY} L ${x1} ${y1} A ${R} ${R} 0 0 1 ${x2} ${y2} Z`} fill={segColor} stroke="#000" strokeWidth="1.5" />
                  <path d={`M ${CCX} ${CCY} L ${ix1} ${iy1} A ${iR} ${iR} 0 0 1 ${ix2} ${iy2} Z`} fill="white" opacity="0.07" />
                  <line x1={CCX} y1={CCY} x2={x1} y2={y1} stroke="#fbbf24" strokeWidth="1" opacity="0.5" />
                  <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle" fontSize="12"
                    fontFamily="monospace" fontWeight="bold" fill={textColor} filter="url(#segShadow)"
                    transform={`rotate(${(midA * 180) / Math.PI + 90}, ${tx}, ${ty})`}>
                    {padTicket(num, max)}
                  </text>
                </g>
              );
            })}

            {/* Inner gold ring border */}
            <circle cx={CCX} cy={CCY} r={R} fill="none" stroke="#fbbf24" strokeWidth="4" opacity="0.95" />

            {/* Blinking highlight on the segment under the needle */}
            {highlightWhenStopped && !running && landingNum !== null && (() => {
              // Needle is fixed at top = angle -π/2 in world space.
              // In wheel-local space (wheel rotated by displayAngle), the needle points at:
              const needleInWheel = ((-displayAngle % TWO_PI) + TWO_PI) % TWO_PI;
              // Which segment index does that fall in?
              const hitIdx = Math.floor(((needleInWheel + Math.PI / 2 + TWO_PI) % TWO_PI) / segAngle) % SEGMENTS;
              const startA = hitIdx * segAngle - Math.PI / 2;
              const endA   = startA + segAngle;
              const x1h = CCX + R * Math.cos(startA);
              const y1h = CCY + R * Math.sin(startA);
              const x2h = CCX + R * Math.cos(endA);
              const y2h = CCY + R * Math.sin(endA);
              return (
                <path
                  d={`M ${CCX} ${CCY} L ${x1h} ${y1h} A ${R} ${R} 0 0 1 ${x2h} ${y2h} Z`}
                  fill="white"
                  opacity={segBlink ? 0.45 : 0}
                  style={{ transition: 'opacity 0.15s ease' }}
                />
              );
            })()}

            {/* Gold divider dots at segment boundaries */}
            {Array.from({ length: SEGMENTS }).map((_, i) => {
              const a  = i * segAngle - Math.PI / 2;
              const dx = CCX + (R - 3) * Math.cos(a);
              const dy = CCY + (R - 3) * Math.sin(a);
              return <circle key={i} cx={dx} cy={dy} r="5" fill="#fbbf24" opacity="0.95" style={{ filter: 'drop-shadow(0 0 3px #fbbf24)' }} />;
            })}

            {/* Hub */}
            <circle cx={CCX} cy={CCY} r="52" fill="url(#hubGrad2)" stroke="#fbbf24" strokeWidth="4" />
            <circle cx={CCX} cy={CCY} r="52" fill="url(#hubInner)" />
            <circle cx={CCX} cy={CCY} r="26" fill="#0a0500" stroke="#f59e0b" strokeWidth="2.5" />
            {Array.from({ length: 6 }).map((_, i) => {
              const a  = (i / 6) * TWO_PI;
              const bx = CCX + 38 * Math.cos(a);
              const by = CCY + 38 * Math.sin(a);
              return <circle key={i} cx={bx} cy={by} r="4" fill="#fbbf24" opacity="0.9" />;
            })}
            <circle cx={CCX} cy={CCY} r="8" fill="#fbbf24" />
            <circle cx={CCX} cy={CCY} r="4" fill="#fff" opacity="0.6" />
          </svg>

          {/* Pointer needle — fixed, does NOT rotate */}
          <div
            className="absolute left-1/2 -translate-x-1/2 z-20"
            style={{
              top: '-2%',
              filter: `drop-shadow(0 0 10px ${glowColor}) drop-shadow(0 2px 6px rgba(0,0,0,0.8))`,
            }}
          >
            <svg width="32" height="52" viewBox="0 0 32 52">
              {/* Shadow */}
              <polygon points="16,50 1,2 31,2" fill="#000" opacity="0.4" transform="translate(2,2)" />
              {/* Body */}
              <polygon points="16,50 1,2 31,2" fill={glowColor} />
              {/* Highlight */}
              <polygon points="16,50 1,2 16,2" fill="white" opacity="0.2" />
              {/* Border */}
              <polygon points="16,50 1,2 31,2" fill="none" stroke="white" strokeWidth="1.5" opacity="0.6" />
              {/* Tip circle */}
              <circle cx="16" cy="6" r="4" fill="white" opacity="0.9" />
            </svg>
          </div>
      </div>

      {/* Landing number display */}
      <div className="text-center space-y-1 min-h-[4rem]">
        {!running && landingNum !== null ? (
          <>
            <p className="text-slate-400 text-xs uppercase tracking-widest">Landed on</p>
            <p
              className="font-black font-mono text-5xl"
              style={{ color: glowColor, textShadow: `0 0 32px ${glowColor}, 0 0 64px ${glowColor}55` }}
            >
              #{padTicket(landingNum, max)}
            </p>
          </>
        ) : running ? (
          <p
            className="font-black text-xl uppercase tracking-widest animate-pulse"
            style={{ color: glowColor, textShadow: `0 0 16px ${glowColor}` }}
          >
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

  const totalTickets = state.raffle?.soldTickets ?? 500;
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
          {state.status === 'LIVE' && !scrambleActive && !activePick && activePrizeIdx >= 0 && scrambleBelongsToCurrentPrize && !isBetweenPrizes && (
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
