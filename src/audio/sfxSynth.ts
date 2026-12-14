type Cue = 'roll' | 'walk' | 'ladder' | 'snake' | 'overdrive' | 'bank' | 'clear' | 'loss';
type Voice = {oscillator: OscillatorNode; gain: GainNode};
const scale = [0, 2, 4, 7, 9] as const;
const score: Record<Cue, {pitch: number; end: number; seconds: number; wave: OscillatorType; level: number}> = {
  roll: {pitch:130,end:195,seconds:.13,wave:'triangle',level:.10},
  walk: {pitch:180,end:140,seconds:.055,wave:'sine',level:.055},
  ladder: {pitch:300,end:390,seconds:.20,wave:'triangle',level:.12},
  snake: {pitch:480,end:145,seconds:.24,wave:'sine',level:.12},
  overdrive: {pitch:175,end:49,seconds:.52,wave:'triangle',level:.16},
  bank: {pitch:420,end:630,seconds:.19,wave:'sine',level:.12},
  clear: {pitch:380,end:760,seconds:.32,wave:'triangle',level:.12},
  loss: {pitch:205,end:68,seconds:.36,wave:'triangle',level:.12}
};
class Synth {
  private context?: AudioContext;
  private master?: GainNode;
  private muted = false;
  private readonly active = new Set<Voice>();

  unlock() {
    if (this.muted || typeof AudioContext === 'undefined') return;
    if (!this.context) {
      try {
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.gain.value = .6;
        this.master.connect(this.context.destination);
      } catch { return; }
    }
    if (this.context.state === 'suspended') void this.context.resume().catch(() => undefined);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.context && this.master) this.master.gain.setTargetAtTime(muted ? 0 : .6,this.context.currentTime,.018);
  }

  play(cue: Cue, chainIndex = 0) {
    if (this.muted || this.context?.state !== 'running' || !this.master ) return;
    const context = this.context;
    const now = context.currentTime;
    if (this.active.size >= 12) {
      if (cue === 'walk') return;
      const oldest = this.active.values().next().value;
      if (oldest) {
        oldest.gain.gain.cancelScheduledValues(now);
        oldest.gain.gain.setTargetAtTime(0,now,.006);
        oldest.oscillator.stop(now+.02);
        this.active.delete(oldest);
      }
    }
    const tone = score[cue];
    const index = Math.max(0,Math.min(11,Math.floor(chainIndex)));
    const base = 261.626;
    const ratio = cue === 'ladder' || cue === 'snake' ? 2 ** ((scale[index % 5] + Math.floor(index / 5) * 12) / 12) : 1;
    const start = ((cue === 'ladder' || cue === 'snake') ? base : tone.pitch) * ratio;
    const end = (cue === 'ladder' ? base * 1.25 : cue === 'snake' ? base * .58 : tone.end) * ratio;
    this.voice(context,this.master,start,end,now,tone.seconds,tone.wave,tone.level);
    if (cue === 'overdrive') for (const [i,hz] of [523.25,659.25,783.99].entries()) {
      if (this.active.size >= 12) break;
      this.voice(context,this.master,hz,hz*1.04,now+.065+i*.043,.37,'sine',.062);
    }
  }

  private voice(context: AudioContext, master: GainNode, start:number, end:number, now:number, seconds:number, wave:OscillatorType, level:number) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const voice = {oscillator,gain};
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(start,now);
    oscillator.frequency.exponentialRampToValueAtTime(end,now+seconds);
    gain.gain.setValueAtTime(.001,now);
    gain.gain.exponentialRampToValueAtTime(level,now+.015);
    gain.gain.exponentialRampToValueAtTime(.001,now+seconds);
    oscillator.connect(gain);
    gain.connect(master);
    this.active.add(voice);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
      this.active.delete(voice);
    };
    oscillator.start(now);
    oscillator.stop(now+seconds+.01);
  }
}
export const synth = new Synth();
