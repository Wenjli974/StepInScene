import * as THREE from 'three';
import { say as speak } from '@/lib/speech';
import { episode } from '@/story/store';
import type { Option } from '@/story/types';
import { rearm } from '../motion/camera';
import type { Action } from '../motion/moves';
import { useWorld, type GuideKind } from '../state';
import { makeFruit, REST, type FruitKind } from './fruit';
import type { ActorId, Formation, Game, Thing } from './Game';
import { BOX, LONG_TABLE, type BlueBox } from './props';
import { sfx } from './sfx';
import { PLACE } from './town';
import { outBack, outCubic } from './tween';

/**
 * 故事的导演：买水果这件事在小镇里怎么一步步发生。
 * 每一段剧情是一个 async 函数，读起来就是剧本：谁说话、等全班点什么、选什么。
 * 剧情之外，全班可以自由走动，点任何东西听它的英文。
 */

type Stage = 'intro' | 'toStall' | 'shop' | 'toHome' | 'home' | 'done';

/** 一道选择题：先由提问的人说一句，再由 who 用 frame 这个句子来回答 */
interface Question {
  line?: [ActorId, string, string];
  who: ActorId;
  frame: [string, string];
  zh: string | ((option: Option) => string);
  options: Option[];
  compact?: boolean;
}

interface Waiting {
  ids: string[];
  resolve: (thing: Thing) => void;
  misses: number;
  act?: Action;
}

const STOP = Symbol('场景已经关掉');
const ACT_HELP_AFTER = 8; // 动作这么多秒还没认出来，就亮出"点我"
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'];
const AFTER_LINE = 0.45; // 一句话读完后停一下
const HINT_AFTER_MISSES = 2;
const STALL_SHOT_DISTANCE = 11.5;
const HOME_SHOT_DISTANCE = 13;

const RED = '#e8574d';
const GREEN = '#8cc63f';
const YELLOW = '#ffd23f';
const BLUE = '#5aa9e6';

function places(answer: 'in' | 'on' | 'under'): Option[] {
  return (['in', 'on', 'under'] as const).map((place) => ({
    text: place,
    place,
    correct: place === answer,
  }));
}

function digits(numbers: number[], answer: number): Option[] {
  return numbers.map((digit) => ({ text: NUMBER_WORDS[digit], digit, correct: digit === answer }));
}

const capital = (word: string) => word[0].toUpperCase() + word.slice(1);

export class Director {
  /** 正在演一段剧情 */
  busy = false;

  private alive = true;
  private stage: Stage = 'intro';
  private greeted = false;
  private bananasFound = false;
  private boxOpen = false;
  /** 悬在半空的箱子，轻轻上下浮动 */
  private hovering: { object: THREE.Object3D; y: number } | null = null;
  /** 正在等全班点一样东西；act 是对着摄像头做了也算数的动作 */
  private waiting: Waiting | null = null;
  private answering: { question: Question; resolve: (option: number) => void; misses: number } | null = null;
  private readonly spot = new THREE.Vector3();
  private readonly unwatch: () => void;
  /** 上一句已经朗读过的引导，避免镜头一转就重复说 */
  private lastCue = '';

  constructor(private readonly game: Game) {
    // 摄像头中途打开或关掉：提示条和任务跟着换
    this.unwatch = useWorld.subscribe((state, before) => {
      if ((state.camera === 'on') === (before.camera === 'on')) return;
      if (!this.busy) {
        if (this.stage !== 'intro') this.freeRoam();
        return;
      }
      if (state.camera !== 'on') {
        if (this.waiting?.act) {
          // 正在等动作，摄像头却关了：改成点一下
          this.waiting.act = undefined;
          this.game.mark(this.waiting.ids);
          useWorld.setState({ act: null });
        }
        if (this.answering) {
          this.choiceGuide(this.answering.question);
          useWorld.setState({ act: null, heard: '' });
        }
        return;
      }
      if (this.answering) {
        this.choiceGuide(this.answering.question);
        useWorld.setState({ act: null, heard: '' });
      }
    });
  }

  dispose(): void {
    this.alive = false;
    this.unwatch();
  }

  private get cameraOn(): boolean {
    return useWorld.getState().camera === 'on';
  }

  start(): void {
    void this.run(() => this.intro());
  }

  /** 每帧检查：走到水果摊、走到家，就开始对应的剧情 */
  update(time: number): void {
    if (this.hovering) {
      this.hovering.object.position.y = this.hovering.y + Math.sin(time * 3.2) * 0.05;
    }
    if (this.busy) return;
    const { x, z } = this.game.player.root.position;
    if (this.stage === 'toStall' && z < -1.6 && Math.abs(x) < 6.8) {
      void this.run(() => this.atStall());
    } else if (
      this.stage === 'toHome' &&
      (Math.hypot(x - PLACE.homeTable.x, z - PLACE.homeTable.z) < 4.2 ||
        Math.hypot(x - PLACE.homeSpot.x, z - PLACE.homeSpot.z) < 0.6)
    ) {
      void this.run(() => this.atHome());
    }
  }

  // ------------------------------------------------------------ 全班的操作

  /** 点了（或者走到了）一样东西 */
  interact(thing: Thing): void {
    if (this.busy) {
      const waiting = this.waiting;
      if (!waiting) {
        // 有人正在说话：不打断，只是抖一下
        this.game.wiggle(thing);
        return;
      }
      if (waiting.ids.includes(thing.id)) {
        this.settle(thing);
      } else {
        this.name(thing);
        waiting.misses += 1;
        useWorld.setState((state) => ({ missTick: state.missTick + 1 }));
        if (waiting.misses >= HINT_AFTER_MISSES) this.game.mark(waiting.ids);
      }
      return;
    }

    const scene = this.sceneFor(thing);
    if (scene) void this.run(scene);
    else this.name(thing);
  }

  /** 摄像头认出了一个动作 */
  perform(action: Action): void {
    if (action === 'confirm') {
      // 选择题靠说话或点按钮，拍手不再卡一层确认
      if (this.answering) return;
      if (this.waiting) {
        this.settle(this.game.thing(this.waiting.ids[0]));
        return;
      }
      // 自由走动时，拍手等于点一下挂着"点我"的东西
      const [id] = this.game.marked();
      if (!this.busy && id) this.interact(this.game.thing(id));
      return;
    }
    if (this.waiting?.act === action) {
      this.settle(this.game.thing(this.waiting.ids[0]));
    } else if (action === 'jump' && !this.busy) {
      // 自由走动时跳一下，主角也跟着跳
      this.game.jump();
    }
  }

  /** 对着摄像头原地踏步时，一家人往哪儿走；现在没有目的地就是 null */
  destination(): THREE.Vector3 | null {
    if (this.stage === 'toStall') return PLACE.stallSpot;
    if (this.stage === 'toHome') return PLACE.homeSpot;
    return null;
  }

  /** 等的那件事做到了：点中了，或者动作做出来了 */
  private settle(thing: Thing): void {
    const waiting = this.waiting;
    if (!waiting) return;
    this.waiting = null;
    this.game.mark([]);
    useWorld.setState({ act: null });
    waiting.resolve(thing);
  }

  /** 已经站在水果摊前了：点摊上的东西不用再走过去 */
  handy(thing: Thing): boolean {
    const { x, z } = this.game.player.root.position;
    return this.stage === 'shop' && z < -0.8 && Math.abs(x) < 7.5 && this.sceneFor(thing) !== null;
  }

  /** 选了一个答案。返回是否选对。 */
  answer(index: number): boolean {
    const answering = this.answering;
    const option = answering?.question.options[index];
    if (!answering || !option) return false;

    if (option.correct) {
      this.answering = null;
      useWorld.setState((state) => ({ ask: state.ask && { ...state.ask, picked: index } }));
      answering.resolve(index);
      return true;
    }

    answering.misses += 1;
    sfx.buzz();
    if (option.reply) {
      const { who, en, zh } = option.reply;
      this.game.showBubble(who as ActorId, en, zh);
      void speak({ text: en, pitch: episode.cast[who].pitch });
    } else {
      void speak({ text: option.text });
    }
    const right = answering.question.options.findIndex((candidate) => candidate.correct);
    useWorld.setState((state) => ({
      missTick: state.missTick + 1,
      heard: '',
      ask: state.ask && {
        ...state.ask,
        hinted: answering.misses >= HINT_AFTER_MISSES ? right : state.ask.hinted,
      },
    }));
    return false;
  }

  hint(): void {
    useWorld.setState((state) => ({ hints: state.hints + 1 }));
    if (this.answering) {
      const right = this.answering.question.options.findIndex((option) => option.correct);
      useWorld.setState((state) => ({ ask: state.ask && { ...state.ask, hinted: right } }));
    } else if (this.waiting) {
      this.game.mark(this.waiting.ids);
    } else if (!this.busy) {
      this.replay();
      if (this.stage === 'shop') this.game.mark(['keeper', ...this.wanted()]);
    }
  }

  replay(): void {
    const { line, guide } = useWorld.getState();
    if (line) {
      this.game.showBubble(line.who as ActorId, line.en, line.zh);
      void speak({ text: line.en, pitch: episode.cast[line.who].pitch, zh: line.zh });
    } else if (guide) {
      void speak({ text: guide.en, zh: guide.zh });
    }
  }

  // ------------------------------------------------------------ 演戏用的基本动作

  /** 演一段剧情。演的时候主角不能自己走，演完恢复自由走动。 */
  private async run(scene: () => Promise<void>): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.game.lock(true);
    this.game.mark([]);
    this.game.setBeacon(null);
    useWorld.setState({ act: null });
    try {
      await scene();
    } catch (error) {
      if (error !== STOP) throw error;
      return;
    }
    this.busy = false;
    this.game.lock(false);
    this.game.gather(null);
    this.game.focusOn(null);
    this.game.hideBubble(1.6);
    useWorld.setState({ line: null, ask: null, count: null, act: null });
    this.freeRoam();
  }

  /** 等一件事做完。场景已经关掉的话，剧情到此为止。 */
  private async wait<T>(promise: Promise<T>): Promise<T> {
    const value = await promise;
    if (!this.alive) throw STOP;
    return value;
  }

  private pause(seconds: number): Promise<void> {
    return this.wait(this.game.later(seconds));
  }

  /** 一家人走到 spot 站好队，镜头对准 shot */
  private async assemble(
    spot: THREE.Vector3,
    formation: Formation,
    shot: THREE.Vector3,
    distance: number,
  ): Promise<void> {
    this.game.gather(formation);
    this.game.focusOn(shot, distance);
    const { x, z } = this.game.player.root.position;
    if (Math.hypot(x - spot.x, z - spot.z) > 0.4) await this.wait(this.game.stroll(spot));
  }

  private guide(kind: GuideKind, en: string, zh: string): void {
    useWorld.setState({ guide: { kind, en, zh } });
  }

  /** 把这一步的任务说出来，同一句不重复 */
  private cue(en: string, zh: string): void {
    if (this.lastCue === en) return;
    this.lastCue = en;
    void speak({ text: en, zh });
  }

  private async say(who: ActorId, en: string, zh: string): Promise<void> {
    useWorld.setState({ line: { who, en, zh } });
    this.guide('listen', en, `听 ${episode.cast[who].name} 说，全班跟着说一遍`);
    this.game.showBubble(who, en, zh);
    this.game.actors[who].hop(2);
    await this.wait(speak({ text: en, pitch: episode.cast[who].pitch, zh }));
    await this.pause(AFTER_LINE);
  }

  /**
   * 等全班点中 ids 里的一样东西。guided 为真时直接在它头上挂"点我"。
   * 摄像头开着时，对着镜头做出 act 这个动作也算数。
   */
  private expect(ids: string[], guided: boolean, act?: Action): Promise<Thing> {
    const waiting: Waiting = { ids, resolve: () => {}, misses: 0, act: this.cameraOn ? act : undefined };
    useWorld.setState({ missTick: 0, act: waiting.act ? { kind: waiting.act, progress: 0 } : null });
    if (waiting.act && waiting.act !== 'jump') rearm();
    if (guided) {
      this.game.mark(ids);
    } else if (waiting.act) {
      // 动作一直没认出来：亮出"点我"，老师点一下就能继续
      void this.game.later(ACT_HELP_AFTER).then(() => {
        if (this.waiting === waiting) this.game.mark(ids.slice(0, 1));
      });
    }
    // 气泡收起来，不挡住要点的东西
    this.game.hideBubble(1.2);
    return this.wait(
      new Promise<Thing>((resolve) => {
        waiting.resolve = resolve;
        this.waiting = waiting;
      }),
    );
  }

  /** 请全班对着摄像头做一个动作。老师点一下 ids 里的东西也算。 */
  private async act(action: Action, en: string, zh: string, ids: string[]): Promise<void> {
    useWorld.setState({ line: null });
    this.guide('act', en, zh);
    void speak({ text: en, zh });
    await this.expect(ids, false, action);
    sfx.ding();
  }

  /** 选择题的提示：说中就直接算，也可以点 */
  private choiceGuide(question: Question): void {
    const name = episode.cast[question.who].name;
    const zh = this.cameraOn
      ? `帮 ${name} 回答：直接说出答案，也可以点一下`
      : `帮 ${name} 回答：选一个词，填进空格里`;
    this.guide('choose', question.frame.join('___'), zh);
  }

  private async ask(question: Question): Promise<number> {
    if (question.line) await this.say(...question.line);
    this.choiceGuide(question);
    useWorld.setState({
      missTick: 0,
      heard: '',
      act: null,
      ask: {
        frame: question.frame,
        options: question.options,
        picked: null,
        hinted: null,
        compact: question.compact ?? false,
      },
    });
    const picked = await this.wait(
      new Promise<number>((resolve) => {
        this.answering = { question, resolve, misses: 0 };
      }),
    );

    // 选对了：回答的人把整句话说出来
    const option = question.options[picked];
    sfx.ding();
    this.game.celebrate(this.game.actors[question.who].top(this.spot.clone(), -0.4));
    const zh = typeof question.zh === 'string' ? question.zh : question.zh(option);
    useWorld.setState({ heard: '', act: null });
    await this.say(question.who, `${question.frame[0]}${option.text}${question.frame[1]}`, zh);
    useWorld.setState({ ask: null });
    return picked;
  }

  /** 一个一个地数：每点一下箱子，就有一个水果飞进篮子 */
  private async count(id: string, kind: FruitKind, total: number, en: string, zh: string): Promise<void> {
    const thing = this.game.thing(id);
    if (this.cameraOn) {
      useWorld.setState({ line: null });
      this.guide('act', 'Jump and count!', `每跳一下拿一个，大家一起数到 ${total}（也可以点箱子）`);
      void speak({ text: 'Jump and count!', zh: '每跳一下，拿一个，大家一起数' });
    } else {
      this.guide('count', en, zh);
    }
    useWorld.setState({ count: { done: 0, total } });
    for (let done = 1; done <= total; done++) {
      await this.expect([id], true, 'jump');
      useWorld.setState({ count: { done, total } });
      sfx.pop();
      this.game.wiggle(thing);
      this.game.popNumber(thing, done, NUMBER_WORDS[done]);
      void speak({ text: NUMBER_WORDS[done] });
      const fruit = makeFruit(kind);
      thing.anchor(fruit.position).y -= 0.25;
      this.game.scene.add(fruit);
      void this.intoBasket(fruit);
    }
    await this.pause(0.9);
    useWorld.setState({ count: null });
  }

  /** 一样东西飞进爸爸的篮子里 */
  private async intoBasket(object: THREE.Object3D): Promise<void> {
    this.game.scene.attach(object);
    sfx.whoosh();
    await this.game.fly(object, (out) => this.game.basketPoint(out), { shrink: 0.4 });
    object.removeFromParent();
    this.game.bumpBasket();
  }

  private collect(id: string): void {
    sfx.ding();
    useWorld.setState((state) => ({ collected: [...state.collected, id] }));
  }

  private has(id: string): boolean {
    return useWorld.getState().collected.includes(id);
  }

  private name(thing: Thing): void {
    void speak({ text: thing.en });
    sfx.pop();
    this.game.wiggle(thing);
    this.game.flashTag(thing);
  }

  private async openBox(box: BlueBox): Promise<void> {
    sfx.whoosh();
    box.inside.visible = true;
    const rise = box.inside.position.y;
    await this.wait(
      this.game.tweens.run(
        0.6,
        (k) => {
          box.lid.rotation.x = -1.95 * k;
          box.inside.position.y = rise + 0.2 * k;
        },
        outBack,
      ),
    );
  }

  // ------------------------------------------------------------ 自由走动

  /** 剧情之间：告诉全班现在的目标，并在目标上做记号 */
  private freeRoam(): void {
    // 摄像头开着时，去水果摊和回家这两段路靠原地踏步来走
    const marching = this.cameraOn && this.destination() !== null;
    useWorld.setState({ act: marching ? { kind: 'walk', progress: 0 } : null });
    switch (this.stage) {
      case 'toStall':
        if (marching) {
          this.guide('act', 'Walk to the fruit stall!', '原地踏步，带大家走到水果摊（也可以点地面、按方向键）');
          this.cue('Walk to the fruit stall!', '原地踏步，带大家走到水果摊');
        } else {
          this.guide('walk', 'Go to the fruit stall.', '点一下地面，或按方向键，带大家走到水果摊');
          this.cue('Go to the fruit stall.', '点一下地面，或按方向键，带大家走到水果摊');
        }
        this.game.setBeacon(PLACE.stallBeacon, 'Fruit stall', '水果摊');
        break;
      case 'shop':
        this.guide('tap', 'Buy the fruit on the list.', '点一下老板，告诉他要买什么；也可以直接点想买的水果');
        this.cue('Buy the fruit on the list.', '点一下老板，告诉他要买什么');
        this.game.mark(['keeper']);
        break;
      case 'toHome':
        if (marching) {
          this.guide('act', 'Walk home!', '水果买齐了！原地踏步，带大家回家找妈妈（也可以点地面、按方向键）');
          this.cue('Walk home!', '水果买齐了！原地踏步，带大家回家找妈妈');
        } else {
          this.guide('walk', "Let's go home!", '水果买齐了！带大家回家找妈妈（右边红屋顶的房子）');
          this.cue("Let's go home!", '水果买齐了！带大家回家找妈妈');
        }
        this.game.setBeacon(PLACE.homeBeacon, 'Home', '家');
        break;
      case 'done':
        this.guide('tap', 'Walk around and tap things!', '自由逛一逛：点一点东西，听听英语怎么说');
        break;
    }
  }

  /** 清单上还没买、而且直接点得到的东西 */
  private wanted(): string[] {
    const ids: string[] = [];
    if (!this.has('bananas')) ids.push(this.bananasFound ? 'crate-bananas' : 'crate-green');
    if (!this.has('grapes')) ids.push('box');
    if (!this.has('apples')) ids.push('crate-green');
    if (!this.has('watermelon')) ids.push('watermelon');
    if (!this.has('oranges')) ids.push('crate-oranges');
    return [...new Set(ids)];
  }

  /** 自由走动时点了这样东西，会不会引出一段剧情 */
  private sceneFor(thing: Thing): (() => Promise<void>) | null {
    if (this.stage === 'toHome' && (thing.id === 'mum' || thing.id === 'home-box')) {
      return () => this.atHome();
    }
    if (this.stage !== 'toStall' && this.stage !== 'shop') return null;

    const buy = (item: string) => () => this.buy(item, false);
    switch (thing.id) {
      case 'keeper':
        return () => this.order();
      case 'crate-bananas':
        return this.has('bananas') ? null : buy('bananas');
      case 'crate-green':
        if (!this.has('apples')) return buy('apples');
        return this.has('bananas') ? null : buy('bananas');
      case 'crate-yellow':
      case 'crate-red':
        return this.has('apples') ? null : buy('apples');
      case 'box':
        return this.has('grapes') ? null : buy('grapes');
      case 'watermelon':
        return this.has('watermelon') ? null : buy('watermelon');
      case 'crate-oranges':
        return this.has('oranges') ? null : buy('oranges');
      default:
        return null;
    }
  }

  // ------------------------------------------------------------ 剧本

  private async intro(): Promise<void> {
    this.game.gather('around');
    await this.pause(0.8);
    await this.say('dad', "Let's go shopping!", '我们去买东西吧！');
    await this.say('jenny', 'Fruit! Yum, yum!', '水果！好吃，好吃！');
    await this.say('dad', 'Look at my shopping list.', '看看我的购物清单。');
    sfx.ding();
    useWorld.setState({ listShown: true, help: true });
    await this.pause(0.6);
    this.stage = 'toStall';
  }

  /** 一家人走到柜台前站好，镜头对准水果摊；第一次来老板会打招呼 */
  private async atStall(): Promise<void> {
    await this.assemble(PLACE.stallSpot, 'around', PLACE.stallShot, STALL_SHOT_DISTANCE);
    if (this.greeted) return;
    this.greeted = true;
    if (this.cameraOn) {
      await this.act('wave', 'Wave! Say hello!', '挥挥手，和老板打招呼（也可以点一下老板）', ['keeper']);
    }
    await this.say('keeper', 'Hello! Welcome!', '你们好！欢迎光临！');
    await this.say('jim', 'Hello!', '你好！');
    this.stage = 'shop';
  }

  /** 点老板：他问要什么，全班从清单上还没买的东西里选 */
  private async order(): Promise<void> {
    await this.atStall();
    const left = episode.list.filter((item) => !this.has(item.id));
    if (left.length === 0) {
      await this.say('keeper', 'Goodbye!', '再见！');
      return;
    }
    const first = left.length === episode.list.length;
    const picked = await this.ask({
      line: ['keeper', first ? 'What would you like?' : 'Anything else?', first ? '你们想买什么？' : '还要别的吗？'],
      who: 'dad',
      frame: ['', ', please.'],
      zh: (option) => `请给我${left.find((item) => capital(item.word) === option.text)?.zh ?? ''}。`,
      options: left.map((item) => ({ text: capital(item.word), art: item.art, correct: true })),
      compact: true,
    });
    await this.buy(left[picked].id, true);
  }

  private async buy(id: string, viaKeeper: boolean): Promise<void> {
    await this.atStall();
    switch (id) {
      case 'bananas':
        await this.buyBananas(viaKeeper);
        break;
      case 'grapes':
        await this.buyGrapes(viaKeeper);
        break;
      case 'apples':
        await this.buyApples(viaKeeper);
        break;
      case 'watermelon':
        await this.buyWatermelon(viaKeeper);
        break;
      case 'oranges':
        await this.buyOranges(viaKeeper);
        break;
    }

    if (episode.list.every((item) => this.has(item.id))) {
      await this.say('keeper', 'Here you are. Goodbye!', '给你们。再见！');
      this.game.setArt('dad', 'dad-happy');
      await this.say('jim', 'Thanks! Goodbye!', '谢谢！再见！');
      this.stage = 'toHome';
    }
  }

  private async buyBananas(viaKeeper: boolean): Promise<void> {
    const { crates } = this.game.town;
    if (viaKeeper) await this.say('keeper', 'How many?', '要几根？');
    await this.say('dad', 'Six yellow *bananas*, please.', '请给我六根黄香蕉。');

    if (!this.bananasFound) {
      await this.say('jenny', 'Bananas? Where are they?', '香蕉？它们在哪儿呀？');
      const crateIds = ['crate-green', 'crate-bananas'];
      if (this.cameraOn) {
        await this.act('handsUp', 'Hands up!', '双手举高，把青苹果箱举起来看看（也可以点一下箱子）', crateIds);
      } else {
        this.guide('find', 'Find the bananas!', '香蕉藏起来了！点一点摊上的箱子，把它找出来');
        await this.expect(crateIds, false);
      }

      // 青苹果箱飘起来，露出下面的香蕉
      sfx.whoosh();
      const green = crates.green;
      const from = green.position.y;
      await this.wait(
        this.game.tweens.run(0.5, (k) => (green.position.y = from + 0.65 * k), outBack),
      );
      this.hovering = { object: green, y: green.position.y };
      await this.say('jim', "They're here!", '在这儿呢！');
      await this.ask({
        line: ['dad', 'Where are the bananas?', '香蕉在哪里？'],
        who: 'jim',
        frame: ["They're ", ' the green apples.'],
        zh: '它们在青苹果的下面。',
        options: places('under'),
      });
      this.hovering = null;
      await this.wait(this.game.fly(green, (out) => out.copy(PLACE.greenAside), { seconds: 0.6, arc: 0.4 }));
      sfx.land();
      this.bananasFound = true;
    }

    await this.say('keeper', "Six bananas. Let's count!", '六根香蕉。我们一起数！');
    await this.count('crate-bananas', 'banana', 6, 'Count the bananas!', '点一下香蕉箱拿一根，大家一起数到 6');
    this.collect('bananas');
    await this.say('dad', 'Six yellow bananas. Thanks!', '六根黄香蕉。谢谢！');
  }

  private async buyGrapes(viaKeeper: boolean): Promise<void> {
    const { stallBox, redGrapes, greenGrapes } = this.game.town;
    await this.say('dad', 'Red *grapes* for Jenny. Green *grapes* for Jim.', '红葡萄给 Jenny，青葡萄给 Jim。');

    if (!this.boxOpen) {
      if (viaKeeper) await this.say('jim', 'Grapes? Where are they?', '葡萄？它们在哪儿呀？');
      if (this.cameraOn) {
        await this.act('open', 'Open the box!', '张开双臂，把蓝盒子打开（也可以点一下盒子）', ['box']);
      } else if (viaKeeper) {
        this.guide('find', 'Find the grapes!', '葡萄藏起来了！点一点摊上的东西，把它找出来');
        await this.expect(['box'], false);
      }
      await this.openBox(stallBox);
      this.boxOpen = true;
      await this.say('keeper', "They're here!", '在这儿呢！');
    }
    await this.ask({
      line: ['dad', 'Where are the grapes?', '葡萄在哪里？'],
      who: 'jenny',
      frame: ["They're ", ' the blue box.'],
      zh: '它们在蓝盒子的里面。',
      options: places('in'),
    });

    await this.ask({
      line: ['keeper', 'Red or green grapes, Jenny?', 'Jenny，要红葡萄还是青葡萄？'],
      who: 'jenny',
      frame: ['', ' grapes, please.'],
      zh: '请给我红葡萄。',
      options: [
        { text: 'Red', color: RED, correct: true },
        { text: 'Green', color: GREEN },
        {
          text: 'Blue',
          color: BLUE,
          reply: { who: 'keeper', en: 'Blue grapes? No, no!', zh: '蓝色的葡萄？没有哦！' },
        },
      ],
    });
    await this.wait(this.intoBasket(redGrapes));

    await this.ask({
      line: ['keeper', 'And you, Jim?', 'Jim，你呢？'],
      who: 'jim',
      frame: ['', ' grapes, please.'],
      zh: '请给我青葡萄。',
      options: [
        { text: 'Red', color: RED },
        { text: 'Green', color: GREEN, correct: true },
        { text: 'Yellow', color: YELLOW },
      ],
    });
    await this.wait(this.intoBasket(greenGrapes));
    this.collect('grapes');
  }

  private async buyApples(viaKeeper: boolean): Promise<void> {
    if (viaKeeper) await this.say('keeper', 'How many?', '要几个？');
    await this.say('dad', 'Four *apples*, please.', '请给我四个苹果。');
    const lookAtList = (who: string) => ({ who, en: 'No, Dad! Look at the list.', zh: '不对，爸爸！看看清单。' });
    await this.ask({
      line: ['keeper', 'Green, yellow or red apples?', '要青苹果、黄苹果，还是红苹果？'],
      who: 'dad',
      frame: ['', ' apples, please.'],
      zh: '请给我青苹果。',
      options: [
        { text: 'Green', color: GREEN, correct: true },
        { text: 'Yellow', color: YELLOW, reply: lookAtList('jim') },
        { text: 'Red', color: RED, reply: lookAtList('jenny') },
      ],
    });
    await this.say('keeper', "Four green apples. Let's count!", '四个青苹果。我们一起数！');
    await this.count('crate-green', 'green-apple', 4, 'Count the apples!', '点一下青苹果箱拿一个，大家一起数到 4');
    this.collect('apples');
    await this.say('dad', 'Four green apples. Thanks!', '四个青苹果。谢谢！');
  }

  private async buyWatermelon(viaKeeper: boolean): Promise<void> {
    const { watermelon } = this.game.town;
    if (!viaKeeper) {
      // 直接点了西瓜：先认一认它是什么
      this.game.mark(['watermelon']);
      await this.ask({
        line: ['jenny', 'Look, Dad! What is it?', '爸爸，看！这是什么？'],
        who: 'dad',
        frame: ["It's ", '.'],
        zh: '这是一个西瓜。',
        options: [
          { text: 'a banana', art: 'banana' },
          { text: 'a watermelon', art: 'watermelon', correct: true },
          { text: 'an orange', art: 'orange' },
        ],
      });
      this.game.mark([]);
    }
    await this.say('dad', 'One *watermelon*, please.', '请给我一个西瓜。');
    this.game.thing('watermelon').enabled = false;
    await this.wait(this.intoBasket(watermelon));
    this.collect('watermelon');
  }

  private async buyOranges(viaKeeper: boolean): Promise<void> {
    if (viaKeeper) await this.say('keeper', 'How many?', '要几个？');
    await this.say('dad', 'Three *oranges* for Mum, please.', '请给我三个橙子，是给妈妈的。');
    await this.say('keeper', "Three oranges. Let's count!", '三个橙子。我们一起数！');
    await this.count('crate-oranges', 'orange', 3, 'Count the oranges!', '点一下橙子箱拿一个，大家一起数到 3');
    this.collect('oranges');
    await this.say('dad', 'Three oranges. Thanks!', '三个橙子。谢谢！');
  }

  private async atHome(): Promise<void> {
    const { game } = this;
    const table = PLACE.homeTable;
    const onTable = (kind: FruitKind) => LONG_TABLE.top + REST[kind];
    /** 从篮子里拿出一样东西，飞到指定的位置 */
    const unpack = async (kind: FruitKind, x: number, y: number, z: number) => {
      const fruit = makeFruit(kind);
      game.basketPoint(fruit.position);
      fruit.scale.setScalar(0.4);
      game.scene.add(fruit);
      sfx.whoosh();
      await game.fly(fruit, (out) => out.set(x, y, z), { shrink: 2.5, arc: 1.6 });
      sfx.land();
      return fruit;
    };

    this.stage = 'home';
    await this.assemble(PLACE.homeSpot, 'left', PLACE.homeShot, HOME_SHOT_DISTANCE);
    if (this.cameraOn) {
      await this.act('wave', 'Wave! Say hello!', '挥挥手，和妈妈打招呼（也可以点一下妈妈）', ['mum']);
    }
    await this.say('jenny', 'Hello, Mum!', '妈妈，你好！');
    await this.say('mum', "Hello! What's in the blue box?", '你们好！蓝盒子里有什么呀？');
    if (this.cameraOn) {
      await this.act('open', 'Open the box!', '张开双臂，把蓝盒子打开（也可以点一下盒子）', ['home-box']);
    } else {
      this.guide('tap', 'Open the box!', '点一下凳子上的蓝盒子，把它打开');
      await this.expect(['home-box'], true);
    }
    await this.openBox(game.town.homeBox);

    // 香蕉一根根从盒子里跳到桌上
    for (let index = 0; index < 6; index++) {
      const banana = makeFruit('banana');
      banana.position.set(PLACE.stool.x, 0.45 + BOX.height, PLACE.stool.z);
      banana.rotation.y = Math.PI / 2 + (index - 2.5) * 0.08;
      game.scene.add(banana);
      sfx.pop();
      const x = table.x - 1.3 + index * 0.27;
      void game.fly(banana, (out) => out.set(x, onTable('banana'), table.z + 0.05), { seconds: 0.55, arc: 1 });
      await this.pause(0.14);
    }
    await this.say('jim', '*Bananas*!', '是香蕉！');
    await this.ask({
      line: ['mum', 'How many bananas are there?', '有几根香蕉？'],
      who: 'jenny',
      frame: ['There are ', '.'],
      zh: '有六根。',
      options: digits([4, 5, 6], 6),
    });

    const melon = await this.wait(unpack('watermelon', table.x + 0.1, REST.watermelon, table.z + 0.1));
    await this.ask({
      line: ['mum', 'Where is the watermelon?', '西瓜在哪里？'],
      who: 'jim',
      frame: ["It's ", ' the table.'],
      zh: '它在桌子的下面。',
      options: places('under'),
    });
    // 西瓜先滚到桌子外面，再跳上桌
    await this.wait(
      game.tweens.run(0.45, (k) => (melon.position.z = table.z + 0.1 + 1.1 * k), outCubic),
    );
    sfx.whoosh();
    await this.wait(
      game.fly(melon, (out) => out.set(table.x + 0.65, onTable('watermelon'), table.z), { seconds: 0.6, arc: 1.1 }),
    );
    sfx.land();
    await this.ask({
      line: ['mum', 'And now? Where is it?', '现在呢？它在哪里？'],
      who: 'jenny',
      frame: ["It's ", ' the table.'],
      zh: '它在桌子的上面。',
      options: places('on'),
    });

    await this.say('jenny', '*Oranges* for you, Mum!', '妈妈，这是给你的橙子！');
    const oranges: Array<[number, number]> = [
      [1.2, -0.2],
      [1.42, 0.12],
      [1.16, 0.3],
    ];
    for (const [dx, dz] of oranges) {
      void unpack('orange', table.x + dx, onTable('orange'), table.z + dz);
      await this.pause(0.2);
    }
    await this.pause(0.6);
    await this.ask({
      line: ['jim', 'How many oranges are there?', '有几个橙子？'],
      who: 'mum',
      frame: ['There are ', '.'],
      zh: '有三个。',
      options: digits([2, 3, 4], 3),
    });
    await this.say('mum', 'Three oranges! Thanks!', '三个橙子！谢谢！');
    await this.say('jim', 'Yum, yum!', '好吃，好吃！');

    this.stage = 'done';
    sfx.fanfare();
    game.party();
    useWorld.setState({ finished: true, cardOpen: true });
  }
}
