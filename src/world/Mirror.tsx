import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { latestMotion, startCamera, stopCamera } from './motion/camera';
import { JOINT } from './motion/moves';
import { useWorld, type ActKind } from './state';

/**
 * 摄像头的小镜子：孩子能看到自己，身上有一串跟着关节走的星星。
 * 点一下镜子可以看到现在认出了什么，调试位置和光线时用。
 */

const WIDTH = 240;
const HEIGHT = 168;
const SHARP = 2; // 画布比显示尺寸大这么多倍，线条才不糊

/** 连成"火柴人"的几条线 */
const BONES: Array<[number, number]> = [
  [JOINT.leftShoulder, JOINT.rightShoulder],
  [JOINT.leftShoulder, JOINT.leftElbow],
  [JOINT.leftElbow, JOINT.leftWrist],
  [JOINT.rightShoulder, JOINT.rightElbow],
  [JOINT.rightElbow, JOINT.rightWrist],
  [JOINT.leftShoulder, JOINT.leftHip],
  [JOINT.rightShoulder, JOINT.rightHip],
  [JOINT.leftHip, JOINT.rightHip],
  [JOINT.leftHip, JOINT.leftKnee],
  [JOINT.leftKnee, JOINT.leftAnkle],
  [JOINT.rightHip, JOINT.rightKnee],
  [JOINT.rightKnee, JOINT.rightAnkle],
];
const DOTS = [...new Set(BONES.flat()), JOINT.nose];
const CLEAR = 0.5;

const percent = (value: number) => `${Math.round(value * 100)}%`;

export function Mirror() {
  const camera = useWorld((state) => state.camera);
  const note = useWorld((state) => state.cameraNote);
  const seen = useWorld((state) => state.seen);
  const mic = useWorld((state) => state.mic);
  const micNote = useWorld((state) => state.micNote);
  const [detail, setDetail] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const readout = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const element = video.current!;
    void startCamera(element);
    return () => stopCamera(element);
  }, [attempt]);

  // 每一帧把关节画成星星；数字直接写进页面，不经过 React
  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!;
    let frame = 0;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      const { pose, reading } = latestMotion();
      ctx.clearRect(0, 0, WIDTH * SHARP, HEIGHT * SHARP);
      if (pose) {
        // 视频是"裁满"显示的，关节的位置也要跟着换算
        const source = video.current!;
        const width = source.videoWidth || 4;
        const height = source.videoHeight || 3;
        const scale = Math.max(WIDTH / width, HEIGHT / height) * SHARP;
        const x = (index: number) => (WIDTH * SHARP - width * scale) / 2 + pose[index].x * width * scale;
        const y = (index: number) => (HEIGHT * SHARP - height * scale) / 2 + pose[index].y * height * scale;
        const clear = (index: number) => pose[index].visibility > CLEAR;

        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        for (const [from, to] of BONES) {
          if (!clear(from) || !clear(to)) continue;
          ctx.moveTo(x(from), y(from));
          ctx.lineTo(x(to), y(to));
        }
        ctx.stroke();
        ctx.fillStyle = '#ffd45e';
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        for (const index of DOTS) {
          if (!clear(index)) continue;
          ctx.beginPath();
          ctx.arc(x(index), y(index), index === JOINT.nose ? 12 : 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      if (readout.current) {
        readout.current.textContent =
          `踏步 ${reading.pace.toFixed(1)} 步/秒 · 跳了 ${reading.jumps} 下\n` +
          `举手 ${percent(reading.handsUp)} · 张开 ${percent(reading.open)} · 挥手 ${percent(reading.wave)}`;
      }
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, []);

  const status =
    camera === 'starting'
      ? '正在打开摄像头…'
      : camera === 'failed'
        ? note
        : seen
          ? '看到你了！'
          : '站到镜头前，让我看到你';

  return (
    <div className={`w-mirror ${camera === 'on' && seen ? 'is-seen' : ''} ${camera === 'failed' ? 'is-failed' : ''}`}>
      <button
        type="button"
        className="w-mirror-view"
        title="画面只在这台电脑上处理，不上传、不保存。点一下看识别到了什么"
        onClick={() => setDetail(!detail)}
      >
        <video ref={video} muted playsInline />
        <canvas ref={canvas} width={WIDTH * SHARP} height={HEIGHT * SHARP} />
        {camera === 'on' && <span className="w-mirror-tip">拍手＝点一下</span>}
        {mic === 'on' && <span className="w-mic">在听</span>}
      </button>
      <span className="w-mirror-status">{status}</span>
      {mic === 'failed' && camera === 'on' && <p className="w-mic-note">{micNote}</p>}
      {camera === 'failed' && (
        <button type="button" className="chip chip-plain w-mirror-retry" onClick={() => setAttempt(attempt + 1)}>
          再试一次
        </button>
      )}
      {detail && camera === 'on' && <p className="w-mirror-detail" ref={readout} />}
    </div>
  );
}

/** 动作的示意图：一个火柴人 */
const FIGURES: Record<ActKind, string> = {
  walk: 'M20 12v13M20 15l-6 6M20 15l7 4M20 25l-6 3 1 7M20 25l4 10',
  wave: 'M20 12v13M20 15l-7 7M20 15l8-3 3-8M20 25l-6 10M20 25l6 10M33 9q3 -3 1 -7M36 12q5 -5 2 -11',
  handsUp: 'M20 12v13M20 15L12 4M20 15l8-11M20 25l-6 10M20 25l6 10',
  open: 'M20 12v13M20 15H5M20 15h15M20 25l-6 10M20 25l6 10',
  jump: 'M20 10v11M20 13L12 3M20 13l8-10M20 21l-7 3 2 6M20 21l7 3-2 6M10 37h4M18 37h4M26 37h4',
  confirm: 'M20 12v13M20 15l-9 3M20 15l9 3M11 18h18M20 25l-6 10M20 25l6 10',
};

/** 任务条上的动作牌：做什么动作，做到了多少 */
export function ActBadge({ kind, progress }: { kind: ActKind; progress: number }) {
  const headY = kind === 'jump' ? 6 : 8;
  return (
    <span
      className={`w-act ${progress >= 1 ? 'is-done' : ''}`}
      style={{ '--progress': progress } as CSSProperties}
    >
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <circle className="fill" cx="20" cy={headY} r="4" />
        <path d={FIGURES[kind]} />
      </svg>
    </span>
  );
}
