export type WheelAudio = {
  startMotor: (accelerationMs: number) => void
  setMotorPitch: (frequency: number, durationMs: number) => void
  stopMotor: () => void
  playTick: (isSlow: boolean) => void
  playSuspense: () => void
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
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  const endAt = startAt + duration
  oscillator.type = waveform
  oscillator.frequency.setValueAtTime(frequency, startAt)
  if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, endAt)
  gain.gain.setValueAtTime(0.0001, startAt)
  gain.gain.exponentialRampToValueAtTime(volume, startAt + Math.min(0.025, duration / 4))
  gain.gain.setValueAtTime(volume, Math.max(startAt + 0.03, endAt - 0.06))
  gain.gain.exponentialRampToValueAtTime(0.0001, endAt)
  oscillator.connect(gain)
  gain.connect(output)
  oscillator.start(startAt)
  oscillator.stop(endAt + 0.02)
}

function makeNoise(
  context: AudioContext,
  output: AudioNode,
  startAt: number,
  duration: number,
  volume: number,
  filterFreq = 800,
  filterType: BiquadFilterType = 'bandpass',
) {
  const bufSize = Math.ceil(context.sampleRate * duration)
  const buf = context.createBuffer(1, bufSize, context.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize)
  const src = context.createBufferSource()
  const filter = context.createBiquadFilter()
  const gain = context.createGain()
  src.buffer = buf
  filter.type = filterType
  filter.frequency.value = filterFreq
  gain.gain.setValueAtTime(0.0001, startAt)
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.01)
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
    const master = context.createGain()
    master.gain.value = 0.55
    master.connect(context.destination)

    // ── Motor: layered hum (sawtooth fundamental + sine sub + noise rattle) ──
    const motorGain = context.createGain()
    motorGain.gain.value = 0.0001
    motorGain.connect(master)

    // Fundamental sawtooth — mechanical whir
    const motorOsc = context.createOscillator()
    const motorFilter = context.createBiquadFilter()
    motorOsc.type = 'sawtooth'
    motorOsc.frequency.value = 85
    motorFilter.type = 'lowpass'
    motorFilter.frequency.value = 1800
    motorFilter.Q.value = 1.2
    motorOsc.connect(motorFilter)
    motorFilter.connect(motorGain)
    motorOsc.start()

    // Sub harmonic — body rumble
    const subOsc = context.createOscillator()
    const subGain = context.createGain()
    subOsc.type = 'sine'
    subOsc.frequency.value = 42
    subGain.gain.value = 0.4
    subOsc.connect(subGain)
    subGain.connect(motorGain)
    subOsc.start()

    // Rattle layer — periodic noise bursts driven by motor freq
    const rattleGain = context.createGain()
    rattleGain.gain.value = 0.18
    rattleGain.connect(motorGain)
    const rattleOsc = context.createOscillator()
    const rattleFilter = context.createBiquadFilter()
    rattleOsc.type = 'square'
    rattleOsc.frequency.value = 170
    rattleFilter.type = 'highpass'
    rattleFilter.frequency.value = 600
    rattleOsc.connect(rattleFilter)
    rattleFilter.connect(rattleGain)
    rattleOsc.start()

    let currentMotorPitch = 85

    const resume = () => {
      if (context.state === 'suspended') void context.resume().catch(() => {})
    }

    const setMotorPitch = (frequency: number, durationMs: number) => {
      const now = context.currentTime
      const dur = Math.max(0.06, durationMs / 1000)
      motorOsc.frequency.cancelScheduledValues(now)
      motorOsc.frequency.setValueAtTime(currentMotorPitch, now)
      motorOsc.frequency.linearRampToValueAtTime(frequency, now + dur)
      subOsc.frequency.cancelScheduledValues(now)
      subOsc.frequency.setValueAtTime(currentMotorPitch * 0.5, now)
      subOsc.frequency.linearRampToValueAtTime(frequency * 0.5, now + dur)
      rattleOsc.frequency.cancelScheduledValues(now)
      rattleOsc.frequency.setValueAtTime(currentMotorPitch * 2, now)
      rattleOsc.frequency.linearRampToValueAtTime(frequency * 2, now + dur)
      currentMotorPitch = frequency
    }

    return {
      startMotor(accelerationMs) {
        resume()
        const now = context.currentTime
        motorGain.gain.cancelScheduledValues(now)
        motorGain.gain.setValueAtTime(0.0001, now)
        motorGain.gain.exponentialRampToValueAtTime(0.065, now + 0.18)
        setMotorPitch(260, accelerationMs)
      },

      setMotorPitch,

      stopMotor() {
        const now = context.currentTime
        motorGain.gain.cancelScheduledValues(now)
        motorGain.gain.setTargetAtTime(0.0001, now, 0.12)
      },

      // ── Tick: ratchet clicker — fast = sharp snap, slow = deep thud ──
      playTick(isSlow: boolean) {
        resume()
        const now = context.currentTime
        if (isSlow) {
          // Deep wooden thud
          makeTone(context, master, 280, now, 0.09, 0.22, 'triangle', 120)
          makeNoise(context, master, now, 0.07, 0.12, 400, 'lowpass')
        } else {
          // Sharp metallic snap
          makeTone(context, master, 1400, now, 0.032, 0.18, 'square', 500)
          makeNoise(context, master, now, 0.025, 0.09, 2200, 'highpass')
        }
      },

      // ── Suspense: descending tension chord ──
      playSuspense() {
        resume()
        const now = context.currentTime
        makeTone(context, master, 220, now, 0.9, 0.13, 'triangle', 110)
        makeTone(context, master, 196, now + 0.22, 0.62, 0.1, 'sine', 146.83)
        makeTone(context, master, 174.61, now + 0.45, 0.54, 0.1, 'triangle', 130.81)
      },

      // ── Celebration: impact burst + triumphant arpeggio ──
      playCelebration() {
        resume()
        const now = context.currentTime

        // Impact noise burst
        makeNoise(context, master, now, 0.28, 0.22, 900, 'bandpass')

        // Power chord hit
        ;[261.63, 329.63, 392.0, 523.25].forEach((freq, i) => {
          makeTone(context, master, freq, now + i * 0.02, 0.9, 0.09, i < 2 ? 'sawtooth' : 'triangle')
        })

        // Triumphant arpeggio
        ;[523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
          const t = now + 0.12 + i * 0.14
          makeTone(context, master, freq, t, 0.55, 0.075, 'triangle')
        })
      },

      dispose() {
        motorOsc.stop()
        subOsc.stop()
        rattleOsc.stop()
        void context.close().catch(() => {})
      },
    }
  } catch {
    return null
  }
}
