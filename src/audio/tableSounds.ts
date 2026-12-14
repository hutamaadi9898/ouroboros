type Impact = [delay: number, hz: number, seconds: number, level: number]
const knocks = {
  roll: [[0, 372, .084, .095], [.049, 521, .058, .068], [.104, 291, .092, .11], [.181, 415, .064, .065], [.222, 243, .097, .052]],
  walk: [[0, 218, .071, .062], [.008, 603, .025, .023]],
  select: [[0, 591, .048, .067], [.018, 784, .062, .042]],
  back: [[0, 523, .048, .059], [.046, 392, .083, .054]],
  purchase: [[0, 880, .126, .081], [.043, 659.25, .164, .078], [.115, 196, .092, .071]],
  bank: [[0, 784, .138, .089], [.071, 1046.5, .39, .114]]
} satisfies Record<string, Impact[]>

export type Foley = keyof typeof knocks

export function isFoley(cue: string): cue is Foley {
  return Object.hasOwn(knocks, cue)
}

export function foley(context: AudioContext, cue: Foley) {
  const rate = 24000
  const impacts = knocks[cue]
  const length = Math.ceil(rate * Math.max(...impacts.map(([delay, , seconds]) => delay + seconds)))
  const buffer = context.createBuffer(1, length, rate)
  const data = buffer.getChannelData(0)
  for (const [delay, hz, seconds, level] of impacts) {
    const brass = cue === 'bank' || (cue === 'purchase' && hz > 400)
    const start = Math.round(rate * delay)
    for (let i = 0; i < Math.floor(seconds * rate); i++) {
      const time = i / rate
      const phase = 2 * Math.PI * hz * time
      const ring = Math.sin(phase) + .34 * Math.sin(phase * (brass ? 2.012 : 1.47))
      const grain = Math.sin(phase * 3.71) + .57 * Math.sin(phase * 5.813)
      const envelope = Math.min(1, time / .0014) * Math.exp(-5.6 * time / seconds)
      data[start + i] += level * envelope * (.73 * ring + .31 * grain * Math.exp(-time * 175))
    }
  }
  return buffer
}

const phrase: [root: number, reply: number, ...melody: [eighth: number, semitone: number][]][] = [
  [-12, -5, [0, 0], [3, 4], [5, 9], [6, 7]],
  [-8, -3, [3, 2], [6, 4]],
  [-15, -8, [1, 7], [4, 4], [7, 0]],
  [-17, -10, [2, 2]],
  [-12, -5, [0, 0], [3, 4], [5, 7], [6, 9]],
  [-8, -3, [1, 12], [4, 7]],
  [-10, -3, [0, 9], [3, 7], [6, 2]],
  [-17, -5, [4, 0]],
  [-15, -8, [0, 4], [1, 7], [4, 9], [7, 12]],
  [-12, -5, [2, 14], [5, 12], [6, 9]],
  [-10, -3, [0, 7], [3, 4], [7, 2]],
  [-17, -10, [3, 7]],
  [-15, -8, [0, 9], [2, 7], [5, 4]],
  [-8, -3, [1, 2], [4, 0], [7, 4]],
  [-10, -3, [0, 7], [3, 2], [6, 0]],
  [-17, -10, [2, -3], [5, -5]]
]

export async function tableMusic(context: AudioContext) {
  const yieldFrame = () => new Promise<void>(resolve => setTimeout(resolve, 0))
  await yieldFrame()
  let deadline = performance.now() + 4
  const rate = 16000
  const eighth = rate * .375
  const buffer = context.createBuffer(1, phrase.length * eighth * 8, rate)
  const data = buffer.getChannelData(0)
  const tine = new Float32Array(rate * 2)
  for (let i = 0; i < tine.length; i++) {
    const time = i / rate
    const phase = 2 * Math.PI * 261.626 * time
    const body = .79 * Math.sin(phase) + .15 * Math.sin(phase * 2.003)
    const metal = .16 * Math.sin(phase * 3.985) * Math.exp(-time * 8)
    tine[i] = (body + metal) * Math.min(1, time * 82) * Math.exp(-time * 3.3)
    if (i % 4096 === 0 && performance.now() >= deadline) {
      await yieldFrame()
      deadline = performance.now() + 4
    }
  }
  const note = (start: number, semitone: number, level: number) => {
    const stride = 2 ** (semitone / 12)
    let target = Math.round(start * eighth) % data.length
    for (let index = 0; index < tine.length - 1; index += stride) {
      const i = Math.floor(index)
      data[target] += level * (tine[i] + (tine[i + 1] - tine[i]) * (index - i))
      if (++target === data.length) target = 0
    }
  }
  for (const [bar, [root, reply, ...melody]] of phrase.entries()) {
    const first = bar * 8
    note(first, root, .037)
    note(first + 4.05, reply, .021)
    for (const [time, pitch] of melody) {
      const beat = first + time + (time % 2 ? .12 : 0)
      note(beat, pitch, time % 2 ? .021 : .027)
      note(beat + .48, pitch, .004)
      if (performance.now() >= deadline) {
        await yieldFrame()
        deadline = performance.now() + 4
      }
    }
  }
  return buffer
}
