export type Stream = 'dice' | 'shop' | 'boss' | 'events';
export function seeded(seed: string, stream: Stream) {
  let state = 2166136261;
  for (const ch of JSON.stringify([seed, stream])) state = Math.imul(state ^ ch.codePointAt(0)!, 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let z = Math.imul(state ^ state >>> 15, 1 | state);
    z ^= z + Math.imul(z ^ z >>> 7, 61 | z);
    return ((z ^ z >>> 14) >>> 0) / 4294967296;
  };
}
