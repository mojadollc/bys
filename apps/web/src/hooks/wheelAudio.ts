export type WheelAudio = {
  startMotor: (accelerationMs: number) => void
  setMotorPitch: (frequency: number, durationMs: number) => void
  stopMotor: () => void
  playTick: (isSlow: boolean) => void
  playCelebration: () => void
  dispose: () => void
}

function makeTone(
  context: AudioContext,
  output: AudioNode,
  frequency: number,
  startAt: number,
  duration: number,
  volume: number,
  waveform: OscillatorType = 'sine',
  endFrequency?: number,
) {
  const osc = context.createOscillator()
  const gain = context.createGain()
  const endAt = startAt + duration
  osc.type = waveform
  osc.frequency.setValueAtTime(frequency, startAt)
  if (endFrequency) osc.frequency.exponentialRampToValueAtTime(endFrequency, endAt)
  gain.gain.setValueAtTime(0.0001, startAt)
  gain.gain.exponentialRampToValueAtTime(volume, startAt + Math.min(0.018, duration / 4))
  gain.gain.setValueAtTime(volume, Math.max(startAt + 0.02, endAt - 0.05))
  gain.gain.exponentialRampToValueAtTime(0.0001, endAt)
  osc.connect(gain)
  gain.connect(output)
  osc.start(startAt)
  osc.stop(endAt + 0.02)
}

function makeNoise(
  context: AudioContext,
  output: AudioNode,
  startAt: number,
  duration: number,
  volume: number,
  filterFreq = 800,
  filterType: BiquadFilterType = 'bandpass',
  filterQ = 1.0,
) {
  const bufSize = Math.ceil(context.sampleRate * duration)
  const buf = context.createBuffer(1, bufSize, context.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 0.6)
  const src = context.createBufferSource()
  const filter = context.createBiquadFilter()
  const gain = context.createGain()
  src.buffer = buf
  filter.type = filterType
  filter.frequency.value = filterFreq
  filter.Q.value = filterQ
  gain.gain.setValueAtTime(0.0001, startAt)
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)
  src.connect(filter)
  filter.connect(gain)
  gain.connect(output)
  src.start(startAt)
  src.stop(startAt + duration + 0.02)
}

export function createWheelAudio(): WheelAudio | null {
  if (typeof window === 'undefined') return null
  const AudioContextConstructor = window.AudioContext
  if (!AudioContextConstructor) return null
  try {
    const context = new AudioContextConstructor()

    // Master with slight compression to glue layers
    const compressor = context.createDynamicsCompressor()
    compressor.threshold.value = -18
    compressor.knee.value = 8
    compressor.ratio.value = 4
    compressor.attack.value = 0.003
    compressor.release.value = 0.18
    compressor.connect(context.destination)

    const master = context.createGain()
    master.gain.value = 0.72
    master.connect(compressor)

    // ── Motor: 3-layer spinning wheel sound ──────────────────────────────────
    const motorGain = context.createGain()
    motorGain.gain.value = 0.0001
    motorGain.connect(master)

    // Layer 1: sawtooth fundamental — the main mechanical whir
    let motorOsc = context.createOscillator()
    const motorFilter = context.createBiquadFilter()
    motorOsc.type = 'sawtooth'
    motorOsc.frequency.value = 55
    motorFilter.type = 'lowpass'
    motorFilter.frequency.value = 2200
    motorFilter.Q.value = 0.8
    motorOsc.connect(motorFilter)
    motorFilter.connect(motorGain)

    // Layer 2: sub sine — deep body rumble
    let subOsc = context.createOscillator()
    const subGain = context.createGain()
    subOsc.type = 'sine'
    subOsc.frequency.value = 27
    subGain.gain.value = 0.55
    subOsc.connect(subGain)
    subGain.connect(motorGain)

    // Layer 3: square rattle — the ball bouncing in the track
    let rattleOsc = context.createOscillator()
    const rattleFilter = context.createBiquadFilter()
    const rattleGain = context.createGain()
    rattleOsc.type = 'square'
    rattleOsc.frequency.value = 110
    rattleFilter.type = 'bandpass'
    rattleFilter.frequency.value = 1200
    rattleFilter.Q.value = 2.5
    rattleGain.gain.value = 0.22
    rattleOsc.connect(rattleFilter)
    rattleFilter.connect(rattleGain)
    rattleGain.connect(motorGain)

    // Layer 4: high shimmer — air/bearing noise at speed
    let shimmerOsc = context.createOscillator()
    const shimmerFilter = context.createBiquadFilter()
    const shimmerGain = context.createGain()
    shimmerOsc.type = 'sawtooth'
    shimmerOsc.frequency.value = 440
    shimmerFilter.type = 'highpass'
    shimmerFilter.frequency.value = 3000
    shimmerGain.gain.value = 0.08
    shimmerOsc.connect(shimmerFilter)
    shimmerFilter.connect(shimmerGain)
    shimmerGain.connect(motorGain)

    let motorStarted = false
    let currentMotorPitch = 55

    const resume = () => {
      if (context.state === 'suspended') void context.resume().catch(() => {})
    }

    const setMotorPitch = (frequency: number, durationMs: number) => {
      const now = context.currentTime
      const dur = Math.max(0.08, durationMs / 1000)
      // Use exponential ramp for natural deceleration feel
      const safeFreq = Math.max(frequency, 20)
      const safeCurrent = Math.max(currentMotorPitch, 20)
      motorOsc.frequency.cancelScheduledValues(now)
      motorOsc.frequency.setValueAtTime(safeCurrent, now)
      motorOsc.frequency.exponentialRampToValueAtTime(safeFreq, now + dur)
      subOsc.frequency.cancelScheduledValues(now)
      subOsc.frequency.setValueAtTime(Math.max(safeCurrent * 0.5, 10), now)
      subOsc.frequency.exponentialRampToValueAtTime(Math.max(safeFreq * 0.5, 10), now + dur)
      rattleOsc.frequency.cancelScheduledValues(now)
      rattleOsc.frequency.setValueAtTime(safeCurrent * 2, now)
      rattleOsc.frequency.exponentialRampToValueAtTime(safeFreq * 2, now + dur)
      shimmerOsc.frequency.cancelScheduledValues(now)
      shimmerOsc.frequency.setValueAtTime(safeCurrent * 8, now)
      shimmerOsc.frequency.exponentialRampToValueAtTime(safeFreq * 8, now + dur)
      // Shimmer fades out as wheel slows
      const shimmerVol = Math.min(0.08, 0.08 * (safeFreq / 220))
      shimmerGain.gain.cancelScheduledValues(now)
      shimmerGain.gain.setValueAtTime(shimmerGain.gain.value, now)
      shimmerGain.gain.linearRampToValueAtTime(shimmerVol, now + dur)
      currentMotorPitch = frequency
    }

    return {
      startMotor(accelerationMs) {
        resume()
        const now = context.currentTime
        const accelSec = Math.max(0.3, accelerationMs / 1000)
        // Start oscillators only on first call
        if (!motorStarted) {
          motorStarted = true
          motorOsc.start(now)
          subOsc.start(now)
          rattleOsc.start(now)
          shimmerOsc.start(now)
        }
        // Ramp gain: silent → full over acceleration time
        motorGain.gain.cancelScheduledValues(now)
        motorGain.gain.setValueAtTime(0.0001, now)
        motorGain.gain.exponentialRampToValueAtTime(0.085, now + 0.12)
        // Pitch: start low (55Hz) → full speed (220Hz) over acceleration
        currentMotorPitch = 55
        motorOsc.frequency.cancelScheduledValues(now)
        motorOsc.frequency.setValueAtTime(55, now)
        motorOsc.frequency.exponentialRampToValueAtTime(220, now + accelSec)
        subOsc.frequency.cancelScheduledValues(now)
        subOsc.frequency.setValueAtTime(27, now)
        subOsc.frequency.exponentialRampToValueAtTime(110, now + accelSec)
        rattleOsc.frequency.cancelScheduledValues(now)
        rattleOsc.frequency.setValueAtTime(110, now)
        rattleOsc.frequency.exponentialRampToValueAtTime(440, now + accelSec)
        shimmerOsc.frequency.cancelScheduledValues(now)
        shimmerOsc.frequency.setValueAtTime(440, now)
        shimmerOsc.frequency.exponentialRampToValueAtTime(1760, now + accelSec)
        currentMotorPitch = 220
      },

      setMotorPitch,

      stopMotor() {
        const now = context.currentTime
        motorGain.gain.cancelScheduledValues(now)
        motorGain.gain.setValueAtTime(motorGain.gain.value, now)
        motorGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35)
      },

      // ── Tick: ratchet clicker ─────────────────────────────────────────────
      // Fast = sharp metallic snap (pin hitting divider at speed)
      // Slow = deep wooden thud (pin dragging through segment)
      playTick(isSlow: boolean) {
        resume()
        const now = context.currentTime
        if (isSlow) {
          // Deep wooden knock — low thud + body resonance
          makeTone(context, master, 180, now, 0.14, 0.28, 'triangle', 80)
          makeTone(context, master, 95, now, 0.10, 0.18, 'sine')
          makeNoise(context, master, now, 0.10, 0.16, 320, 'lowpass', 1.5)
        } else {
          // Sharp metallic snap — high attack, fast decay
          makeTone(context, master, 2200, now, 0.022, 0.20, 'square', 600)
          makeTone(context, master, 800, now, 0.018, 0.12, 'sawtooth', 300)
          makeNoise(context, master, now, 0.018, 0.14, 3500, 'highpass', 0.8)
        }
      },

      // ── Celebration: snap stop + triumphant burst ─────────────────────────
      playCelebration() {
        resume()
        const now = context.currentTime
        // Hard stop thud
        makeNoise(context, master, now, 0.22, 0.30, 700, 'bandpass', 1.2)
        makeTone(context, master, 160, now, 0.18, 0.25, 'triangle', 80)
        // Power chord
        ;[261.63, 329.63, 392.0, 523.25].forEach((freq, i) => {
          makeTone(context, master, freq, now + i * 0.025, 1.1, 0.10, i < 2 ? 'sawtooth' : 'triangle')
        })
        // Triumphant arpeggio
        ;[523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
          makeTone(context, master, freq, now + 0.15 + i * 0.13, 0.5, 0.08, 'triangle')
        })
      },

      dispose() {
        try {
          if (motorStarted) {
            motorOsc.stop(); subOsc.stop(); rattleOsc.stop(); shimmerOsc.stop()
          }
          void context.close().catch(() => {})
        } catch { /* already stopped */ }
      },
    }
  } catch {
    return null
  }
}
