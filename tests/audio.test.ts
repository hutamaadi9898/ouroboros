import { afterEach, expect, it, vi } from 'vitest'

function parameter() {
  return {
    value: 0,
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
    setTargetAtTime: vi.fn()
  }
}

function oscillator() {
  return {
    frequency: parameter(),
    connect: vi.fn(),
    disconnect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    onended: null as (() => void) | null
  }
}

async function setup() {
  const voices: ReturnType<typeof oscillator>[] = []
  class FakeAudioContext {
    currentTime = 1
    destination = {}
    state = 'running'
    createGain() {
      return { gain: parameter(), connect: vi.fn(), disconnect: vi.fn() }
    }
    createOscillator() {
      const node = oscillator()
      voices.push(node)
      return node
    }
  }
  vi.stubGlobal('AudioContext', FakeAudioContext)
  const { synth } = await import('../src/audio/sfxSynth')
  return { synth, voices }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

it('suppresses sound before user activation and while muted', async () => {
  const { synth, voices } = await setup()
  synth.play('roll')
  synth.unlock()
  synth.setMuted(true)
  synth.play('clear')
  expect(voices).toHaveLength(0)
  synth.setMuted(false)
  synth.play('roll')
  expect(voices).toHaveLength(1)
  expect(voices[0].start).toHaveBeenCalledOnce()
})

it('uses a pentatonic pitch sequence and resumes one octave higher at link six', async () => {
  const { synth, voices } = await setup()
  synth.unlock()
  for (let step = 0; step < 6; step++) synth.play('ladder', step)
  const pitches = voices.map(voice => voice.frequency.setValueAtTime.mock.calls[0][0])
  for (const [step, semitone] of [0, 2, 4, 7, 9, 12].entries()) {
    expect(pitches[step] / pitches[0]).toBeCloseTo(2 ** (semitone / 12))
  }
})

it('drops low-priority steps at 12 voices and retires the oldest voice for a bank', async () => {
  const { synth, voices } = await setup()
  synth.unlock()
  for (let i = 0; i < 12; i++) synth.play('snake', i)
  synth.play('walk')
  expect(voices).toHaveLength(12)
  synth.play('bank')
  expect(voices[0].stop).toHaveBeenCalledTimes(2)
  expect(voices).toHaveLength(13)
  voices[1].onended?.()
  expect(voices[1].disconnect).toHaveBeenCalledOnce()
  synth.play('walk')
  expect(voices).toHaveLength(14)
})
