/** 几个用振荡器合成的小音效，不需要音频文件 */

let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (!context) {
    const Engine = window.AudioContext;
    if (!Engine) return null;
    context = new Engine();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

interface Note {
  /** 起止频率 (Hz) */
  from: number;
  to?: number;
  /** 相对于现在的开始时间和时长（秒） */
  at?: number;
  length: number;
  volume?: number;
  wave?: OscillatorType;
}

function play(notes: Note[]): void {
  const engine = audio();
  if (!engine) return;
  for (const note of notes) {
    const start = engine.currentTime + (note.at ?? 0);
    const oscillator = engine.createOscillator();
    const gain = engine.createGain();
    oscillator.type = note.wave ?? 'sine';
    oscillator.frequency.setValueAtTime(note.from, start);
    if (note.to) oscillator.frequency.exponentialRampToValueAtTime(note.to, start + note.length);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(note.volume ?? 0.16, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + note.length);
    oscillator.connect(gain).connect(engine.destination);
    oscillator.start(start);
    oscillator.stop(start + note.length + 0.02);
  }
}

export const sfx = {
  /** 浏览器要求先有一次点击才能出声；在"开始"按钮上调用一次 */
  unlock: () => void audio(),
  /** 点到东西 */
  pop: () => play([{ from: 520, to: 880, length: 0.09 }]),
  /** 水果落进篮子 */
  drop: () => play([{ from: 420, to: 210, length: 0.14, wave: 'triangle', volume: 0.2 }]),
  /** 做对了 */
  right: () =>
    play([
      { from: 660, length: 0.12 },
      { from: 990, at: 0.1, length: 0.2 },
    ]),
  /** 不对，再试一次 */
  wrong: () => play([{ from: 300, to: 190, length: 0.22, wave: 'triangle', volume: 0.14 }]),
  /** 买齐了、通关了 */
  cheer: () =>
    play(
      [523, 659, 784, 1047].map((from, index) => ({
        from,
        at: index * 0.11,
        length: index === 3 ? 0.5 : 0.16,
        volume: 0.15,
      })),
    ),
};
