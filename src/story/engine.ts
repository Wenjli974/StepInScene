import type { Effect, Episode, SpriteDef, Step } from './types';

/** 某一时刻舞台和清单的样子 */
export interface World {
  sprites: SpriteDef[];
  known: string[];
  collected: string[];
}

export interface FlatStep {
  scene: number;
  part: number;
  step: Step;
}

export function flatten(episode: Episode): FlatStep[] {
  return episode.scenes.flatMap((scene, sceneIndex) =>
    scene.parts.flatMap((part, partIndex) =>
      part.steps.map((step) => ({ scene: sceneIndex, part: partIndex, step })),
    ),
  );
}

function union(current: string[], added: string[] = []): string[] {
  const fresh = added.filter((id) => !current.includes(id));
  return fresh.length > 0 ? [...current, ...fresh] : current;
}

export function applyEffect(world: World, effect?: Effect): World {
  if (!effect) return world;
  const shown = new Set(effect.show);
  const hidden = new Set([...(effect.hide ?? []), ...(effect.toBasket ?? [])]);

  const sprites = world.sprites.map((sprite) => {
    let next = sprite;
    if (shown.has(sprite.id)) next = { ...next, hidden: false };
    if (hidden.has(sprite.id)) next = { ...next, hidden: true };
    const patch = effect.set?.[sprite.id];
    return patch ? { ...next, ...patch } : next;
  });

  return {
    sprites,
    known: union(world.known, effect.learn),
    collected: union(world.collected, effect.collect),
  };
}

/** 一步做完后应当发生的全部变化 */
function solveEffects(step: Step): (Effect | undefined)[] {
  if (step.kind === 'tap') {
    return [...step.targets.map((target) => target.effect), step.effect];
  }
  return [step.effect];
}

/**
 * 刚进入第 index 步时世界的样子：把之前每一步都当作已完成，从头推演一遍。
 * 上一步、跳幕、跳过都靠它，所以不需要保存历史。
 */
export function worldAt(episode: Episode, steps: FlatStep[], index: number): World {
  let world: World = { sprites: [], known: [], collected: [] };
  let sceneIndex = -1;

  for (let i = 0; i <= index; i++) {
    const { scene, step } = steps[i];
    if (scene !== sceneIndex) {
      sceneIndex = scene;
      world = { ...world, sprites: episode.scenes[scene].sprites };
    }
    world = applyEffect(world, step.enter);
    if (i < index) {
      for (const effect of solveEffects(step)) world = applyEffect(world, effect);
    }
  }
  return world;
}
