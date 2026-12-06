export type WheelAudio = {
  startMotor: (accelerationMs: number) => void
  setMotorPitch: (frequency: number, durationMs: number) => void
  stopMotor: () => void
  playTick: (isSlow: boolean) => void
  playCelebration: () => void
  dispose: () => void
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

    const resume = () => {
      if (context.state === 'suspended') void context.resume().catch(() => {})
    }

    // ── Soft tick: a gentle wooden "click" — low-pitched, short, non-harsh ──
    function playTick(isSlow: boolean) {
      resume()
      const now = context.currentTime

      if (isSlow) {
        // Slow tick: soft deep wooden knock — like a roulette ball settling
        const buf = context.createBuffer(1, Math.ceil(context.sampleRate * 0.12), context.sampleRate)
        const data = buf.getChannelData(0)
        for (let i = 0; i < data.length; i++) {
          const t = i / context.sampleRate
          // Exponential decay envelope × low-freq noise
          data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 55) * 0.9
        }
        const src = context.createBufferSource()
        const lpf = context.createBiquadFilter()
        const g = context.createGain()
        src.buffer = buf
        lpf.type = 'lowpass'
        lpf.frequency.value = 420
        lpf.Q.value = 0.8
        g.gain.value = 0.38
        src.connect(lpf)
        lpf.connect(g)
        g.connect(master)
        src.start(now)
      } else {
        // Fast tick: crisp soft click — like a card flicking a spoke
        const buf = context.createBuffer(1, Math.ceil(context.sampleRate * 0.04), context.sampleRate)
        const data = buf.getChannelData(0)
        for (let i = 0; i < data.length; i++) {
          const t = i / context.sampleRate
          data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 280) * 0.7
        }
        const src = context.createBufferSource()
        const bpf = context.createBiquadFilter()
        const g = context.createGain()
        src.buffer = buf
        bpf.type = 'bandpass'
        bpf.frequency.value = 1100
        bpf.Q.value = 1.2
        g.gain.value = 0.28
        src.connect(bpf)
        bpf.connect(g)
        g.connect(master)
        src.start(now)
      }
    }

    // ── Celebration: warm gentle chime burst ─────────────────────────────────
    function playCelebration() {
      resume()
      const now = context.currentTime
      // Soft stop thud
      const thudBuf = context.createBuffer(1, Math.ceil(context.sampleRate * 0.18), context.sampleRate)
      const thudData = thudBuf.getChannelData(0)
      for (let i = 0; i < thudData.length; i++) {
        const t = i / context.sampleRate
        thudData[i] = (Math.random() * 2 - 1) * Math.exp(-t * 30) * 0.6
      }
      const thudSrc = context.createBufferSource()
      const thudLpf = context.createBiquadFilter()
      const thudG = context.createGain()
      thudSrc.buffer = thudBuf
      thudLpf.type = 'lowpass'
      thudLpf.frequency.value = 300
      thudG.gain.value = 0.35
      thudSrc.connect(thudLpf)
      thudLpf.connect(thudG)
      thudG.connect(master)
      thudSrc.start(now)

      // Warm chime notes — pentatonic, gentle
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]
      notes.forEach((freq, i) => {
        const osc = context.createOscillator()
        const env = context.createGain()
        osc.type = 'sine'
        osc.frequency.value = freq
        const t = now + 0.08 + i * 0.11
        env.gain.setValueAtTime(0.0001, t)
        env.gain.exponentialRampToValueAtTime(0.10, t + 0.015)
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.55)
        osc.connect(env)
        env.connect(master)
        osc.start(t)
        osc.stop(t + 0.6)
      })
    }

    return {
      startMotor() {},
      setMotorPitch() {},
      stopMotor() {},
      playTick,
      playCelebration,
      dispose() {
        try { void context.close().catch(() => {}) } catch { /* already closed */ }
      },
    }
  } catch {
    return null
  }
}
