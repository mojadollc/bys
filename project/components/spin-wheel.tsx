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
  const [isSpinning, setIsSpinning] = useState(false)
  const [spinPhase, setSpinPhase] = useState<'idle' | 'fast' | 'medium' | 'slow' | 'winner'>('idle')
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [activeSliceIndex, setActiveSliceIndex] = useState<number | null>(null)
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([])
  const [result, setResult] = useState('Your next favorite prize is one spin away.')
  const rotation = useRef(0)
  const finishTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const phaseTimers = useRef<ReturnType<typeof setTimeout>[]>([])
  const confettiTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const winnerTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const tickTimer = useRef<ReturnType<typeof setInterval> | null>(null)
  const audioDisposeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pointerFrame = useRef<number | null>(null)
  const audioRef = useRef<ReturnType<typeof createWheelAudio>>(null)
  const wheelRef = useRef<SVGSVGElement>(null)

  const safePrizes = prizes.filter((prize) => prize.trim().length > 0)
  const segmentAngle = safePrizes.length ? 360 / safePrizes.length : 0
  const pointerPhaseClass = spinPhase === 'fast'
    ? styles.pointerFast
    : spinPhase === 'medium'
      ? styles.pointerMedium
      : spinPhase === 'slow'
        ? styles.pointerSlow
        : ''

  useEffect(() => {
    return () => {
      if (finishTimer.current) clearTimeout(finishTimer.current)
      phaseTimers.current.forEach(clearTimeout)
      if (confettiTimer.current) clearTimeout(confettiTimer.current)
      if (winnerTimer.current) clearTimeout(winnerTimer.current)
      if (tickTimer.current) clearInterval(tickTimer.current)
      if (audioDisposeTimer.current) clearTimeout(audioDisposeTimer.current)
      if (pointerFrame.current !== null) cancelAnimationFrame(pointerFrame.current)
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

  function spin() {
    if (isSpinning || safePrizes.length < 2 || !wheelRef.current) return

    phaseTimers.current.forEach(clearTimeout)
    if (winnerTimer.current) clearTimeout(winnerTimer.current)
    if (confettiTimer.current) clearTimeout(confettiTimer.current)
    if (audioDisposeTimer.current) clearTimeout(audioDisposeTimer.current)
    audioRef.current?.dispose()
    audioRef.current = createWheelAudio()
    setConfetti([])
    setSpinPhase('fast')

    const winningIndex = Math.floor(Math.random() * safePrizes.length)
    const phaseTimes = {
      medium: spinDurationMs * 0.22,
      slow: spinDurationMs * 0.5,
    }
    setSelectedIndex(winningIndex)
    audioRef.current?.startMotor(phaseTimes.medium)
    startPointerTicks(95)
    const middleAngle = winningIndex * segmentAngle + segmentAngle / 2
    const targetOffset = (360 - middleAngle) % 360
    const currentOffset = ((rotation.current % 360) + 360) % 360
    const adjustment = (targetOffset - currentOffset + 360) % 360
    const extraTurns = 5 + Math.floor(Math.random() * 3)
    rotation.current += extraTurns * 360 + adjustment

    setIsSpinning(true)
    setResult('Fast spinning · high speed')
    wheelRef.current.style.transitionDuration = `${spinDurationMs}ms`
    wheelRef.current.style.transform = `rotate(${rotation.current}deg)`

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reducedMotion) {
      const updatePointerSlice = () => {
        const wheel = wheelRef.current
        if (!wheel) return
        const matrix = new DOMMatrixReadOnly(window.getComputedStyle(wheel).transform)
        const rotationDegrees = Math.atan2(matrix.b, matrix.a) * 180 / Math.PI
        const pointerAngle = ((-rotationDegrees % 360) + 360) % 360
        const index = Math.floor(pointerAngle / segmentAngle) % safePrizes.length
        setActiveSliceIndex((current) => current === index ? current : index)
        pointerFrame.current = requestAnimationFrame(updatePointerSlice)
      }
      pointerFrame.current = requestAnimationFrame(updatePointerSlice)
      phaseTimers.current = [
        setTimeout(() => {
          setSpinPhase('medium')
          setResult('Medium spinning · lights begin to slow')
          audioRef.current?.setMotorPitch(185, phaseTimes.slow - phaseTimes.medium)
          startPointerTicks(190)
        }, phaseTimes.medium),
        setTimeout(() => {
          setSpinPhase('slow')
          setResult('Slow spinning · where will it land?')
          audioRef.current?.setMotorPitch(82, spinDurationMs - phaseTimes.slow)
          startPointerTicks(380)
        }, phaseTimes.slow),
      ]
    }
    finishTimer.current = setTimeout(() => {
      if (pointerFrame.current !== null) cancelAnimationFrame(pointerFrame.current)
      pointerFrame.current = null
      stopPointerTicks()
      setActiveSliceIndex(winningIndex)
      audioRef.current?.stopMotor()
      audioRef.current?.playCelebration()
      setSpinPhase('winner')
      setResult(`Winner! You landed on ${safePrizes[winningIndex]}!`)
      setIsSpinning(false)
      if (!reducedMotion) {
        setConfetti(createConfetti())
        confettiTimer.current = setTimeout(() => setConfetti([]), 3400)
        winnerTimer.current = setTimeout(() => setSpinPhase('idle'), 3400)
      } else {
        setSpinPhase('idle')
      }
      audioDisposeTimer.current = setTimeout(() => {
        audioRef.current?.dispose()
        audioRef.current = null
      }, 3600)
      onPrize?.(safePrizes[winningIndex], winningIndex)
    }, reducedMotion ? 60 : spinDurationMs + 100)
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
              const startAngle = index * segmentAngle
              const endAngle = (index + 1) * segmentAngle
              const [startX, startY] = pointAt(startAngle, radius)
              const [endX, endY] = pointAt(endAngle, radius)
              const middleAngle = startAngle + segmentAngle / 2
              const labelRotation = middleAngle > 90 && middleAngle < 270
                ? middleAngle + 180
                : middleAngle
              const brightSegment = [3, 4, 7].includes(index)
              const [labelX, labelY] = pointAt(middleAngle, 128)
              const sliceClassName = spinPhase === 'winner' && selectedIndex === index
                ? styles.winnerSlice
                : (spinPhase === 'medium' || spinPhase === 'slow') && activeSliceIndex === index
                  ? styles.currentSlice
                  : undefined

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

        <div className={`${styles.pointer} ${pointerPhaseClass}`} aria-hidden="true">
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
