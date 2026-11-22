import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import { useWorld } from '../state';
import { Moves, type Action, type Pose, type Reading } from './moves';
import { startVoice, stopVoice } from './voice';

/**
 * 摄像头和动作识别。画面只在这台电脑上处理：不上传、不保存。
 * 识别用的模型和程序都放在 public/mediapipe/ 里，跟着网站一起发布。
 * 打开摄像头的时候才加载，不用摄像头就完全不占资源。
 */

export interface MotionListener {
  /** 做了一个动作 */
  action(action: Action): void;
  /** 每一帧都会调用：现在每秒踏几步（没在踏步是 0） */
  pace(stepsPerSecond: number): void;
}

const DETECT_EVERY = 50; // 每隔这么多毫秒识别一次，够用，又不拖慢 3D 画面
const FULL_PACE = 2.5; // 每秒踏这么多步，进度条就满了
const JUMP_FLASH = 300; // 跳了一下以后，进度亮这么多毫秒

const NOBODY: Reading = { seen: false, pace: 0, handsUp: 0, open: 0, wave: 0, jumps: 0 };

/**
 * 开发时用的假摄像头，写在网址里：
 * ?camera=none 不开摄像头，只接受从控制台喂进来的关节数据；
 * ?camera=<视频文件地址> 用一段视频代替摄像头。
 */
const devSource = import.meta.env.DEV ? new URLSearchParams(location.search).get('camera') : null;

const listeners = new Set<MotionListener>();
let moves = new Moves();
let latest: { pose: Pose | null; reading: Reading } = { pose: null, reading: NOBODY };
let landmarker: Promise<PoseLandmarker> | null = null;
let stream: MediaStream | null = null;
/** 每次打开、关闭摄像头都加一：还在路上的旧操作看到它变了就作废 */
let run = 0;
let frame = 0;
/** 正在处理的这一帧的时间（毫秒） */
let clock = 0;
let jumpedAt = -Infinity;

export function listen(listener: MotionListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** 故事提出了一个新的动作要求：之前做过的不算，从现在重新算起 */
export function rearm(): void {
  moves.rearm();
}

/** 最新一帧的关节和识别结果，给小镜子画星星用 */
export function latestMotion(): { pose: Pose | null; reading: Reading } {
  return latest;
}

function loadLandmarker(): Promise<PoseLandmarker> {
  landmarker ??= (async () => {
    const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
    const base = new URL(`${import.meta.env.BASE_URL}mediapipe/`, document.baseURI).href;
    const fileset = await FilesetResolver.forVisionTasks(`${base}wasm`);
    const create = (delegate: 'GPU' | 'CPU') =>
      PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: `${base}pose_landmarker_lite.task`, delegate },
        runningMode: 'VIDEO',
        numPoses: 1,
      });
    // 显卡快得多；不支持的电脑上改用处理器
    return create('GPU').catch(() => create('CPU'));
  })();
  landmarker.catch(() => {
    landmarker = null; // 下次再试的时候重新加载
  });
  return landmarker;
}

function explain(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError') return '没有摄像头权限：请在地址栏左边点"允许"，然后再试一次';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return '没有找到摄像头';
  if (name === 'NotReadableError') return '摄像头正被别的程序占用';
  if (error instanceof Unavailable) return error.message;
  return '动作识别没有启动成功，可以再试一次';
}

class Unavailable extends Error {}

/** 处理一帧的关节数据。time 是毫秒。 */
function handle(pose: Pose | null, time: number, aspect: number): void {
  clock = time;
  const reading = moves.feed(pose, time / 1000, aspect);
  latest = { pose, reading };

  const state = useWorld.getState();
  if (state.seen !== reading.seen) useWorld.setState({ seen: reading.seen });
  const act = state.act;
  if (act) {
    const progress =
      act.kind === 'walk'
        ? Math.min(reading.pace / FULL_PACE, 1)
        : act.kind === 'jump'
          ? Number(time - jumpedAt < JUMP_FLASH)
          : act.kind === 'confirm'
            ? 0
            : reading[act.kind];
    if (Math.abs(progress - act.progress) > 0.04 || (progress === 0) !== (act.progress === 0)) {
      useWorld.setState({ act: { ...act, progress } });
    }
  }
  for (const listener of listeners) listener.pace(reading.pace);
}

function reset(): void {
  moves = new Moves();
  moves.onAction = (action) => {
    if (action === 'jump') jumpedAt = clock;
    for (const listener of listeners) listener.action(action);
  };
  latest = { pose: null, reading: NOBODY };
}

/** 打开摄像头，开始识别。画面显示在 video 里。 */
export async function startCamera(video: HTMLVideoElement): Promise<void> {
  const mine = ++run;
  reset();
  useWorld.setState({ camera: 'starting', cameraNote: '', seen: false });

  try {
    if (devSource === 'none') {
      useWorld.setState({ camera: 'on' });
      startVoice();
      return;
    }
    if (!devSource && !navigator.mediaDevices?.getUserMedia) {
      throw new Unavailable('这个网址打不开摄像头：需要 https 开头的网址，或者 localhost');
    }

    // 一边等老师点"允许"，一边加载识别模型
    const loading = loadLandmarker();
    loading.catch(() => {});
    if (devSource) {
      video.src = devSource;
      video.loop = true;
    } else {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      });
      if (mine !== run) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }
      stream = media;
      video.srcObject = media;
    }
    await video.play();
    const model = await loading;
    if (mine !== run) return;

    useWorld.setState({ camera: 'on' });
    startVoice();
    let last = 0;
    const tick = () => {
      if (mine !== run) return;
      frame = requestAnimationFrame(tick);
      const now = performance.now();
      if (now - last < DETECT_EVERY || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
      last = now;
      const pose = model.detectForVideo(video, now).landmarks[0] ?? null;
      handle(pose, now, video.videoWidth / video.videoHeight);
    };
    tick();
  } catch (error) {
    if (mine !== run) return;
    release(video);
    useWorld.setState({ camera: 'failed', cameraNote: explain(error), seen: false });
  }
}

function release(video: HTMLVideoElement): void {
  cancelAnimationFrame(frame);
  stream?.getTracks().forEach((track) => track.stop());
  stream = null;
  video.pause();
  video.srcObject = null;
  video.removeAttribute('src');
}

/** 关掉摄像头，停止识别 */
export function stopCamera(video: HTMLVideoElement): void {
  run += 1;
  release(video);
  stopVoice();
  latest = { pose: null, reading: NOBODY };
  useWorld.setState({ seen: false });
  for (const listener of listeners) listener.pace(0);
}

if (import.meta.env.DEV) {
  // 测试用：从控制台直接喂关节数据，走和摄像头一样的路
  (window as unknown as { motion?: object }).motion = {
    feed(pose: Pose | null, time: number, aspect: number) {
      if (useWorld.getState().camera === 'on') handle(pose, time, aspect);
    },
  };
}
