import { localJudge } from '@/lib/judge';
import { speaking } from '@/lib/speech';
import { controls, useWorld } from '../state';

/**
 * 麦克风：说出选项上的英文（也可以说中文），对上了就直接选中。
 * 跟摄像头一起开、一起关。
 *
 * 浏览器自带的语音识别不是在本机完成的：Chrome 和 Edge 会把这一小段声音
 * 发给它们的语音服务。画面仍然只在本机处理。
 */

interface Hypothesis {
  transcript: string;
}

interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; length: number; [index: number]: Hypothesis }>;
}

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionCtor = new () => Recognition;

/** 说中文时，对应到选项里的英文词 */
const ALIASES: Array<[RegExp, string]> = [
  [/香蕉/, 'bananas'],
  [/葡萄/, 'grapes'],
  [/苹果/, 'apples'],
  [/西瓜/, 'watermelon'],
  [/橙|橘/, 'oranges'],
  [/红色|^红$/, 'red'],
  [/绿色|^绿$/, 'green'],
  [/下面|底下/, 'under'],
  [/上面|上头|^上$/, 'on'],
  [/里面|里边/, 'in'],
  [/六/, 'six'],
  [/五/, 'five'],
  [/四/, 'four'],
  [/三/, 'three'],
  [/两|二/, 'two'],
];

const devSource = import.meta.env.DEV ? new URLSearchParams(location.search).get('camera') : null;
/** 这句话这么久没再变，就拿去模糊对一下，不等浏览器慢慢判定结束 */
const COMMIT_MS = 80;
const FILLERS = new Set(['a', 'an', 'the', 'some', 'please', 'um', 'uh', 'hey', 'ok', 'okay']);

let voiceRun = 0;
let recognition: Recognition | null = null;
let ticket = 0;
let commitTimer = 0;
let watchTimer = 0;
/** 刚刚已经提交过的「题目|选项」，避免同一句的中间结果重复提交 */
let lastAccepted = '';

function recognitionCtor(): RecognitionCtor | null {
  const host = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return host.SpeechRecognition ?? host.webkitSpeechRecognition ?? null;
}

function tokensOf(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9']+/)
    .filter((word) => word && !FILLERS.has(word));
}

function sameWord(said: string, wanted: string): boolean {
  if (said === wanted) return true;
  if (said + 's' === wanted || wanted + 's' === said) return true;
  if (said + 'es' === wanted || wanted + 'es' === said) return true;
  if (said.length < 5 || wanted.length < 5) return false;
  return editDistance(said, wanted) <= 1;
}

function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const substitution = previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, substitution);
    }
    previous = current;
  }
  return previous[b.length];
}

/** 这句话对得上哪个选项；对不上就是 null。优先更长、更完整的那一项。 */
function match(said: string, options: string[]): number | null {
  const heard = tokensOf(interpret(said, options));
  if (!heard.length) return null;
  let best: number | null = null;
  let bestScore = 0;
  options.forEach((option, index) => {
    const words = tokensOf(option);
    if (!words.length) return;
    if (!words.every((word) => heard.some((token) => sameWord(token, word)))) return;
    const score = words.join('').length;
    if (score > bestScore) {
      best = index;
      bestScore = score;
    }
  });
  return best;
}

function interpret(text: string, options: string[]): string {
  const hit = ALIASES.find(
    ([pattern, word]) => pattern.test(text) && options.some((option) => option.toLowerCase().includes(word)),
  );
  return hit ? hit[1] : text;
}

function questionKey(frame: [string, string], options: string[]): string {
  return `${frame[0]}|${frame[1]}|${options.join('|')}`;
}

/** 对上了就马上选，不再等拍手 */
function accept(index: number, key: string): void {
  const mark = `${key}|${index}`;
  if (lastAccepted === mark) return;
  lastAccepted = mark;
  useWorld.setState({ heard: '' });
  controls.answer(index);
}

/**
 * 把听到的一句话拿去对选项。对上了直接选中。
 * final 为假时，只有已经对上某个选项才生效。
 * showMiss 为假时，对不上先不提示，等这句话真正结束再提示。
 */
export function hear(text: string, final = true, showMiss = final): void {
  const trimmed = text.trim();
  if (!trimmed || speaking()) return;
  const ask = useWorld.getState().ask;
  if (!ask || ask.picked !== null) return;

  const mine = ++ticket;
  const options = ask.options.map((option) => option.text);
  const said = interpret(trimmed, options);
  const frame = ask.frame;
  const key = questionKey(frame, options);
  if (!lastAccepted.startsWith(`${key}|`)) lastAccepted = '';
  const quick = match(said, options);
  if (quick !== null) {
    accept(quick, key);
    return;
  }
  useWorld.setState({ heard: said });
  if (!final) return;

  void localJudge.pick(said, { frame, options }).then((index) => {
    if (mine !== ticket || speaking()) return;
    const current = useWorld.getState().ask;
    if (!current || current.picked !== null) return;
    if (questionKey(current.frame, current.options.map((option) => option.text)) !== key) return;
    if (index === null) {
      if (showMiss) useWorld.setState({ heard: said });
      return;
    }
    accept(index, key);
  });
}

/** 暂时没再听到新的字：先拿现有的去对，对上了就马上亮 */
function commitSoon(text: string): void {
  window.clearTimeout(commitTimer);
  commitTimer = window.setTimeout(() => {
    if (!speaking()) hear(text, true, false);
  }, COMMIT_MS);
}

function stopRecognition(): void {
  const current = recognition;
  recognition = null;
  if (!current) return;
  current.onresult = null;
  current.onerror = null;
  current.onend = null;
  try {
    current.abort();
  } catch {
    try {
      current.stop();
    } catch {
      // 已经停了
    }
  }
}

/** 关掉这一轮识别，但不把“还要继续听”的标记清掉 */
function releaseRecognition(): void {
  const current = recognition;
  if (!current) return;
  recognition = null;
  current.onresult = null;
  current.onerror = null;
  current.onend = null;
  try {
    current.abort();
  } catch {
    try {
      current.stop();
    } catch {
      // 已经停了
    }
  }
}

function openRecognition(mine: number): void {
  if (mine !== voiceRun || speaking() || recognition) return;
  const Ctor = recognitionCtor();
  if (!Ctor) return;
  let openedAt = 0;
  const rec = new Ctor();
  recognition = rec;
  rec.lang = 'en-US';
  rec.continuous = true;
  rec.interimResults = true;
  rec.onresult = (event) => {
    const result = event.results[event.results.length - 1];
    const text = result?.[0]?.transcript.trim();
    if (!text) return;
    if (result.isFinal) {
      window.clearTimeout(commitTimer);
      hear(text, true);
      return;
    }
    hear(text, false);
    commitSoon(text);
  };
  rec.onerror = (event) => {
    if (mine !== voiceRun) return;
    if (event.error === 'no-speech' || event.error === 'aborted') return;
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      voiceRun += 1;
      window.clearInterval(watchTimer);
      releaseRecognition();
      useWorld.setState({ mic: 'failed', micNote: '没有麦克风权限：请在地址栏左边点"允许"' });
      return;
    }
    if (event.error === 'network') {
      useWorld.setState({ mic: 'on', micNote: '语音识别需要联网，现在连不上。可以点屏幕回答' });
    }
  };
  rec.onend = () => {
    if (recognition !== rec) return;
    recognition = null;
    const delay = performance.now() - openedAt < 300 ? 400 : 40;
    window.setTimeout(() => openRecognition(mine), delay);
  };
  try {
    openedAt = performance.now();
    rec.start();
    useWorld.setState({ mic: 'on', micNote: '' });
  } catch {
    recognition = null;
  }
}

/** 开始听。摄像头开着的时候调用。 */
export function startVoice(): void {
  const mine = ++voiceRun;
  window.clearInterval(watchTimer);
  stopRecognition();

  // 测试时不打开真的麦克风，只接受从控制台喂进来的话
  if (devSource === 'none') {
    useWorld.setState({ mic: 'on', micNote: '' });
    return;
  }

  if (!recognitionCtor()) {
    useWorld.setState({
      mic: 'failed',
      micNote: '这个浏览器不能语音输入，请用 Chrome 或 Edge。可以点屏幕回答',
    });
    return;
  }

  // 朗读时先关掉，说完再重新打开。这样既不把角色的声音当成回答，也不会把麦克风卡死。
  const watch = () => {
    if (mine !== voiceRun) return;
    if (speaking()) {
      releaseRecognition();
      return;
    }
    openRecognition(mine);
  };
  watch();
  watchTimer = window.setInterval(watch, 200);
}

if (import.meta.env.DEV) {
  // 测试用：从控制台喂一句话，走和麦克风一样的路
  (window as unknown as { voice?: object }).voice = { hear };
}

/** 停止听 */
export function stopVoice(): void {
  voiceRun += 1;
  window.clearTimeout(commitTimer);
  window.clearInterval(watchTimer);
  lastAccepted = '';
  stopRecognition();
  useWorld.setState({ mic: 'off', micNote: '', heard: '' });
}
