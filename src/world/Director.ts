import { hush, say } from '@/lib/speech';
import { sfx } from '@/lib/sfx';
import type { World } from './engine/World';
import { Cutout, type Thing } from './engine/Thing';
import { FRESH_RUN, useWorld } from './store';
import type { ActorId, Bilingual, CastMember, Choice, HeroId, Line, ListItem, Task, TaskKind } from './types';

/** 一集的内容：角色、购物清单，以及用 Play 写出来的剧情 */
export interface Episode {
  cast: Record<ActorId, CastMember>;
  list: ListItem[];
  /** 把世界摆回开场的样子 */
  reset(world: World, hero: HeroId): void;
  /** 剧情。正常演完时返回；中途重新开始会被打断 */
  story(play: Play, hero: HeroId): Promise<void>;
}

/** 写剧情用的指令。每一条都要等它做完再往下走 */
export interface Play {
  readonly world: World;
  /** 角色说一句话：头上冒气泡并朗读 */
  say(line: Line): Promise<void>;
  /** 等玩家走过去点中其中一样东西，返回它的 id。show 为 true 时一开始就标出目标 */
  find(options: { kind?: TaskKind; prompt: Bilingual; targets: string[]; show?: boolean }): Promise<string>;
  /** 选词填空，选对才往下走。返回选中的是第几项 */
  choose(options: { who: ActorId; frame: [string, string]; zh: string; options: Choice[] }): Promise<number>;
  /** 一边点一边数：每点一下 source，就有一个 art 飞进篮子 */
  count(options: { prompt: Bilingual; source: string; art: string; total: number }): Promise<void>;
  /** 等玩家走到 target 附近 */
  goTo(options: { prompt: Bilingual; target: string; radius: number }): Promise<void>;
  wait(seconds: number): Promise<void>;
  /** 亮出购物清单的前几张卡片 */
  showList(count: number): void;
  /** 清单上的一项买到了 */
  collect(item: string): void;
  /** 收起气泡 */
  hush(): void;
}

const CANCELLED = Symbol('cancelled');
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const LABEL_SECONDS = 2.6;
/** 台词刚出来的这段时间里点屏幕不算"跳过"，免得误触 */
const SKIP_GUARD_MS = 450;
const CONFETTI = ['#f2766b', '#ffd45e', '#8fd6b4', '#9fd4f2', '#c3a3e8', '#ffffff'];
const LEAVES = ['#8fc468', '#a9d47e', '#74ad55'];

function sleep(seconds: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, seconds * 1000));
}

export class Director {
  private generation = 0;
  private skipLine: (() => void) | null = null;
  private lineStartedAt = 0;
  private awaiting: { ids: Set<string>; resolve: (id: string) => void } | null = null;
  private picking: ((index: number) => void) | null = null;
  private arrival: { thing: Thing; radius: number; resolve: () => void } | null = null;
  private lastLine: Line | null = null;
  private hintTargets: string[] = [];
  private keys = 0;

  constructor(
    private readonly world: World,
    private readonly episode: Episode,
  ) {
    world.events = { press: () => this.press(), touch: (thing) => this.touch(thing) };
    world.tick(() => this.watchArrival());
  }

  /** 世界里所有能学到的单词 */
  get vocabulary(): Bilingual[] {
    const seen = new Map<string, Bilingual>();
    for (const thing of this.world.things.values()) {
      if (thing.word && !seen.has(thing.word.en)) seen.set(thing.word.en, thing.word);
    }
    return [...seen.values()];
  }

  // ---------------------------------------------------------------- 界面调用

  start(hero: HeroId): void {
    const generation = this.cancel();
    sfx.unlock();
    this.episode.reset(this.world, hero);
    this.world.mode = 'follow';
    useWorld.setState({ ...FRESH_RUN, phase: 'play', hero });

    this.episode
      .story(this.playFor(generation), hero)
      .then(() => this.finale())
      .catch((error: unknown) => {
        if (error !== CANCELLED) console.error(error);
      });
  }

  toTitle(): void {
    this.cancel();
    this.world.mode = 'tour';
    useWorld.setState({ ...FRESH_RUN, phase: 'title' });
  }

  /** 通关以后留在世界里自由逛 */
  keepExploring(): void {
    useWorld.setState({
      phase: 'play',
      task: { kind: 'free', prompt: { en: 'Explore!', zh: '到处走一走、点一点，听听它们用英语怎么说' } },
    });
  }

  pick(index: number): void {
    this.picking?.(index);
  }

  /** 把目标标出来，并把当前的话再读一遍 */
  hint(): void {
    const { task, choice } = useWorld.getState();
    if (choice) {
      const answer = choice.options.findIndex((option) => option.correct);
      // 提示时把一个错误选项划掉
      const wrong = choice.options.findIndex((option, index) => !option.correct && !choice.tried.includes(index));
      if (wrong >= 0 && answer >= 0) {
        useWorld.setState({ choice: { ...choice, tried: [...choice.tried, wrong] } });
      }
    } else if (task && this.hintTargets.length) {
      this.world.mark(this.hintTargets);
    } else {
      return;
    }
    useWorld.setState((state) => ({ hints: state.hints + 1 }));
    this.replay();
  }

  replay(): void {
    if (this.lastLine) void this.speak(this.lastLine);
  }

  /** 再听一遍某个单词 */
  sayWord(word: string): void {
    void say({ text: word });
  }

  /** 界面上的"跳过这句"：空格键或点一下画面 */
  press(): boolean {
    if (!this.skipLine) return false;
    if (performance.now() - this.lineStartedAt > SKIP_GUARD_MS) this.skipLine();
    return true;
  }

  // ---------------------------------------------------------------- 世界里的点击

  private touch(thing: Thing): void {
    if (this.awaiting?.ids.has(thing.id)) {
      const { resolve } = this.awaiting;
      this.awaiting = null;
      resolve(thing.id);
      return;
    }
    this.react(thing);
    if (this.awaiting && useWorld.getState().task?.kind === 'find') {
      useWorld.setState((state) => ({ missTick: state.missTick + 1 }));
    }
  }

  /** 点到一样东西的默认反应：跳一下，冒出单词并读出来 */
  private react(thing: Thing): void {
    thing.hop();
    sfx.pop();
    if (thing.id.startsWith('tree')) this.world.burst(this.world.above(thing, -1.2), LEAVES, 10, 2.2, 3);
    if (!thing.word) return;

    const word = thing.word;
    const key = ++this.keys;
    useWorld.setState((state) => ({
      labels: [...state.labels.filter((label) => label.thing !== thing.id), { key, thing: thing.id, word }],
      words: state.words.includes(word.en) ? state.words : [...state.words, word.en],
    }));
    window.setTimeout(() => {
      useWorld.setState((state) => ({ labels: state.labels.filter((label) => label.key !== key) }));
    }, LABEL_SECONDS * 1000);

    const actor = this.episode.cast[thing.id as ActorId];
    void say({ text: thing.says ?? word.en, pitch: actor?.pitch });
  }

  private watchArrival(): void {
    if (this.arrival && this.world.distanceToHero(this.arrival.thing) < this.arrival.radius) {
      const { resolve } = this.arrival;
      this.arrival = null;
      resolve();
    }
  }

  // ---------------------------------------------------------------- 剧情指令

  private cancel(): number {
    hush();
    this.skipLine = null;
    this.awaiting = null;
    this.picking = null;
    this.arrival = null;
    this.lastLine = null;
    this.hintTargets = [];
    this.world.locked = false;
    this.world.stop();
    this.world.attend(null);
    this.world.mark([]);
    for (const thing of this.world.things.values()) {
      if (thing instanceof Cutout) thing.talking = false;
    }
    return ++this.generation;
  }

  private speak(line: Line): Promise<boolean> {
    return say({ text: line.en, pitch: this.episode.cast[line.who].pitch });
  }

  private setTask(task: Task | null): void {
    useWorld.setState({ task });
  }

  private playFor(generation: number): Play {
    /** 这一局已经被重新开始或退出时，让剧情停在原地 */
    const guard = () => {
      if (generation !== this.generation) throw CANCELLED;
    };
    const world = this.world;

    const speakLine = async (line: Line): Promise<void> => {
      guard();
      this.lastLine = line;
      const speaker = world.cutout(line.who);
      useWorld.setState({ bubble: { ...line, key: ++this.keys } });
      world.locked = true;
      world.attend(speaker);
      speaker.talking = true;
      speaker.hop(0.22);

      this.lineStartedAt = performance.now();
      const skipped = await Promise.race([
        this.speak(line).then(() => false),
        new Promise<boolean>((resolve) => {
          this.skipLine = () => resolve(true);
        }),
      ]);
      this.skipLine = null;
      speaker.talking = false;
      guard();
      if (skipped) hush();
      await sleep(skipped ? 0.12 : 0.45);
      guard();
      world.locked = false;
    };

    const waitTouch = (ids: string[]): Promise<string> =>
      new Promise((resolve) => {
        this.awaiting = { ids: new Set(ids), resolve };
      });

    return {
      world,
      say: speakLine,

      find: async ({ kind = 'find', prompt, targets, show = false }) => {
        guard();
        this.setTask({ kind, prompt });
        this.hintTargets = targets;
        world.attend(null);
        world.mark(show ? targets : []);
        const id = await waitTouch(targets);
        guard();
        world.mark([]);
        this.hintTargets = [];
        this.setTask(null);
        world.thing(id).hop();
        sfx.right();
        return id;
      },

      choose: async ({ who, frame, zh, options }) => {
        guard();
        world.locked = true;
        this.setTask(null);
        const key = ++this.keys;
        useWorld.setState({ choice: { key, who, frame, zh, options, tried: [], answer: null } });
        for (;;) {
          const index = await new Promise<number>((resolve) => {
            this.picking = resolve;
          });
          this.picking = null;
          guard();
          const option = options[index];
          const choice = useWorld.getState().choice;
          if (!choice || !option) continue;

          if (option.correct) {
            sfx.right();
            useWorld.setState({ choice: { ...choice, answer: index } });
            await speakLine({ who, en: `${frame[0]}*${option.text}*${frame[1]}`, zh });
            useWorld.setState({ choice: null });
            return index;
          }
          sfx.wrong();
          useWorld.setState((state) => ({
            missTick: state.missTick + 1,
            choice: { ...choice, tried: [...choice.tried, index] },
          }));
          if (option.reply) {
            await speakLine(option.reply);
            world.locked = true;
          }
        }
      },

      count: async ({ prompt, source, art, total }) => {
        guard();
        this.setTask({ kind: 'count', prompt });
        this.hintTargets = [source];
        world.attend(null);
        world.mark([source]);
        useWorld.setState({ counting: { n: 0, total } });
        const crate = world.thing(source);
        for (let n = 1; n <= total; n += 1) {
          await waitTouch([source]);
          guard();
          crate.hop(0.3);
          sfx.pop();
          world.fly(art, world.above(crate, -0.5), () => world.basketMouth(), 0.85, () => {
            sfx.drop();
            world.things.get('basket')?.hop(0.25);
          });
          useWorld.setState({ counting: { n, total } });
          void say({ text: NUMBER_WORDS[n] ?? String(n) });
        }
        world.mark([]);
        this.hintTargets = [];
        await sleep(1);
        guard();
        useWorld.setState({ counting: null });
        this.setTask(null);
      },

      goTo: async ({ prompt, target, radius }) => {
        guard();
        const thing = world.thing(target);
        this.setTask({ kind: 'go', prompt });
        this.hintTargets = [target];
        world.attend(null);
        world.mark([target]);
        useWorld.setState({ bubble: null });
        await new Promise<void>((resolve) => {
          this.arrival = { thing, radius, resolve };
        });
        guard();
        world.mark([]);
        world.stop();
        this.hintTargets = [];
        this.setTask(null);
        sfx.right();
      },

      wait: async (seconds) => {
        guard();
        await sleep(seconds);
        guard();
      },

      showList: (count) => {
        guard();
        useWorld.setState({ listShown: count });
      },

      collect: (item) => {
        guard();
        sfx.cheer();
        useWorld.setState((state) => ({ got: state.got.includes(item) ? state.got : [...state.got, item] }));
        world.burst(world.basketMouth(), CONFETTI, 18, 4.5);
      },

      hush: () => {
        guard();
        world.attend(null);
        useWorld.setState({ bubble: null });
      },
    };
  }

  private finale(): void {
    const world = this.world;
    world.attend(null);
    world.locked = false;
    sfx.cheer();
    useWorld.setState({ phase: 'finale', bubble: null, task: null });
    const hero = world.player;
    for (let round = 0; round < 3; round += 1) {
      window.setTimeout(() => {
        if (useWorld.getState().phase !== 'finale') return;
        world.burst(world.above(hero, 1.2), CONFETTI, 46, 8.5, 7);
        for (const id of Object.keys(this.episode.cast)) world.things.get(id)?.hop(0.7);
      }, round * 900);
    }
  }
}
