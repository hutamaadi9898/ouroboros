import { afterEach, expect, it, vi } from 'vitest'

function parameter() {
  return {
    value: 0,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
    setTargetAtTime: vi.fn()
  }
}

function source() {
  return {
    frequency: parameter(),
    setPeriodicWave: vi.fn(),
    loop: false,
    buffer: null as AudioBuffer | null,
    connect: vi.fn(),
    disconnect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    onended: null as (() => void) | null
  }
}

async function setup(initialState = 'running', legacy = false) {
  const voices: ReturnType<typeof source>[] = []
  const contexts: FakeAudioContext[] = []
  const page = {hidden: false, addEventListener: vi.fn()}
  class FakeAudioContext {
    currentTime = 1
    destination = {}
    state = initialState
    constructor() { contexts.push(this) }
    resume = vi.fn(async () => {
      if (this.state === 'blocked') throw new Error('Not allowed')
      await Promise.resolve()
      this.state = 'running'
    })
    createPeriodicWave = vi.fn(() => ({}))
    createGain() {
      return {gain: parameter(), connect: vi.fn(), disconnect: vi.fn()}
    }
    createBuffer(_channels: number, length: number, rate: number) {
      const data = new Float32Array(length)
      return {duration: length / rate, length, sampleRate: rate, getChannelData: () => data}
    }
    createOscillator() {
      const node = source()
      voices.push(node)
      return node
    }
    createBufferSource() { return this.createOscillator() }
  }
  vi.stubGlobal('document', page)
  vi.stubGlobal('AudioContext', legacy ? undefined : FakeAudioContext)
  if (legacy) vi.stubGlobal('webkitAudioContext', FakeAudioContext)
  const { synth } = await import('../src/audio/sfxSynth')
  const visibility = (hidden: boolean) => {
    page.hidden = hidden
    page.addEventListener.mock.calls[0][1]()
  }
  return {synth, voices, contexts, visibility}
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.resetModules()
})

it('never allocates an audio context before a gesture or while muted', async () => {
  const {synth, voices, contexts} = await setup()
  synth.play('roll')
  synth.setAmbience(true)
  synth.setMuted(true)
  synth.unlock()
  synth.play('clear')
  expect(contexts).toHaveLength(0)
  expect(voices).toHaveLength(0)
  synth.setAmbience(false)
  synth.setMuted(false)
  expect(contexts).toHaveLength(0)
  synth.unlock()
  synth.play('roll')
  expect(voices).toHaveLength(1)
  expect(voices[0].start).toHaveBeenCalledOnce()
})

it('plays the first gesture after a suspended prefixed context resumes', async () => {
  const {synth, voices, contexts} = await setup('suspended', true)
  synth.unlock()
  synth.unlock()
  synth.play('title')
  expect(voices).toHaveLength(0)
  await contexts[0].resume.mock.results[0].value
  expect(contexts[0].resume).toHaveBeenCalledOnce()
  expect(voices).toHaveLength(4)
})

it('does not resurrect an earlier cue when a blocked gesture is retried', async () => {
  const {synth, voices, contexts} = await setup('blocked')
  synth.unlock()
  synth.play('bank')
  await contexts[0].resume.mock.results[0].value.catch(() => {})
  contexts[0].state = 'suspended'
  synth.unlock()
  await contexts[0].resume.mock.results[1].value
  expect(voices).toHaveLength(0)
})

it('keeps gameplay available when Web Audio is absent or the constructor fails', async () => {
  const {synth, voices} = await setup()
  vi.stubGlobal('AudioContext', undefined)
  synth.unlock()
  synth.play('roll')
  vi.stubGlobal('AudioContext', class {constructor() { throw new Error('No audio device') }})
  synth.unlock()
  synth.play('transition')
  expect(voices).toHaveLength(0)
})

it('uses a rising pentatonic sequence and distinct climb and slide bends', async () => {
  const {synth, voices} = await setup()
  synth.unlock()
  for (let step = 0; step < 6; step++) synth.play('ladder', step)
  synth.play('snake', 5)
  const pitches = voices.map(voice => voice.frequency.setValueAtTime.mock.calls[0][0])
  for (const [step, semitone] of [0, 2, 4, 7, 9, 12].entries()) {
    expect(pitches[step] / pitches[0]).toBeCloseTo(2 ** (semitone / 12))
  }
  expect(pitches[6]).toEqual(pitches[5])
  expect(voices[5].frequency.exponentialRampToValueAtTime.mock.calls[0][0]).toBeGreaterThan(pitches[5])
  expect(voices[6].frequency.exponentialRampToValueAtTime.mock.calls[0][0]).toBeLessThan(pitches[6])
})

it('voices the title and its cadence, with a low-to-high transition and falling loss', async () => {
  const {synth, voices} = await setup()
  synth.unlock()
  for (const cue of ['title', 'transition', 'clear', 'loss'] as const) {
    const index = voices.length
    synth.play(cue)
    const phrase = voices.slice(index)
    const keys = phrase.map(v => Math.round(12 * Math.log2(v.frequency.setValueAtTime.mock.calls[0][0] / 261.626)))
    expect(keys).toEqual({
      title: [0, 4, 9, 7], transition: [-12, -5, 2, 7], clear: [0, 4, 9, 7, 12], loss: [7, 4, 0, -12]
    }[cue])
    for (const voice of phrase) voice.onended?.()
  }
})

it('layers a 49 Hz bass drop under a staggered shimmer chord', async () => {
  const {synth, voices} = await setup()
  synth.unlock()
  synth.play('overdrive')
  expect(voices[0].frequency.exponentialRampToValueAtTime.mock.calls[0][0]).toBe(49)
  const shimmer = voices.slice(1)
  expect(shimmer.map(v => Math.round(v.frequency.setValueAtTime.mock.calls[0][0]))).toEqual([523, 659, 784, 1047])
  const starts = voices.map(v => v.start.mock.calls[0][0])
  expect(starts).toEqual([...new Set(starts)].sort((a, b) => a - b))
})

it('renders six different, cached tactile samples with soft tails and headroom', async () => {
  const {synth, voices} = await setup()
  synth.unlock()
  for (const cue of ['roll', 'walk', 'select', 'back', 'bank', 'purchase'] as const) {
    synth.play(cue)
    synth.play(cue)
    const buffer = voices.at(-1)!.buffer!
    expect(voices.at(-2)!.buffer).toBe(buffer)
    const samples = buffer.getChannelData(0)
    const peak = samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0)
    expect(peak).toBeGreaterThan(.02)
    expect(peak * 12 * .56).toBeLessThan(1)
    expect(Math.abs(samples.at(-1)!)).toBeLessThan(.001)
  }
  expect(new Set(voices.map(v => v.buffer!.duration)).size).toBe(6)
})

it('drops low-priority steps at 12 voices and releases the oldest before a bank', async () => {
  const {synth, voices} = await setup()
  synth.unlock()
  for (let i = 0; i < 12; i++) synth.play('snake', i)
  synth.play('walk')
  synth.play('select')
  expect(voices).toHaveLength(12)
  synth.play('bank')
  expect(voices[0].stop).toHaveBeenCalledTimes(2)
  expect(voices).toHaveLength(13)
  expect(voices[0].stop.mock.calls[1][0]).toBeLessThanOrEqual(voices[12].start.mock.calls[0][0])
  voices[1].onended?.()
  expect(voices[1].disconnect).toHaveBeenCalledOnce()
  synth.play('walk')
  expect(voices).toHaveLength(14)
})

it('requires a separate opt-in for the seamless loop and shares its single voice with the effects cap', async () => {
  const {synth, voices} = await setup()
  synth.unlock()
  expect(voices).toHaveLength(0)
  synth.setAmbience(true)
  synth.setAmbience(true)
  synth.unlock()
  await vi.waitFor(() => expect(voices).toHaveLength(1))
  const music = voices[0]
  expect(music.loop).toBe(true)
  const data = music.buffer!.getChannelData(0)
  expect(music.buffer!.duration).toBe(48)
  expect(Math.abs(data.at(-1)! - data[0])).toBeLessThan(.001)
  const rms = Math.sqrt(data.reduce((total, v) => total + v * v, 0) / data.length)
  expect(rms).toBeGreaterThan(.003)
  expect(rms).toBeLessThan(.023)
  for (let i = 0; i < 11; i++) synth.play('ladder', i)
  synth.play('walk')
  expect(voices).toHaveLength(12)
  synth.play('bank')
  expect(music.stop).not.toHaveBeenCalled()
  expect(voices[1].stop).toHaveBeenCalledTimes(2)
  synth.setAmbience(false)
  expect(music.stop).toHaveBeenCalledOnce()
})

it('releases on hide and mute, resumes only opted-in music at its previous bar, and discards stale feedback', async () => {
  const {synth, voices, visibility, contexts} = await setup()
  synth.setAmbience(true)
  synth.unlock()
  await vi.waitFor(() => expect(voices).toHaveLength(1))
  synth.play('roll')
  contexts[0].currentTime += 55
  visibility(true)
  expect(voices[0].stop).toHaveBeenCalledOnce()
  expect(voices[1].stop).toHaveBeenCalledTimes(2)
  synth.play('title')
  expect(voices).toHaveLength(2)
  contexts[0].currentTime += 3
  visibility(false)
  expect(voices[2].start).toHaveBeenCalledWith(59, 7)
  synth.setMuted(true)
  synth.play('clear')
  expect(voices[2].stop).toHaveBeenCalledOnce()
  expect(voices).toHaveLength(3)
  synth.setMuted(false)
  expect(voices.at(-1)!.loop).toBe(true)
  synth.setAmbience(false)
  visibility(true)
  visibility(false)
  expect(voices).toHaveLength(4)
})

it('checks the current preference again after background composition finishes', async () => {
  const {synth, voices} = await setup()
  vi.useFakeTimers({toFake: ['setTimeout']})
  synth.unlock()
  synth.setAmbience(true)
  synth.setAmbience(false)
  await vi.runAllTimersAsync()
  expect(voices).toHaveLength(0)
  synth.setAmbience(true)
  expect(voices).toHaveLength(1)
  expect(voices[0].loop).toBe(true)
  synth.setMuted(true)
  synth.setMuted(false)
  expect(voices[0].stop.mock.calls[0][0]).toBeLessThanOrEqual(voices[1].start.mock.calls[0][0])
})

it('holds even a burst of motif, chain and mute inputs to twelve simultaneous sounding sources', async () => {
  const {synth, voices, contexts} = await setup()
  synth.unlock()
  const order = ['ladder', 'snake', 'overdrive', 'clear', 'walk', 'back', 'roll'] as const
  for (let i = 0; i < 64; i++) {
    contexts[0].currentTime += .002
    synth.play(order[i % order.length], i % 20)
    if (i === 35) {
      synth.setMuted(true)
      synth.setMuted(false)
    }
  }
  const events = voices.flatMap(voice => {
    const start = voice.start.mock.calls[0][0]
    const end = voice.stop.mock.calls.at(-1)![0]
    return start < end ? [[start, 1], [end, -1]] : []
  })
  let sounding = 0
  let peak = 0
  for (const [, delta] of events.sort(([a, da], [b, db]) => (a - b) || (da - db))) {
    sounding += delta
    peak = Math.max(peak, sounding)
  }
  expect(peak).toBeLessThanOrEqual(12)
  expect(sounding).toBe(0)
  expect(contexts[0].createPeriodicWave).toHaveBeenCalledTimes(2)
})
