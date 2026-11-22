/**
 * 从人体关节的位置里认出动作：踏步、挥手、双手举高、张开双臂、跳。
 * 这里只做判断，不碰摄像头，所以可以直接喂一串关节数据来测试。
 *
 * 所有距离都用"躯干长度"（肩膀中点到胯部中点）做单位，
 * 这样站得远近、大人小孩都用同一套标准。
 */

/** 一个关节：x、y 是它在画面里的位置（0–1，y 向下），visibility 是看得清的把握（0–1） */
export interface Joint {
  x: number;
  y: number;
  visibility: number;
}

/** 一帧里的 33 个关节，顺序是 MediaPipe 姿态模型规定的 */
export type Pose = Joint[];

export const JOINT = {
  nose: 0,
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
} as const;

/** 做一下就算数的动作 */
export type Action = 'wave' | 'handsUp' | 'open' | 'jump' | 'confirm';

export interface Reading {
  /** 画面里有一个看得清上半身的人 */
  seen: boolean;
  /** 原地踏步的快慢：每秒几步；没在踏步是 0 */
  pace: number;
  /** 下面三个是动作完成了多少（0–1），到 1 的那一刻算做了一次 */
  handsUp: number;
  open: number;
  wave: number;
  /** 一共跳了几下 */
  jumps: number;
}

const CLEAR = 0.5; // visibility 超过这个数才算看得清

const HOLD = 0.4; // 举手、张开要保持这么久（秒）才算数
const RELEASE = 0.3; // 放下这么久以后，才可以再算一次

const HANDS_UP = 0.45; // 手腕比肩膀高出这么多（躯干长度）算举高
const ARMS_WIDE = 2.2; // 两个手腕离这么远算张开

const WAVE_SWING = 0.18; // 手左右摆动超过这么多才算摆了一下
const WAVE_SWINGS = 3; // 来回摆这么多下算挥手
const WAVE_WINDOW = 2;
const WAVE_REST = 1.2; // 挥完一次以后歇这么久

const JUMP_RISE = 0.16; // 身体比平时高出这么多算跳起来
const JUMP_LANDED = 0.05;
const JUMP_GAP = 0.4; // 两次跳之间至少隔这么久
const JUMP_MEMORY = 1.5; // 用最近这么久的高度算"平时的高度"
const JUMP_RECENT = 0.25; // 最近这么久的不算在内（正在跳）
const JUMP_SAMPLES = 6;

const CLAP_APART = 1.15; // 两个手腕离这么远，才算先分开了
const CLAP_CLOSE = 0.55; // 收到这么近算拍到一起
const CLAP_TRAVEL = 0.5; // 从分开到合上要在这么短的时间里，慢吞吞地放下不算
const CLAP_REST = 1; // 拍完一次以后歇这么久

const KNEE_STEP = 0.06; // 两个膝盖一高一低差这么多算迈了一步
const ARM_STEP = 0.15; // 看不到腿时改看摆臂：两个手腕一高一低差这么多
const PACE_WINDOW = 1.5;
const STEP_TIMEOUT = 0.9; // 这么久没迈步就算停下了

/** 一个需要保持一会儿的姿势：保持够了算一次，放下以后才能再算 */
class Hold {
  private since: number | null = null;
  private lastActive = -Infinity;
  private fired = false;

  /** 返回完成了多少（0–1）；刚好完成的那一帧 justFired 为 true */
  update(active: boolean, time: number): { progress: number; justFired: boolean } {
    if (active) {
      this.lastActive = time;
      this.since ??= time;
      const progress = Math.min((time - this.since) / HOLD, 1);
      const justFired = progress >= 1 && !this.fired;
      if (justFired) this.fired = true;
      return { progress, justFired };
    }
    if (time - this.lastActive > RELEASE) {
      this.since = null;
      this.fired = false;
    }
    return { progress: 0, justFired: false };
  }

  /** 从头算起：已经摆着这个姿势的话，再保持一会儿又算一次 */
  restart(): void {
    this.since = null;
    this.fired = false;
  }
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export class Moves {
  /** 认出一个动作时调用 */
  onAction: (action: Action) => void = () => {};

  private readonly handsUp = new Hold();
  private readonly open = new Hold();

  // 挥手：举着的那只手每次换方向记一笔
  private waveSide: 'left' | 'right' | null = null;
  private waveExtreme = 0;
  private waveHeading = 0;
  private waveSwings: number[] = [];
  private waveRestUntil = 0;

  // 跳
  private heights: Array<{ time: number; y: number }> = [];
  private inAir = false;
  private lastJump = -Infinity;
  private jumps = 0;

  // 拍手：先分开，再很快合到胸前
  private clapApartAt = -Infinity;
  private clapRestUntil = 0;

  // 踏步
  private stepSide = 0;
  private stepSource: 'knees' | 'arms' | null = null;
  private steps: number[] = [];

  /**
   * 故事刚提出一个新的动作要求时调用：之前做过的不算，从现在重新算起。
   * 这样孩子早就举着手的话，不用先放下再举一次。
   */
  rearm(): void {
    this.handsUp.restart();
    this.open.restart();
    this.waveSwings = [];
    this.waveRestUntil = 0;
    this.clapRestUntil = 0;
  }

  /**
   * 喂进一帧。pose 为 null 表示这一帧没看到人。
   * time 是秒；aspect 是画面的宽高比（关节的 x、y 各自按宽、高归一化，算距离时要换回同一个单位）。
   */
  feed(pose: Pose | null, time: number, aspect = 4 / 3): Reading {
    const at = (index: number) => pose![index];
    const clear = (...indexes: number[]) => indexes.every((index) => at(index).visibility > CLEAR);
    const { leftShoulder, rightShoulder, leftHip, rightHip } = JOINT;

    const shouldersY = pose ? (at(leftShoulder).y + at(rightShoulder).y) / 2 : 0;
    const hipsY = pose ? (at(leftHip).y + at(rightHip).y) / 2 : 0;
    const torso = pose
      ? Math.hypot(
          ((at(leftShoulder).x + at(rightShoulder).x - at(leftHip).x - at(rightHip).x) / 2) * aspect,
          shouldersY - hipsY,
        )
      : 0;
    const seen = pose !== null && clear(leftShoulder, rightShoulder, leftHip, rightHip) && torso > 0.04;

    if (!seen) {
      this.handsUp.update(false, time);
      this.open.update(false, time);
      this.heights = [];
      this.inAir = false;
      this.clapApartAt = -Infinity;
      return { seen: false, pace: this.pace(time), handsUp: 0, open: 0, wave: 0, jumps: this.jumps };
    }

    /** 两个关节的横向、纵向距离，单位是躯干长度；纵向向上为正 */
    const across = (a: number, b: number) => ((at(a).x - at(b).x) * aspect) / torso;
    const above = (a: number, b: number) => (at(b).y - at(a).y) / torso;

    const { leftWrist, rightWrist, leftElbow, rightElbow } = JOINT;
    const wrists = clear(leftWrist, rightWrist);
    const leftUp = above(leftWrist, leftShoulder);
    const rightUp = above(rightWrist, rightShoulder);

    // ---------- 双手举高、张开双臂 ----------
    const high = wrists && leftUp > HANDS_UP && rightUp > HANDS_UP;
    const wide =
      wrists &&
      !high &&
      Math.abs(across(leftWrist, rightWrist)) > ARMS_WIDE &&
      above(leftWrist, leftHip) > 0 &&
      above(rightWrist, rightHip) > 0;
    const handsUp = this.handsUp.update(high, time);
    const open = this.open.update(wide, time);
    if (handsUp.justFired) this.onAction('handsUp');
    if (open.justFired) this.onAction('open');

    // ---------- 拍手：双手在胸前从分开到合上，当作点一下确定 ----------
    const atChest = (wrist: number) =>
      above(wrist, leftHip) > 0.15 &&
      above(wrist, rightHip) > 0.15 &&
      above(wrist, leftShoulder) < 0.22 &&
      above(wrist, rightShoulder) < 0.22;
    if (wrists && atChest(leftWrist) && atChest(rightWrist)) {
      const gap = Math.abs(across(leftWrist, rightWrist));
      if (gap > CLAP_APART) {
        this.clapApartAt = time;
      } else if (gap < CLAP_CLOSE && time - this.clapApartAt < CLAP_TRAVEL && time >= this.clapRestUntil) {
        this.clapApartAt = -Infinity;
        this.clapRestUntil = time + CLAP_REST;
        this.onAction('confirm');
      }
    }

    // ---------- 挥手 ----------
    const raised = (wrist: number, elbow: number, shoulder: number) =>
      at(wrist).visibility > CLEAR && above(wrist, elbow) > 0.1 && above(wrist, shoulder) > -0.1;
    const side = raised(leftWrist, leftElbow, leftShoulder)
      ? 'left'
      : raised(rightWrist, rightElbow, rightShoulder)
        ? 'right'
        : null;
    if (side !== this.waveSide) {
      this.waveSide = side;
      this.waveHeading = 0;
      this.waveSwings = [];
      if (side) this.waveExtreme = side === 'left' ? across(leftWrist, leftShoulder) : across(rightWrist, rightShoulder);
    } else if (side && !high && time >= this.waveRestUntil) {
      const reach = side === 'left' ? across(leftWrist, leftShoulder) : across(rightWrist, rightShoulder);
      const heading = Math.sign(reach - this.waveExtreme);
      if (this.waveHeading === 0 || heading === this.waveHeading) {
        // 还在往同一个方向摆：更新摆到的最远处
        if (Math.abs(reach - this.waveExtreme) > 0.02) {
          this.waveExtreme = reach;
          this.waveHeading = heading || this.waveHeading;
        }
      } else if (Math.abs(reach - this.waveExtreme) > WAVE_SWING) {
        // 往回摆了足够远：算摆了一下
        this.waveExtreme = reach;
        this.waveHeading = heading;
        this.waveSwings.push(time);
      }
      this.waveSwings = this.waveSwings.filter((swing) => time - swing < WAVE_WINDOW);
      if (this.waveSwings.length >= WAVE_SWINGS) {
        this.waveSwings = [];
        this.waveRestUntil = time + WAVE_REST;
        this.onAction('wave');
      }
    }
    const wave = time < this.waveRestUntil ? 1 : this.waveSwings.length / WAVE_SWINGS;

    // ---------- 跳 ----------
    const height = (shouldersY + hipsY) / 2;
    this.heights.push({ time, y: height });
    this.heights = this.heights.filter((sample) => time - sample.time < JUMP_MEMORY);
    const settled = this.heights.filter((sample) => time - sample.time > JUMP_RECENT).map((sample) => sample.y);
    if (settled.length >= JUMP_SAMPLES) {
      const rise = (median(settled) - height) / torso;
      if (!this.inAir && rise > JUMP_RISE && time - this.lastJump > JUMP_GAP) {
        this.inAir = true;
        this.lastJump = time;
        this.jumps += 1;
        this.onAction('jump');
      } else if (this.inAir && rise < JUMP_LANDED) {
        this.inAir = false;
      }
    }

    // ---------- 踏步 ----------
    const { leftKnee, rightKnee } = JOINT;
    const source = clear(leftKnee, rightKnee) ? 'knees' : wrists ? 'arms' : null;
    if (source !== this.stepSource) {
      this.stepSource = source;
      this.stepSide = 0;
    }
    if (source && !this.inAir) {
      const lead = source === 'knees' ? above(leftKnee, rightKnee) : above(leftWrist, rightWrist);
      const enough = source === 'knees' ? KNEE_STEP : ARM_STEP;
      const stepSide = lead > enough ? 1 : lead < -enough ? -1 : 0;
      if (stepSide !== 0 && stepSide !== this.stepSide) {
        // 第一次只是记下哪条腿在上面，换腿才算一步
        if (this.stepSide !== 0) this.steps.push(time);
        this.stepSide = stepSide;
      }
    }

    return {
      seen: true,
      pace: this.pace(time),
      handsUp: handsUp.progress,
      open: open.progress,
      wave,
      jumps: this.jumps,
    };
  }

  private pace(time: number): number {
    this.steps = this.steps.filter((step) => time - step < PACE_WINDOW);
    const latest = this.steps[this.steps.length - 1];
    if (this.steps.length < 2 || time - latest > STEP_TIMEOUT) return 0;
    return this.steps.length / PACE_WINDOW;
  }
}
