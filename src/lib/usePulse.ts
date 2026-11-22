import { useEffect, type RefObject } from 'react';

/** tick 每变成一个新的正数，就在元素上播放一次动画 */
export function usePulse(
  ref: RefObject<HTMLElement>,
  tick: number,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
): void {
  useEffect(() => {
    if (tick > 0) ref.current?.animate(keyframes, options);
  }, [ref, tick, keyframes, options]);
}

export const POP: Keyframe[] = [
  { transform: 'scale(1, 1)' },
  { transform: 'scale(1.14, 0.84)', offset: 0.35 },
  { transform: 'scale(0.94, 1.1)', offset: 0.7 },
  { transform: 'scale(1, 1)' },
];
export const POP_TIMING: KeyframeAnimationOptions = {
  duration: 450,
  easing: 'cubic-bezier(0.3, 1.6, 0.5, 1)',
};

export const HOP: Keyframe[] = [
  { transform: 'translateY(0) rotate(0)' },
  { transform: 'translateY(-18px) rotate(-4deg)', offset: 0.3 },
  { transform: 'translateY(0) rotate(3deg)', offset: 0.6 },
  { transform: 'translateY(0) rotate(0)' },
];
export const HOP_TIMING: KeyframeAnimationOptions = { duration: 600, iterations: 3 };

export const SHAKE: Keyframe[] = [
  { transform: 'translateX(0)' },
  { transform: 'translateX(-9px) rotate(-3deg)', offset: 0.25 },
  { transform: 'translateX(9px) rotate(3deg)', offset: 0.75 },
  { transform: 'translateX(0)' },
];
export const SHAKE_TIMING: KeyframeAnimationOptions = { duration: 420 };
