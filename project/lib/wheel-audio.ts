export type WheelAudio = {
  startMotor: (accelerationMs: number) => void
  setMotorPitch: (frequency: number, durationMs: number) => void
  stopMotor: () => void
  playTick: () => void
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
  gain.gain.exponentialRampToValueAtTime(volume, startAt + Math.min(0.035, duration / 4))
  gain.gain.setValueAtTime(volume, Math.max(startAt + 0.04, endAt - 0.08))
  gain.gain.exponentialRampToValueAtTime(0.0001, endAt)
  oscillator.connect(gain)
  gain.connect(output)
  oscillator.start(startAt)
  oscillator.stop(endAt + 0.02)
}

function makeBurst(context: AudioContext, output: AudioNode) {
  const duration = 0.32
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate)
  const samples = buffer.getChannelData(0)

  for (let index = 0; index < samples.length; index += 1) {
    samples[index] = (Math.random() * 2 - 1) * (1 - index / samples.length)
  }

  const source = context.createBufferSource()
  const filter = context.createBiquadFilter()
  const gain = context.createGain()
  const now = context.currentTime

  source.buffer = buffer
  filter.type = 'highpass'
  filter.frequency.value = 700
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.16, now + 0.025)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
  source.connect(filter)
  filter.connect(gain)
  gain.connect(output)
  source.start(now)
  source.stop(now + duration)
}

export function createWheelAudio(): WheelAudio | null {
  if (typeof window === 'undefined') return null

  const AudioContextConstructor = window.AudioContext
  if (!AudioContextConstructor) return null

  try {
    const context = new AudioContextConstructor()
    const master = context.createGain()
    const motorFilter = context.createBiquadFilter()
    const motorGain = context.createGain()
    const motor = context.createOscillator()
    let currentMotorPitch = 85

    master.gain.value = 0.42
    master.connect(context.destination)
    motorFilter.type = 'lowpass'
    motorFilter.frequency.value = 1200
    motorGain.gain.value = 0.0001
    motor.type = 'sawtooth'
    motor.frequency.value = 85
    motor.connect(motorFilter)
    motorFilter.connect(motorGain)
    motorGain.connect(master)
    motor.start()

    const resume = () => {
      if (context.state === 'suspended') void context.resume().catch(() => {})
    }

    const setMotorPitch = (frequency: number, durationMs: number) => {
      const now = context.currentTime
      motor.frequency.cancelScheduledValues(now)
      motor.frequency.setValueAtTime(currentMotorPitch, now)
      motor.frequency.linearRampToValueAtTime(frequency, now + Math.max(0.06, durationMs / 1000))
      currentMotorPitch = frequency
    }

    return {
      startMotor(accelerationMs) {
        resume()
        const now = context.currentTime
        motorGain.gain.cancelScheduledValues(now)
        motorGain.gain.setValueAtTime(0.0001, now)
        motorGain.gain.exponentialRampToValueAtTime(0.055, now + 0.12)
        setMotorPitch(255, accelerationMs)
      },
      setMotorPitch,
      stopMotor() {
        const now = context.currentTime
        motorGain.gain.cancelScheduledValues(now)
        motorGain.gain.setTargetAtTime(0.0001, now, 0.08)
      },
      playTick() {
        resume()
        const now = context.currentTime
        makeTone(context, master, 1120, now, 0.045, 0.16, 'square', 420)
      },
      playSuspense() {
        resume()
        const now = context.currentTime
        makeTone(context, master, 220, now, 0.9, 0.13, 'triangle', 110)
        makeTone(context, master, 196, now + 0.22, 0.62, 0.1, 'sine', 146.83)
        makeTone(context, master, 174.61, now + 0.45, 0.54, 0.1, 'triangle', 130.81)
      },
      playCelebration() {
        resume()
        makeBurst(context, master)
        const now = context.currentTime + 0.05
        ;[523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((frequency, index) => {
          makeTone(context, master, frequency, now + index * 0.16, 0.7, 0.085, 'triangle')
        })
      },
      dispose() {
        motor.stop()
        void context.close().catch(() => {})
      },
    }
  } catch {
    return null
  }
}
