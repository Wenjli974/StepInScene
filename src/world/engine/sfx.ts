/** 用振荡器现做的几个小音效，不需要音频文件 */

let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (!context && 'AudioContext' in window) context = new AudioContext();
  if (context?.state === 'suspended') void context.resume();
  return context;
}

interface Note {
  from: number;
  /** 滑到这个频率；不写就保持不变 */
  to?: number;
  seconds: number;
  delay?: number;
  type?: OscillatorType;
  volume?: number;
}

function play(...notes: Note[]): void {
  const ctx = audio();
  if (!ctx) return;
  for (const note of notes) {
    const start = ctx.currentTime + (note.delay ?? 0);
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = note.type ?? 'sine';
    oscillator.frequency.setValueAtTime(note.from, start);
    if (note.to) oscillator.frequency.exponentialRampToValueAtTime(note.to, start + note.seconds);
    gain.gain.setValueAtTime(note.volume ?? 0.16, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + note.seconds);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + note.seconds);
  }
}

export const sfx = {
  /** 拿起、点到一样东西 */
  pop: () => play({ from: 520, to: 880, seconds: 0.12 }),
  /** 答对了 */
  ding: () =>
    play({ from: 784, seconds: 0.16 }, { from: 1047, seconds: 0.3, delay: 0.1 }),
  /** 不对，再试试 */
  buzz: () => play({ from: 220, to: 160, seconds: 0.22, type: 'triangle', volume: 0.2 }),
  /** 东西飞起来 */
  whoosh: () => play({ from: 300, to: 900, seconds: 0.28, type: 'triangle', volume: 0.08 }),
  /** 东西落进篮子、落到桌上 */
  land: () => play({ from: 420, to: 260, seconds: 0.1, type: 'triangle', volume: 0.14 }),
  jump: () => play({ from: 380, to: 620, seconds: 0.14, volume: 0.08 }),
  /** 全部完成 */
  fanfare: () =>
    play(
      { from: 523, seconds: 0.18 },
      { from: 659, seconds: 0.18, delay: 0.16 },
      { from: 784, seconds: 0.18, delay: 0.32 },
      { from: 1047, seconds: 0.6, delay: 0.48 },
    ),
};
