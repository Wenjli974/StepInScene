/**
 * 朗读。优先播放事先生成的自然语音（public/voice/，不联网）；
 * 没有那一句时，退回系统自带的声音。只读英文，画面上的中文不跟着念。
 */

export interface Utterance {
  text: string;
  /** 音调，1 为正常。用来选角色：越低越沉，越高越稚气 */
  pitch?: number;
  /** 画面上的中文。不朗读 */
  zh?: string;
}

type Role = 'dad' | 'mum' | 'jim' | 'jenny' | 'keeper' | 'guide' | 'coach';

/** 估计读完一段话要多久 */
const READ_BASE_MS = 700;
const READ_MS_PER_LETTER = 90;
/** 浏览器偶尔不通知"读完了"，超过估计时间这么多倍就不再等 */
const STALL_FACTOR = 2.5;
/** 读完以后麦克风还要静这么久，免得把扬声器的声音认成回答 */
const QUIET_AFTER_MS = 380;

const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
let latestCall = 0;
/** 在这个时间之前，麦克风听到的不算 */
let quietUntil = 0;

let audioCtx: AudioContext | null = null;
let source: AudioBufferSourceNode | null = null;
const buffers = new Map<string, Promise<AudioBuffer | null>>();
let manifestPromise: Promise<Record<string, string>> | null = null;

/** 现在是不是正在朗读，或者刚读完还没消音 */
export function speaking(): boolean {
  return performance.now() < quietUntil;
}

function context(): AudioContext {
  audioCtx ??= new AudioContext();
  return audioCtx;
}

// 第一次点屏幕之后才允许出声
window.addEventListener('pointerdown', () => void context().resume(), { capture: true });

function stopSource(): void {
  const node = source;
  source = null;
  if (!node) return;
  try {
    node.stop();
  } catch {
    // 已经停了
  }
}

function roleFor(pitch?: number): Role {
  if (pitch == null) return 'guide';
  if (pitch < 0.7) return 'keeper';
  if (pitch < 0.95) return 'dad';
  if (pitch < 1.3) return 'mum';
  if (pitch < 1.55) return 'jim';
  return 'jenny';
}

function normalize(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function clips(): Promise<Record<string, string>> {
  manifestPromise ??= fetch(new URL(`${import.meta.env.BASE_URL}voice/manifest.json`, document.baseURI).href)
    .then((response) => (response.ok ? (response.json() as Promise<Record<string, string>>) : {}))
    .catch(() => ({}));
  return manifestPromise;
}

function loadBuffer(file: string): Promise<AudioBuffer | null> {
  const cached = buffers.get(file);
  if (cached) return cached;
  const loading = fetch(new URL(`${import.meta.env.BASE_URL}voice/${file}`, document.baseURI).href)
    .then((response) => (response.ok ? response.arrayBuffer() : null))
    .then((data) => (data ? context().decodeAudioData(data.slice(0)) : null))
    .catch(() => null);
  buffers.set(file, loading);
  return loading;
}

function playBuffer(buffer: AudioBuffer, call: number): Promise<void> {
  if (call !== latestCall) return Promise.resolve();
  const node = context().createBufferSource();
  node.buffer = buffer;
  node.connect(context().destination);
  source = node;
  return new Promise((resolve) => {
    node.onended = () => {
      if (source === node) source = null;
      resolve();
    };
    node.start();
  });
}

interface LocalVoice {
  voice: SpeechSynthesisVoice | null;
  lang: string;
  pitch: number;
  rate: number;
}

function localVoice(role: Role): LocalVoice {
  const voices = synth?.getVoices() ?? [];
  const find = (...names: string[]) =>
    names.map((name) => voices.find((candidate) => candidate.name.includes(name))).find(Boolean) ?? null;
  if (role === 'coach') return { voice: find('Yaoyao', 'Huihui'), lang: 'zh-CN', pitch: 1.08, rate: 1.02 };
  if (role === 'jim') return { voice: find('David', 'Mark'), lang: 'en-US', pitch: 1.22, rate: 1.08 };
  if (role === 'keeper') return { voice: find('David', 'Mark'), lang: 'en-US', pitch: 1.06, rate: 1 };
  if (role === 'dad') return { voice: find('David', 'Mark'), lang: 'en-US', pitch: 1.1, rate: 1.02 };
  if (role === 'jenny') return { voice: find('Zira'), lang: 'en-US', pitch: 1.18, rate: 1.02 };
  return { voice: find('Zira'), lang: 'en-US', pitch: role === 'guide' ? 1.06 : 1.02, rate: 0.98 };
}

/** 没有录音的句子，用系统声音读。星号里的词放慢一点。 */
function speakLocal(text: string, role: Role, call: number): Promise<void> {
  const pieces = text.split(/\*([^*]+)\*/);
  if (!synth || !pieces.some((piece) => piece.trim())) {
    return new Promise((resolve) => window.setTimeout(resolve, 400 + text.length * 70));
  }
  const chosen = localVoice(role);
  return pieces.reduce((queue, piece, index) => {
    if (!piece.trim()) return queue;
    const emphasis = index % 2 === 1;
    return queue.then(
      () =>
        new Promise<void>((resolve) => {
          if (call !== latestCall) {
            resolve();
            return;
          }
          const utterance = new SpeechSynthesisUtterance(piece);
          utterance.voice = chosen.voice;
          utterance.lang = chosen.lang;
          utterance.rate = emphasis ? chosen.rate * 0.86 : chosen.rate;
          utterance.pitch = Math.min(chosen.pitch + (emphasis ? 0.06 : 0), 1.25);
          const timer = window.setTimeout(resolve, 500 + piece.length * 90);
          const done = () => {
            window.clearTimeout(timer);
            resolve();
          };
          utterance.onend = done;
          utterance.onerror = done;
          synth.speak(utterance);
        }),
    );
  }, Promise.resolve());
}

async function playText(
  manifest: Record<string, string>,
  role: Role,
  text: string,
  call: number,
): Promise<void> {
  const file = manifest[`${role}|${normalize(text)}`];
  if (file) {
    const ctx = context();
    if (ctx.state === 'suspended') await ctx.resume().catch(() => undefined);
    const buffer = await loadBuffer(file);
    if (buffer && call === latestCall && context().state === 'running') {
      await playBuffer(buffer, call);
      return;
    }
  }
  await speakLocal(text, role, call);
}

/**
 * 打断正在读的内容，依次读出给定的几段。
 * 读完时得到 true；中途被新的朗读打断则得到 false。
 */
export function say(...parts: Utterance[]): Promise<boolean> {
  const call = ++latestCall;
  stopSource();
  synth?.cancel();
  quietUntil = Number.POSITIVE_INFINITY;

  const letters = parts.reduce((sum, part) => sum + part.text.length, 0);
  const readingTime = READ_BASE_MS + letters * READ_MS_PER_LETTER;

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (call === latestCall) quietUntil = performance.now() + QUIET_AFTER_MS;
      resolve(call === latestCall);
    };
    const timer = window.setTimeout(finish, readingTime * STALL_FACTOR);

    void (async () => {
      const manifest = await clips();
      for (const part of parts) {
        if (call !== latestCall) return;
        await playText(manifest, roleFor(part.pitch), part.text, call);
      }
      finish();
    })().catch(finish);
  });
}

export function hush(): void {
  latestCall += 1;
  quietUntil = performance.now() + QUIET_AFTER_MS;
  stopSource();
  synth?.cancel();
}
