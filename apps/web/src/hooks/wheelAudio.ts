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

    const resume = () => {
      if (context.state === 'suspended') void context.resume().catch(() => {})
    }

    return {
      // Motor methods are no-ops — motor sound removed
      startMotor() {},
      setMotorPitch() {},
      stopMotor() {},

      playTick(isSlow: boolean) {
        resume()
        const now = context.currentTime
        if (isSlow) {
          makeTone(context, master, 180, now, 0.14, 0.28, 'triangle', 80)
          makeTone(context, master, 95, now, 0.10, 0.18, 'sine')
          makeNoise(context, master, now, 0.10, 0.16, 320, 'lowpass', 1.5)
        } else {
          makeTone(context, master, 2200, now, 0.022, 0.20, 'square', 600)
          makeTone(context, master, 800, now, 0.018, 0.12, 'sawtooth', 300)
          makeNoise(context, master, now, 0.018, 0.14, 3500, 'highpass', 0.8)
        }
      },

      playCelebration() {
        resume()
        const now = context.currentTime
        makeNoise(context, master, now, 0.22, 0.30, 700, 'bandpass', 1.2)
        makeTone(context, master, 160, now, 0.18, 0.25, 'triangle', 80)
        ;[261.63, 329.63, 392.0, 523.25].forEach((freq, i) => {
          makeTone(context, master, freq, now + i * 0.025, 1.1, 0.10, i < 2 ? 'sawtooth' : 'triangle')
        })
        ;[523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
          makeTone(context, master, freq, now + 0.15 + i * 0.13, 0.5, 0.08, 'triangle')
        })
      },

      dispose() {
        try { void context.close().catch(() => {}) } catch { /* already closed */ }
      },
    }
  } catch {
    return null
  }
}
