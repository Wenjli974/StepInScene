/** 一段一段的小动画：每帧把 0 到 1 的进度交给 update */

export type Ease = (k: number) => number;

export const linear: Ease = (k) => k;
export const smooth: Ease = (k) => k * k * (3 - 2 * k);
export const outCubic: Ease = (k) => 1 - (1 - k) ** 3;
/** 冲过头一点再弹回来 */
export const outBack: Ease = (k) => {
  const overshoot = 1.70158;
  return 1 + (overshoot + 1) * (k - 1) ** 3 + overshoot * (k - 1) ** 2;
};

interface Running {
  elapsed: number;
  seconds: number;
  ease: Ease;
  update(k: number): void;
  done(): void;
}

export class Tweens {
  private running: Running[] = [];

  /** 播完时得到结果。场景销毁后不会再有结果。 */
  run(seconds: number, update: (k: number) => void, ease: Ease = smooth): Promise<void> {
    return new Promise((done) => {
      this.running.push({ elapsed: 0, seconds, ease, update, done });
    });
  }

  update(dt: number): void {
    for (const tween of [...this.running]) {
      tween.elapsed += dt;
      const k = Math.min(tween.elapsed / tween.seconds, 1);
      tween.update(tween.ease(k));
      if (k >= 1) {
        this.running.splice(this.running.indexOf(tween), 1);
        tween.done();
      }
    }
  }

  clear(): void {
    this.running = [];
  }
}
