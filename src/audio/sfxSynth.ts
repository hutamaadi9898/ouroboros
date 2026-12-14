import { foley, isFoley, tableMusic, type Foley } from './tableSounds'

type Cue = Foley | 'ladder' | 'snake' | keyof typeof motifs
type Voice = {source: AudioScheduledSourceNode; gain: GainNode}
type Note = [delay: number, semitone: number, duration: number, level: number]
const motifs = {
  title: [[0, 0, .42, .087], [.09, 4, .34, .067], [.23, 9, .27, .071], [.32, 7, .51, .072]],
  transition: [[0, -12, .47, .085], [.041, -5, .28, .067], [.094, 2, .26, .064], [.176, 7, .4, .079]],
  clear: [[0, 0, .54, .095], [.073, 4, .32, .083], [.15, 9, .21, .078], [.23, 7, .34, .084], [.36, 12, .72, .11]],
  loss: [[0, 7, .28, .068], [.127, 4, .29, .075], [.26, 0, .46, .082], [.33, -12, .69, .091]],
  overdrive: [[.065, 12, .49, .066], [.111, 16, .51, .058], [.159, 19, .55, .058], [.206, 24, .53, .041]]
} satisfies Record<string, Note[]>
const scale = [0, 2, 4, 7, 9]
const pitch = (semitone: number) => 261.626 * 2 ** (semitone / 12)
const degree = (index: number) => pitch(scale[(index + 5) % 5] + Math.floor(index / 5) * 12)
const colors = {
  tine: new Float32Array([0, 1, .17, .08, .13, 0, .02, .018]),
  brass: new Float32Array([0, 1, .14, .28, .12, .035, 0, .061])
}
type Timbre = 'sine' | 'triangle' | keyof typeof colors
const polyphony = 12
const release = .008
const hidden = () => typeof document !== 'undefined' && document.hidden

class Synth {
  private context?: AudioContext
  private master?: GainNode
  private muted = false
  private ambience = false
  private music?: Voice
  private loop?: AudioBuffer
  private preparing = false
  private releasedAt = 0
  private readonly waves = new Map<keyof typeof colors, PeriodicWave>()
  private loopOffset = 0
  private musicStart = 0
  private waking?: AudioContext
  private pending?: [Cue, number]
  private readonly samples = new Map<Foley, AudioBuffer>()
  private readonly active = new Set<Voice>()

  unlock() {
    if (this.muted || hidden()) return
    if (!this.context || this.context.state === 'closed') {
      const Context = globalThis.AudioContext ?? (globalThis as typeof globalThis & {webkitAudioContext?: typeof AudioContext}).webkitAudioContext
      if (!Context) return
      try {
        const context = new Context()
        const master = context.createGain()
        master.gain.value = .56
        master.connect(context.destination)
        this.context = context
        this.master = master
        this.active.clear()
        this.waves.clear()
        this.releasedAt = 0
        this.music = undefined
        context.onstatechange = this.sync
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.sync)
      } catch { return }
    }
    const context = this.context
    if (context.state === 'running') {
      this.sync()
    } else if (this.waking !== context) {
      this.waking = context
      void context.resume().then(() => {
        if (this.waking !== context) return
        this.waking = undefined
        const first = this.pending
        this.pending = undefined
        this.sync()
        if (first) this.play(...first)
      }).catch(() => {
        if (this.waking === context) {
          this.waking = undefined
          this.pending = undefined
        }
      })
    }
  }

  setMuted(muted: boolean) {
    if (this.muted === muted) return
    this.muted = muted
    this.sync()
  }

  setAmbience(enabled: boolean) {
    if (this.ambience === enabled) return
    this.ambience = enabled
    this.sync()
  }

  private readonly sync = () => {
    const context = this.context
    if (!context || !this.master) return
    const now = context.currentTime
    const silent = this.muted || hidden() || context.state !== 'running'
    if (silent) {
      if (this.muted || hidden()) this.pending = undefined
      for (const voice of this.active) this.retire(voice, now)
    } else if (!this.ambience && this.music) {
      this.retire(this.music, now)
    } else if (this.ambience && !this.music) {
      if (!this.loop) {
        if (this.preparing) return
        this.preparing = true
        void tableMusic(context).then(loop => {
          this.preparing = false
          this.loop = loop
          this.sync()
        }).catch(() => {this.preparing = false})
        return
      }
      const source = context.createBufferSource()
      source.buffer = this.loop
      source.loop = true
      const start = this.reserve(context.currentTime)
      this.music = this.connect(source)
      this.music.gain.gain.value = 0
      this.music.gain.gain.setValueAtTime(0, start)
      this.music.gain.gain.linearRampToValueAtTime(1, start + .08)
      this.musicStart = start
      source.start(start, this.loopOffset)
    }
  }

  play(cue: Cue, chainIndex = 0) {
    const context = this.context
    if (this.muted || hidden() || !context || !this.master) return
    if (context.state !== 'running') {
      if (this.waking === context) this.pending = [cue, chainIndex]
      return
    }
    if ((cue === 'walk' || cue === 'select') && this.active.size >= polyphony) return
    const now = context.currentTime
    if (cue === 'ladder' || cue === 'snake') {
      const index = Number.isFinite(chainIndex) ? Math.max(0, Math.min(19, Math.floor(chainIndex))) : 0
      const octave = Math.floor(index / 5)
      const up = cue === 'ladder'
      this.tone(context, now, degree(index), degree(index + (up ? 1 : -3)), up ? .22 : .265, .119 / 1.31 ** octave, up && octave < 2 ? 'brass' : 'sine')
    } else if (isFoley(cue)) {
      const sample = this.samples.get(cue) ?? foley(context, cue)
      this.samples.set(cue, sample)
      const source = context.createBufferSource()
      source.buffer = sample
      const start = this.reserve(context.currentTime)
      this.connect(source)
      source.start(start)
      source.stop(start + sample.duration)
    } else {
      if (cue === 'overdrive') this.tone(context, now, 166, 49, .57, .135, 'triangle')
      for (const [delay, key, duration, level] of motifs[cue]) {
        const hz = pitch(key)
        this.tone(context, now + delay, hz, hz * (cue === 'overdrive' ? 1.018 : 1), duration, level, cue === 'overdrive' ? 'brass' : 'tine')
      }
    }
  }

  private reserve(when: number) {
    if (this.active.size >= polyphony) {
      for (const voice of this.active) {
        if (voice === this.music) continue
        this.retire(voice, this.context!.currentTime)
        break
      }
    }
    return Math.max(when, this.releasedAt)
  }

  private retire(voice: Voice, now: number) {
    if (this.music === voice) {
      this.loopOffset = (this.loopOffset + Math.max(0, now - this.musicStart)) % this.loop!.duration
      this.music = undefined
    }
    const volume = voice.gain.gain
    if (volume.cancelAndHoldAtTime) volume.cancelAndHoldAtTime(now)
    else volume.cancelScheduledValues(now)
    volume.setTargetAtTime(0, now, .0013)
    this.releasedAt = now + release
    voice.source.stop(this.releasedAt)
    this.active.delete(voice)
  }

  private connect(source: AudioScheduledSourceNode) {
    const gain = this.context!.createGain()
    source.connect(gain)
    gain.connect(this.master!)
    const voice = {source, gain}
    this.active.add(voice)
    source.onended = () => {
      source.disconnect()
      gain.disconnect()
      this.active.delete(voice)
    }
    return voice
  }

  private tone(context: AudioContext, when: number, from: number, to: number, duration: number, level: number, type: Timbre) {
    const start = this.reserve(when)
    const source = context.createOscillator()
    if (type === 'tine' || type === 'brass') {
      const wave = this.waves.get(type) ?? context.createPeriodicWave(new Float32Array(colors[type].length), colors[type])
      this.waves.set(type, wave)
      source.setPeriodicWave(wave)
    } else source.type = type
    source.frequency.setValueAtTime(from, start)
    source.frequency.exponentialRampToValueAtTime(to, start + duration * .63)
    const volume = this.connect(source).gain.gain
    volume.value = 0
    volume.setValueAtTime(0, start)
    volume.linearRampToValueAtTime(level, start + .006)
    volume.exponentialRampToValueAtTime(.0001, start + duration)
    source.start(start)
    source.stop(start + duration + .003)
  }
}
export const synth = new Synth()
