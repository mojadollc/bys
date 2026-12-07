'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createWheelAudio } from '../lib/wheel-audio'
import styles from './spin-wheel.module.css'

const defaultPrizes = [
  'TRY AGAIN',
  '10% OFF',
  'FREE SHIP',
  '20% OFF',
  'BONUS GIFT',
  '5% OFF',
  'JACKPOT',
  '15% OFF',
]

const segmentColors = [
  'var(--wheel-yellow)',
  'var(--wheel-orange)',
  'var(--wheel-pink)',
  'var(--wheel-purple)',
  'var(--wheel-blue)',
  'var(--wheel-yellow)',
  'var(--wheel-orange)',
  'var(--wheel-purple)',
]

const center = 200
const radius = 196
const confettiColors = [
  'var(--wheel-yellow)',
  'var(--wheel-orange)',
  'var(--wheel-pink)',
  'var(--wheel-purple)',
  'var(--wheel-blue)',
]

type ConfettiPiece = {
  id: number
  x: number
  size: number
  delay: number
  duration: number
  drift: number
  spin: number
  color: string
  round: boolean
}

function createConfetti(): ConfettiPiece[] {
  return Array.from({ length: 56 }, (_, id) => ({
    id,
    x: Math.random() * 100,
    size: 5 + Math.random() * 7,
    delay: Math.random() * 350,
    duration: 1800 + Math.random() * 1400,
    drift: (Math.random() - 0.5) * 120,
    spin: 360 + Math.random() * 720,
    color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
    round: Math.random() > 0.72,
  }))
}

function pointAt(angle: number, distance: number) {
  const radians = ((angle - 90) * Math.PI) / 180
  return [center + Math.cos(radians) * distance, center + Math.sin(radians) * distance]
}

export type SpinWheelProps = {
  prizes?: string[]
  spinDurationMs?: number
  onPrize?: (prize: string, index: number) => void
}

export function SpinWheel({
  prizes = defaultPrizes,
  spinDurationMs = 6400,
  onPrize,
}: SpinWheelProps) {
  const [isSpinning, setIsSpinning]       = useState(false)
  const [spinPhase, setSpinPhase]         = useState<'idle' | 'fast' | 'medium' | 'slow' | 'winner'>('idle')
  const [winnerIndex, setWinnerIndex]     = useState<number | null>(null)
  const [confetti, setConfetti]           = useState<ConfettiPiece[]>([])
  const [result, setResult]               = useState('Your next favorite prize is one spin away.')
  const [pointerDeg, setPointerDeg]       = useState(0)

  // Single source of truth: the cumulative rotation in degrees at the END of the last animation.
  // The Web Animations API fills forward from this value, so we never reset the transform.
  const finalRotationRef  = useRef(0)
  // Guard: only one spin can run at a time
  const spinningRef       = useRef(false)
  // Current WAAPI animation — kept so we can cancel it if needed
  const animationRef      = useRef<Animation | null>(null)

  const phaseTimers       = useRef<ReturnType<typeof setTimeout>[]>([])
  const confettiTimer     = useRef<ReturnType<typeof setTimeout> | null>(null)
  const winnerTimer       = useRef<ReturnType<typeof setTimeout> | null>(null)
  const tickTimer         = useRef<ReturnType<typeof setInterval> | null>(null)
  const audioDisposeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pointerTimer      = useRef<ReturnType<typeof setTimeout> | null>(null)
  const audioRef          = useRef<ReturnType<typeof createWheelAudio>>(null)
  const wheelRef          = useRef<SVGSVGElement>(null)

  const safePrizes   = prizes.filter((p) => p.trim().length > 0)
  const segmentAngle = safePrizes.length ? 360 / safePrizes.length : 0

  const pointerPhaseClass =
    spinPhase === 'fast'   ? styles.pointerFast   :
    spinPhase === 'medium' ? styles.pointerMedium :
    spinPhase === 'slow'   ? styles.pointerSlow   : ''

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      animationRef.current?.cancel()
      phaseTimers.current.forEach(clearTimeout)
      if (confettiTimer.current)     clearTimeout(confettiTimer.current)
      if (winnerTimer.current)       clearTimeout(winnerTimer.current)
      if (tickTimer.current)         clearInterval(tickTimer.current)
      if (audioDisposeTimer.current) clearTimeout(audioDisposeTimer.current)
      if (pointerTimer.current)      clearTimeout(pointerTimer.current)
      audioRef.current?.dispose()
    }
  }, [])

  function stopPointerTicks() {
    if (tickTimer.current) clearInterval(tickTimer.current)
    tickTimer.current = null
  }

  function startPointerTicks(intervalMs: number) {
    stopPointerTicks()
    audioRef.current?.playTick()
    tickTimer.current = setInterval(() => audioRef.current?.playTick(), intervalMs)
  }

  function kickPointer(deflect: number, snapBack: number) {
    if (pointerTimer.current) clearTimeout(pointerTimer.current)
    setPointerDeg(deflect)
    pointerTimer.current = setTimeout(() => {
      setPointerDeg(6)
      setTimeout(() => setPointerDeg(0), 60)
    }, snapBack)
  }

  function spin() {
    // Hard guard — one spin at a time, no double-trigger
    if (spinningRef.current || safePrizes.length < 2 || !wheelRef.current) return
    spinningRef.current = true

    // Cancel any leftover animation (should not exist, but be safe)
    animationRef.current?.cancel()
    animationRef.current = null

    // Clear previous timers
    phaseTimers.current.forEach(clearTimeout)
    if (winnerTimer.current)       clearTimeout(winnerTimer.current)
    if (confettiTimer.current)     clearTimeout(confettiTimer.current)
    if (audioDisposeTimer.current) clearTimeout(audioDisposeTimer.current)
    audioRef.current?.dispose()
    audioRef.current = createWheelAudio()
    setConfetti([])

    // ── Step 1: Determine winner BEFORE animation starts ──────────────────
    const winningIndex = Math.floor(Math.random() * safePrizes.length)

    // ── Step 2: Calculate the exact final rotation angle ─────────────────
    // The pointer is at the top (0°). Each segment's center is at:
    //   middleAngle = winningIndex * segmentAngle + segmentAngle / 2
    // To land that center under the top pointer, the wheel must rotate so that
    // (middleAngle + finalRotation) ≡ 0 (mod 360), i.e.:
    //   targetOffset = (360 - middleAngle) % 360
    // We add extra full rotations for a convincing spin.
    const middleAngle  = winningIndex * segmentAngle + segmentAngle / 2
    const targetOffset = (360 - middleAngle) % 360
    const currentMod   = ((finalRotationRef.current % 360) + 360) % 360
    const adjustment   = (targetOffset - currentMod + 360) % 360
    const extraTurns   = 5 + Math.floor(Math.random() * 3)   // 5–7 full rotations
    const fromDeg      = finalRotationRef.current
    const toDeg        = fromDeg + extraTurns * 360 + adjustment

    // ── Step 3: Build ONE WAAPI animation — cubic ease-out, fill forwards ─
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const duration      = reducedMotion ? 60 : spinDurationMs

    // Custom easing: fast start, smooth deceleration — no second hump
    // cubic-bezier(0.12, 0.78, 0.12, 1) matches the original --ease variable
    const easing = 'cubic-bezier(0.12, 0.78, 0.12, 1)'

    const anim = wheelRef.current.animate(
      [
        { transform: `rotate(${fromDeg}deg)` },
        { transform: `rotate(${toDeg}deg)` },
      ],
      {
        duration,
        easing,
        fill: 'forwards',   // freeze at final frame — wheel never moves again
      }
    )
    animationRef.current = anim

    // ── Step 4: Update state for UI phases ───────────────────────────────
    setIsSpinning(true)
    setWinnerIndex(null)   // clear previous winner highlight
    setSpinPhase('fast')
    setResult('Fast spinning · high speed')

    const phaseTimes = {
      medium: duration * 0.22,
      slow:   duration * 0.5,
    }

    audioRef.current?.startMotor(phaseTimes.medium)
    startPointerTicks(95)
    kickPointer(-14, 90)

    if (!reducedMotion) {
      phaseTimers.current = [
        setTimeout(() => {
          setSpinPhase('medium')
          setResult('Medium spinning · lights begin to slow')
          audioRef.current?.setMotorPitch(185, phaseTimes.slow - phaseTimes.medium)
          startPointerTicks(190)
          kickPointer(-14, 190)
        }, phaseTimes.medium),
        setTimeout(() => {
          setSpinPhase('slow')
          setResult('Slow spinning · where will it land?')
          audioRef.current?.setMotorPitch(82, duration - phaseTimes.slow)
          startPointerTicks(380)
          kickPointer(-28, 380)
        }, phaseTimes.slow),
      ]
    }

    // ── Step 5: Use animation.finished — the ONLY completion callback ─────
    // This fires exactly once when the WAAPI animation ends naturally.
    // We never use setTimeout to trigger a second rotation.
    anim.finished.then(() => {
      // Persist the final rotation so the next spin starts from here
      finalRotationRef.current = toDeg

      stopPointerTicks()
      kickPointer(-28, 240)
      audioRef.current?.stopMotor()
      audioRef.current?.playCelebration()

      setSpinPhase('winner')
      setWinnerIndex(winningIndex)
      setResult(`Winner! You landed on ${safePrizes[winningIndex]}!`)
      setIsSpinning(false)
      spinningRef.current = false   // allow next spin

      if (!reducedMotion) {
        setConfetti(createConfetti())
        confettiTimer.current = setTimeout(() => setConfetti([]), 3400)
        winnerTimer.current   = setTimeout(() => setSpinPhase('idle'), 3400)
      } else {
        setSpinPhase('idle')
      }

      audioDisposeTimer.current = setTimeout(() => {
        audioRef.current?.dispose()
        audioRef.current = null
      }, 3600)

      onPrize?.(safePrizes[winningIndex], winningIndex)
    }).catch(() => {
      // Animation was cancelled (e.g. component unmounted) — clean up silently
      spinningRef.current = false
    })
  }

  return (
    <main className={styles.page}>
      {confetti.length > 0 && (
        <div className={styles.confettiLayer} aria-hidden="true">
          {confetti.map((piece) => (
            <span
              key={piece.id}
              className={styles.confettiPiece}
              style={{
                left: `${piece.x}%`,
                width: `${piece.size}px`,
                height: `${piece.size * 1.5}px`,
                backgroundColor: piece.color,
                borderRadius: piece.round ? '50%' : '2px',
                '--confetti-delay': `${piece.delay}ms`,
                '--confetti-duration': `${piece.duration}ms`,
                '--confetti-drift': `${piece.drift}px`,
                '--confetti-spin': `${piece.spin}deg`,
              } as CSSProperties}
            />
          ))}
        </div>
      )}
      <section
        className={`${styles.wheelArea} ${spinPhase !== 'idle' ? styles[spinPhase] : ''}`}
        aria-label="Prize wheel"
      >
        <div className={styles.rim}>
          <svg
            ref={wheelRef}
            className={styles.wheel}
            viewBox="0 0 400 400"
            role="img"
            aria-label={`Prize wheel with ${safePrizes.join(', ')}`}
          >
            {safePrizes.map((prize, index) => {
              const startAngle  = index * segmentAngle
              const endAngle    = (index + 1) * segmentAngle
              const [startX, startY] = pointAt(startAngle, radius)
              const [endX, endY]     = pointAt(endAngle, radius)
              const middleAngle = startAngle + segmentAngle / 2
              const labelRotation =
                middleAngle > 90 && middleAngle < 270
                  ? middleAngle + 180
                  : middleAngle
              const brightSegment = [3, 4, 7].includes(index)
              const [labelX, labelY] = pointAt(middleAngle, 128)

              // Winner highlight: only applied after wheel is fully stopped
              const isWinner = spinPhase === 'winner' && winnerIndex === index
              const sliceClassName = isWinner ? styles.winnerSlice : undefined

              return (
                <g key={`${index}-${prize}`} className={sliceClassName}>
                  <path
                    d={`M ${center} ${center} L ${startX} ${startY} A ${radius} ${radius} 0 0 1 ${endX} ${endY} Z`}
                    fill={segmentColors[index % segmentColors.length]}
                    stroke="var(--wheel-purple)"
                    strokeWidth="2"
                  />
                  <text
                    className={styles.wheelLabel}
                    x={labelX}
                    y={labelY}
                    transform={`rotate(${labelRotation} ${labelX} ${labelY})`}
                    fill={brightSegment ? 'var(--wheel-yellow)' : 'var(--wheel-purple)'}
                    stroke={brightSegment ? 'var(--wheel-purple)' : 'var(--wheel-yellow)'}
                  >
                    {prize}
                  </text>
                </g>
              )
            })}
          </svg>
          <svg className={styles.rimLights} viewBox="0 0 400 400" aria-hidden="true">
            {Array.from({ length: 20 }, (_, index) => {
              const [cx, cy] = pointAt(index * 18, 188)
              return (
                <circle
                  key={index}
                  cx={Number(cx.toFixed(4))}
                  cy={Number(cy.toFixed(4))}
                  r="5.5"
                  style={{ '--light-delay': `${index * 28}ms` } as CSSProperties}
                />
              )
            })}
          </svg>
        </div>

        {/* Pointer — always stationary, never rotated by wheel animation */}
        <div
          className={`${styles.pointer} ${pointerPhaseClass}`}
          style={{
            transform: `translateX(-50%) rotate(${pointerDeg}deg)`,
            transition: pointerDeg === 0 ? 'transform 60ms ease-out' : 'none',
          }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 68 82">
            <path
              d="M34 78 5 13Q0 2 13 2h42q13 0 8 11L34 78Z"
              fill="var(--wheel-pink)"
              stroke="var(--wheel-purple)"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <circle cx="34" cy="15" r="7" fill="var(--wheel-yellow)" />
          </svg>
        </div>

        <div className={styles.hub} aria-hidden="true">
          <span>✦</span>
        </div>
      </section>

      <section className={styles.copy}>
        <div className={styles.eyebrow}>A little luck goes a long way</div>
        <h1 className={styles.title}>
          Give it a <span>spin.</span>
        </h1>
        <p className={styles.description}>
          One spin, one surprise. Give the wheel a whirl and see what lands your way.
        </p>
        <button
          className={styles.spinButton}
          type="button"
          onClick={spin}
          disabled={isSpinning || safePrizes.length < 2}
        >
          <span className={styles.spinIcon} aria-hidden="true">↻</span>
          <span>{isSpinning ? 'SPINNING…' : 'SPIN THE WHEEL'}</span>
        </button>
        <p className={styles.result} aria-live="polite" aria-atomic="true">
          {result}
        </p>
        <p className={styles.fineprint}>Sound effects play when you spin. No tricks. Just a tiny bit of luck.</p>
      </section>
    </main>
  )
}
