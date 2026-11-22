import * as THREE from 'three';
import { toggleFullscreen } from '@/lib/fullscreen';
import { hush } from '@/lib/speech';
import { artUrl, episode, useStory } from '@/story/store';
import { listen } from '../motion/camera';
import { controls, releaseControls, useWorld } from '../state';
import { Confetti } from './Confetti';
import { Director } from './Director';
import { Labels, type Anchor, type Label } from './Labels';
import { sfx } from './sfx';
import { Sticker } from './Sticker';
import { BOUNDS, buildTown, PLACE, type Town } from './town';
import { Tweens } from './tween';

/**
 * 3D 小镇本身：渲染、镜头、走路、点击，以及挂在物体上的标签。
 * 故事怎么发展不在这里，在 Director 里。
 */

export type ActorId = 'jim' | 'jenny' | 'dad' | 'mum' | 'keeper';

/** 小镇里可以点、可以走近的东西 */
export interface Thing {
  id: string;
  object: THREE.Object3D;
  en: string;
  zh: string;
  /** 走到多近才算够得着 */
  reach: number;
  enabled: boolean;
  /** 走近时不自动亮出名字（一直跟在身边的家人） */
  quiet: boolean;
  actor?: Sticker;
  /** 标签挂在哪里 */
  anchor: Anchor;
}

const DESIGN = { width: 1600, height: 900 };
const VIEW = {
  fov: 36,
  pitch: 0.4,
  distance: 11.5,
  nearest: 6.5,
  farthest: 18,
  widestYaw: 0.95,
  /** 镜头看向主角身上多高的位置 */
  lookAt: 1.2,
};
const MOST_WIDEN = 1.6; // 窄屏幕上镜头最多拉远到这么多倍，再远就看不清了
const WALK_SPEED = 4.4;
const BRISK_PACE = 2.5; // 对着摄像头每秒踏这么多步，就是正常的走路速度
const SLOWEST_MARCH = 0.45; // 踏得再慢，也有正常速度的这么多
const JUMP_SPEED = 5.6;
const GRAVITY = 16;
const BODY = 0.38; // 人的碰撞半径
const TAP_SLOP = 8; // 手指挪动不超过这么多像素算点击，超过算拖动
const DRAG_TURN = 0.006;
const STUCK_AFTER = 0.6; // 走不动超过这么久就不再往前顶
const FOCUS_RANGE = 3;
const HELP_UNTIL_WALKED = 4; // 走出这么远，操作说明就收起来

const CAST: Record<ActorId, { art: string; height: number; zh: string; reach: number }> = {
  jim: { art: 'jim-happy', height: 1.3, zh: '吉姆', reach: 3 },
  jenny: { art: 'jenny-happy', height: 1.25, zh: '珍妮', reach: 3 },
  dad: { art: 'dad-thinking', height: 1.95, zh: '爸爸', reach: 3 },
  mum: { art: 'mum-happy', height: 2, zh: '妈妈', reach: 2.8 },
  keeper: { art: 'keeper', height: 1.9, zh: '老板', reach: 3.4 },
};

/**
 * 故事进行时家人相对主角站在哪里（x 向右，y 向镜头）。
 * around：一左一右；left：都站在主角左边，把右边的东西让出来。
 */
export type Formation = 'around' | 'left';
const SLOTS: Record<Formation, Record<'jenny' | 'dad', THREE.Vector2>> = {
  around: { jenny: new THREE.Vector2(-1.25, 0.25), dad: new THREE.Vector2(1.55, 0.35) },
  left: { jenny: new THREE.Vector2(-1.2, 0.25), dad: new THREE.Vector2(-2.6, 0.3) },
};

const MOVE_KEYS: Record<string, 'left' | 'right' | 'up' | 'down'> = {
  ArrowLeft: 'left',
  a: 'left',
  ArrowRight: 'right',
  d: 'right',
  ArrowUp: 'up',
  w: 'up',
  ArrowDown: 'down',
  s: 'down',
};

const escapeHtml = (text: string) =>
  text.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]!);

/** *word* 标成重点词 */
const rich = (text: string) => escapeHtml(text).replace(/\*([^*]+)\*/g, '<mark>$1</mark>');

export class Game {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(VIEW.fov, 1, 0.1, 400);
  readonly tweens = new Tweens();
  readonly labels: Labels;
  readonly town: Town;
  readonly actors = {} as Record<ActorId, Sticker>;
  readonly director: Director;
  /** 故事进行中，主角不能自己走 */
  locked = true;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly things = new Map<string, Thing>();
  private readonly stickers: Sticker[] = [];
  private readonly basket = new Sticker(0.62, { shadow: false });
  private readonly confetti = new Confetti();
  private readonly ring: THREE.Mesh;
  private readonly clock = new THREE.Clock();
  private readonly raycaster = new THREE.Raycaster();
  private readonly resizer: ResizeObserver;
  private readonly floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly scratch = new THREE.Vector3();

  private alive = true;
  private frame = 0;
  private time = 0;
  private width = 1;
  private height = 1;
  private fit = 1;

  // 镜头
  private yaw = 0;
  private yawGoal = 0;
  private zoom = VIEW.distance;
  private distance = VIEW.distance + 6;
  private readonly look = new THREE.Vector3();
  private shot: { point: THREE.Vector3; distance: number } | null = null;

  // 走路
  private readonly held = new Set<string>();
  private walkTarget: THREE.Vector3 | null = null;
  private pending: Thing | null = null;
  private closest = Infinity;
  private stuckFor = 0;
  private jumpSpeed = 0;
  private walked = 0;
  /** 摄像头看到的踏步快慢：每秒几步 */
  private pace = 0;
  private readonly unlisten: () => void;
  /** 故事里主角正在自己走向某个位置；走到了就调用它 */
  private strolling: (() => void) | null = null;
  /** 故事进行时家人站成什么队形；null 是排成一串跟着走 */
  private formation: Formation | null = null;
  private readonly followers: Array<{ id: 'jenny' | 'dad'; ahead: ActorId; gap: number; room: number }> = [
    { id: 'jenny', ahead: 'jim', gap: 1.15, room: 0.95 },
    { id: 'dad', ahead: 'jenny', gap: 1.4, room: 1.25 },
  ];

  // 点击和拖动
  private drag: { x: number; y: number; yaw: number; moved: boolean } | null = null;

  // 标签
  private bubble: Label | null = null;
  private bubbleTicket = 0;
  private beacon: Label | null = null;
  private readonly marks = new Map<string, Label>();
  private tag: Label | null = null;
  private tagged: Thing | null = null;
  private near: Thing | null = null;
  private flashing: Thing | null = null;
  private flashUntil = 0;
  private retag = false;

  constructor(
    private readonly mount: HTMLElement,
    layer: HTMLElement,
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(this.renderer.domElement);

    this.light();
    this.town = buildTown(this.scene);
    this.labels = new Labels(layer, this.camera);
    this.populate();

    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.26, 0.38, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#f2766b', transparent: true, opacity: 0.85, depthWrite: false }),
    );
    this.ring.position.y = 0.03;
    this.ring.visible = false;
    this.scene.add(this.ring, this.confetti.mesh);

    this.director = new Director(this);
    controls.answer = (option) => this.director.answer(option);
    controls.hint = () => this.director.hint();
    controls.replay = () => this.director.replay();
    this.unlisten = listen({
      action: (action) => this.director.perform(action),
      pace: (stepsPerSecond) => {
        this.pace = stepsPerSecond;
      },
    });

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerCancel);
    canvas.addEventListener('wheel', this.onWheel, { passive: true });
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.resizer = new ResizeObserver(() => this.resize());
    this.resizer.observe(mount);
    this.resize();

    this.look.copy(this.player.root.position).setY(VIEW.lookAt);
    if (import.meta.env.DEV) (window as unknown as { game?: Game }).game = this;
    this.frame = requestAnimationFrame(this.tick);
    void this.load();
  }

  get player(): Sticker {
    return this.actors.jim;
  }

  thing(id: string): Thing {
    const thing = this.things.get(id);
    if (!thing) throw new Error(`小镇里没有 ${id}`);
    return thing;
  }

  dispose(): void {
    this.alive = false;
    cancelAnimationFrame(this.frame);
    this.director.dispose();
    this.unlisten();
    releaseControls();
    hush();
    this.tweens.clear();
    this.labels.clear();
    this.resizer.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.scene.traverse((child) => {
      if (child instanceof THREE.Mesh) child.geometry.dispose();
    });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }

  // ------------------------------------------------------------ 搭场景

  private light(): void {
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#f1d9a8', 1.9));
    const sun = new THREE.DirectionalLight('#fff4dc', 1.7);
    sun.position.set(11, 20, 13);
    sun.target.position.set(2, 0, -1);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -24;
    sun.shadow.camera.right = 24;
    sun.shadow.camera.top = 22;
    sun.shadow.camera.bottom = -22;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 70;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 5;
    this.scene.add(sun, sun.target);
  }

  /** 把人和可以点的东西都放进小镇 */
  private populate(): void {
    const stand = (id: ActorId, position: THREE.Vector3, shadow = true) => {
      const actor = new Sticker(CAST[id].height, { shadow });
      actor.root.position.copy(position);
      this.scene.add(actor.root);
      this.stickers.push(actor);
      this.actors[id] = actor;
      const thing = this.register(id, actor.body, episode.cast[id].name, CAST[id].zh, 0, CAST[id].reach);
      thing.actor = actor;
      thing.anchor = (out) => actor.top(out);
      return thing;
    };
    const { start } = PLACE;
    stand('jim', start);
    stand('jenny', new THREE.Vector3(start.x - 1.2, 0, start.z + 0.2)).quiet = true;
    stand('dad', new THREE.Vector3(start.x - 2.6, 0, start.z + 0.1)).quiet = true;
    stand('mum', PLACE.mum);
    stand('keeper', PLACE.keeper, false);
    this.things.get('jim')!.quiet = true;

    this.scene.add(this.basket.root);
    this.stickers.push(this.basket);
    this.register('basket', this.basket.body, 'a basket', '篮子', 0.75, 3).quiet = true;

    const { crates, stallBox, homeBox, watermelon } = this.town;
    this.register('crate-bananas', crates.bananas, 'bananas', '香蕉', 0.85, 2.7);
    this.register('crate-green', crates.green, 'green apples', '青苹果', 0.85, 2.7);
    this.register('crate-yellow', crates.yellow, 'yellow apples', '黄苹果', 0.85, 2.3);
    this.register('crate-red', crates.red, 'red apples', '红苹果', 0.85, 2.3);
    this.register('crate-oranges', crates.oranges, 'oranges', '橙子', 0.85, 2.3);
    this.register('box', stallBox.group, 'a blue box', '蓝盒子', 0.8, 2.7);
    this.register('watermelon', watermelon, 'a watermelon', '西瓜', 0.6, 2.3);
    this.register('home-box', homeBox.group, 'a blue box', '蓝盒子', 0.8, 2.3);
    for (const item of this.town.scenery) {
      this.register(item.id, item.object, item.en, item.zh, item.top, item.reach);
    }
  }

  register(id: string, object: THREE.Object3D, en: string, zh: string, top: number, reach: number): Thing {
    const fixed = object.userData.labelAt as THREE.Vector3 | undefined;
    const thing: Thing = {
      id,
      object,
      en,
      zh,
      reach,
      enabled: true,
      quiet: false,
      anchor: (out) => {
        if (fixed) return out.copy(fixed);
        object.getWorldPosition(out);
        out.y += top;
        return out;
      },
    };
    object.traverse((child) => {
      child.userData.thing = thing;
    });
    this.things.set(id, thing);
    return thing;
  }

  private async load(): Promise<void> {
    const arts = (Object.keys(CAST) as ActorId[]).map((id) => this.actors[id].setArt(artUrl(CAST[id].art)));
    await Promise.all([...arts, this.basket.setArt(artUrl('basket'))]);
    if (!this.alive) return;
    useWorld.setState({ loading: false });
    this.director.start();
  }

  // ------------------------------------------------------------ 每一帧

  private tick = (): void => {
    this.frame = requestAnimationFrame(this.tick);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.time += dt;

    this.tweens.update(dt);
    this.movePlayer(dt);
    this.moveFollowers(dt);
    this.moveCamera(dt);
    for (const sticker of this.stickers) sticker.update(dt, this.yaw);
    this.town.animate(this.time);
    this.confetti.update(dt);
    this.director.update(this.time);
    this.updateTag();
    if (this.ring.visible) {
      this.ring.scale.setScalar(1 + Math.sin(this.time * 7) * 0.14);
    }
    this.labels.update(this.width, this.height, this.fit);
    this.renderer.render(this.scene, this.camera);
  };

  private resize(): void {
    this.width = Math.max(this.mount.clientWidth, 1);
    this.height = Math.max(this.mount.clientHeight, 1);
    this.fit = Math.min(this.width / DESIGN.width, this.height / DESIGN.height);
    this.renderer.setSize(this.width, this.height);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
  }

  // ------------------------------------------------------------ 走路

  private movePlayer(dt: number): void {
    const actor = this.player;
    const position = actor.root.position;
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    let dx = 0;
    let dz = 0;
    let speed = WALK_SPEED;

    if (!this.locked || this.strolling) {
      const across = Number(this.held.has('right')) - Number(this.held.has('left'));
      const toward = Number(this.held.has('down')) - Number(this.held.has('up'));
      if (!this.strolling && (across || toward)) {
        // 方向键是相对镜头的：上 = 往画面里面走
        this.stopWalking();
        const length = Math.hypot(across, toward);
        dx = (across * cos + toward * sin) / length;
        dz = (-across * sin + toward * cos) / length;
      } else if (this.walkTarget) {
        const tx = this.walkTarget.x - position.x;
        const tz = this.walkTarget.z - position.z;
        const left = Math.hypot(tx, tz);
        const close = this.pending ? Math.max(this.pending.reach - 0.3, 0.3) : 0.12;
        if (left < this.closest - 0.04) {
          this.closest = left;
          this.stuckFor = 0;
        } else {
          this.stuckFor += dt;
        }
        if (left <= close || this.stuckFor > STUCK_AFTER) {
          this.arrive();
        } else {
          dx = tx / left;
          dz = tz / left;
        }
      } else if (this.pace > 0) {
        // 对着摄像头原地踏步：朝故事的下一个地点走，踏得快走得快
        const goal = this.director.destination();
        const tx = goal ? goal.x - position.x : 0;
        const tz = goal ? goal.z - position.z : 0;
        const left = Math.hypot(tx, tz);
        if (left > 0.3) {
          dx = tx / left;
          dz = tz / left;
          speed *= Math.min(Math.max(this.pace / BRISK_PACE, SLOWEST_MARCH), 1);
        }
      }
    }

    actor.moving = dx !== 0 || dz !== 0;
    if (actor.moving) {
      const step = speed * dt;
      position.x += dx * step;
      position.z += dz * step;
      this.collide(position, BODY);
      this.face(actor, dx, dz);
      this.walked += step;
      if (this.walked > HELP_UNTIL_WALKED && useWorld.getState().help) {
        useWorld.setState({ help: false });
      }
    }

    if (this.jumpSpeed !== 0) {
      this.jumpSpeed -= GRAVITY * dt;
      actor.lift += this.jumpSpeed * dt;
      if (actor.lift <= 0) {
        actor.lift = 0;
        this.jumpSpeed = 0;
      }
    }
  }

  private arrive(): void {
    const thing = this.pending;
    this.stopWalking();
    if (thing && this.distanceTo(thing) <= thing.reach + 1) this.director.interact(thing);
  }

  private stopWalking(): void {
    this.walkTarget = null;
    this.pending = null;
    this.ring.visible = false;
    this.strolling?.();
    this.strolling = null;
  }

  /** 故事里让主角自己走到一个位置（比如走到柜台前站好），走到了再继续 */
  stroll(point: THREE.Vector3): Promise<void> {
    this.stopWalking();
    return new Promise((resolve) => {
      this.walkTo(point, null);
      this.ring.visible = false;
      this.strolling = resolve;
    });
  }

  private walkTo(point: THREE.Vector3, thing: Thing | null): void {
    this.walkTarget = point.clone().setY(0);
    this.pending = thing;
    this.closest = Infinity;
    this.stuckFor = 0;
    this.ring.visible = !thing;
    this.ring.position.set(point.x, 0.03, point.z);
  }

  jump(): void {
    if (this.locked || this.jumpSpeed !== 0) return;
    this.jumpSpeed = JUMP_SPEED;
    sfx.jump();
    void this.later(0.14).then(() => this.actors.jenny.hop());
    void this.later(0.28).then(() => this.actors.dad.hop());
  }

  /** 家人排成一串跟着主角；故事进行时在主角两边站好 */
  private moveFollowers(dt: number): void {
    const lead = this.player.root.position;
    const slots = this.formation && SLOTS[this.formation];
    for (const follower of this.followers) {
      const actor = this.actors[follower.id];
      const position = actor.root.position;
      const ahead = this.actors[follower.ahead].root.position;
      const tx = (slots ? lead.x + slots[follower.id].x : ahead.x) - position.x;
      const tz = (slots ? lead.z + slots[follower.id].y : ahead.z) - position.z;
      const left = Math.hypot(tx, tz);
      const speed = Math.min((left - (slots ? 0.06 : follower.gap)) * 5, WALK_SPEED * 1.2);
      actor.moving = speed > 0.3;
      if (actor.moving) {
        position.x += (tx / left) * speed * dt;
        position.z += (tz / left) * speed * dt;
        this.face(actor, tx / left, tz / left);
      }
      if (!slots) {
        // 主角掉头往回走时，家人往旁边让一让，不叠在一起
        for (const other of [this.actors.jim, this.actors[follower.ahead]]) {
          const dx = position.x - other.root.position.x;
          const dz = position.z - other.root.position.z;
          const apart = Math.hypot(dx, dz);
          if (apart >= follower.room) continue;
          const push = Math.min((follower.room - apart) * 6 * dt, follower.room - apart);
          const sideways = apart < 0.05;
          position.x += (sideways ? 1 : dx / apart) * push;
          position.z += (sideways ? 0 : dz / apart) * push;
        }
      }
      this.collide(position, BODY * 0.7);
    }

    // 篮子提在爸爸手边
    const dad = this.actors.dad;
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    this.basket.root.position.set(
      dad.root.position.x + cos * 0.82 + sin * 0.1,
      0,
      dad.root.position.z - sin * 0.82 + cos * 0.1,
    );
    this.basket.moving = dad.moving;
  }

  /** 朝屏幕的左边走就把贴纸翻过来 */
  private face(actor: Sticker, dx: number, dz: number): void {
    const across = dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw);
    if (Math.abs(across) > 0.2) actor.facing = across > 0 ? 1 : -1;
  }

  /** 把一个人从障碍物里推出来，并留在走路的范围内 */
  private collide(position: THREE.Vector3, radius: number): void {
    for (const circle of this.town.circles) {
      const dx = position.x - circle.x;
      const dz = position.z - circle.z;
      const distance = Math.hypot(dx, dz);
      const least = circle.r + radius;
      if (distance >= least) continue;
      if (distance < 1e-4) {
        position.z += least;
      } else {
        position.x = circle.x + (dx / distance) * least;
        position.z = circle.z + (dz / distance) * least;
      }
    }
    for (const rect of this.town.rects) {
      const west = position.x - (rect.x0 - radius);
      const east = rect.x1 + radius - position.x;
      const north = position.z - (rect.z0 - radius);
      const south = rect.z1 + radius - position.z;
      if (west <= 0 || east <= 0 || north <= 0 || south <= 0) continue;
      const nearest = Math.min(west, east, north, south);
      if (nearest === south) position.z = rect.z1 + radius;
      else if (nearest === north) position.z = rect.z0 - radius;
      else if (nearest === west) position.x = rect.x0 - radius;
      else position.x = rect.x1 + radius;
    }
    position.x = Math.min(Math.max(position.x, BOUNDS.x0), BOUNDS.x1);
    position.z = Math.min(Math.max(position.z, BOUNDS.z0), BOUNDS.z1);
  }

  private distanceTo(thing: Thing): number {
    const spot = thing.actor ? thing.actor.root.position : thing.object.getWorldPosition(this.scratch);
    const position = this.player.root.position;
    return Math.hypot(spot.x - position.x, spot.z - position.z);
  }

  // ------------------------------------------------------------ 镜头

  private moveCamera(dt: number): void {
    const position = this.player.root.position;
    const goal = this.shot?.point ?? this.scratch.set(position.x, VIEW.lookAt, position.z);
    this.look.lerp(goal, 1 - Math.exp(-dt * 4));
    // 屏幕比 16:9 窄（比如 4:3 的白板）时把镜头拉远，左右能看到的范围保持不变
    const widen = Math.min(Math.max(1, DESIGN.width / DESIGN.height / this.camera.aspect), MOST_WIDEN);
    const wanted = (this.shot?.distance ?? this.zoom) * widen;
    this.distance += (wanted - this.distance) * (1 - Math.exp(-dt * 3));
    this.yaw += (this.yawGoal - this.yaw) * (1 - Math.exp(-dt * 8));

    const flat = Math.cos(VIEW.pitch) * this.distance;
    this.camera.position.set(
      this.look.x + Math.sin(this.yaw) * flat,
      this.look.y + Math.sin(VIEW.pitch) * this.distance,
      this.look.z + Math.cos(this.yaw) * flat,
    );
    this.camera.lookAt(this.look);
  }

  /** 故事里让镜头看向某个地方；传 null 回到跟着主角 */
  focusOn(point: THREE.Vector3 | null, distance = VIEW.distance): void {
    this.shot = point ? { point, distance } : null;
    if (point) this.yawGoal = 0;
  }

  // ------------------------------------------------------------ 点击、拖动、键盘

  private onPointerDown = (event: PointerEvent): void => {
    this.renderer.domElement.setPointerCapture(event.pointerId);
    this.drag = { x: event.clientX, y: event.clientY, yaw: this.yawGoal, moved: false };
  };

  private onPointerMove = (event: PointerEvent): void => {
    if (!this.drag) {
      this.renderer.domElement.style.cursor = this.pick(event.clientX, event.clientY) ? 'pointer' : '';
      return;
    }
    const dx = event.clientX - this.drag.x;
    if (Math.abs(dx) > TAP_SLOP || Math.abs(event.clientY - this.drag.y) > TAP_SLOP) {
      this.drag.moved = true;
    }
    if (this.drag.moved) {
      const yaw = this.drag.yaw - dx * DRAG_TURN;
      this.yawGoal = Math.min(Math.max(yaw, -VIEW.widestYaw), VIEW.widestYaw);
    }
  };

  private onPointerUp = (event: PointerEvent): void => {
    const drag = this.drag;
    this.drag = null;
    if (drag && !drag.moved) this.tap(event.clientX, event.clientY);
  };

  private onPointerCancel = (): void => {
    this.drag = null;
  };

  private onWheel = (event: WheelEvent): void => {
    this.zoom = Math.min(Math.max(this.zoom + event.deltaY * 0.01, VIEW.nearest), VIEW.farthest);
  };

  private aim(x: number, y: number): void {
    const bounds = this.renderer.domElement.getBoundingClientRect();
    this.raycaster.setFromCamera(
      new THREE.Vector2(
        ((x - bounds.left) / bounds.width) * 2 - 1,
        -((y - bounds.top) / bounds.height) * 2 + 1,
      ),
      this.camera,
    );
  }

  private pick(x: number, y: number): Thing | null {
    this.aim(x, y);
    const targets: THREE.Object3D[] = [];
    for (const thing of this.things.values()) {
      if (thing.enabled) targets.push(thing.object);
    }
    const hit = this.raycaster.intersectObjects(targets, true)[0];
    return (hit?.object.userData.thing as Thing | undefined) ?? null;
  }

  private tap(x: number, y: number): void {
    const thing = this.pick(x, y);
    if (thing) {
      this.reach(thing);
      return;
    }
    if (this.locked) return;
    const point = this.raycaster.ray.intersectPlane(this.floor, new THREE.Vector3());
    if (!point) return;
    point.x = Math.min(Math.max(point.x, BOUNDS.x0), BOUNDS.x1);
    point.z = Math.min(Math.max(point.z, BOUNDS.z0), BOUNDS.z1);
    this.walkTo(point, null);
  }

  /** 点了一样东西：够得着就直接互动，够不着先走过去 */
  private reach(thing: Thing): void {
    if (this.director.busy || this.distanceTo(thing) <= thing.reach || this.director.handy(thing)) {
      this.director.interact(thing);
    } else if (!this.locked) {
      const spot = thing.actor ? thing.actor.root.position : thing.object.getWorldPosition(new THREE.Vector3());
      this.walkTo(spot, thing);
    }
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.target instanceof HTMLInputElement || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const direction = MOVE_KEYS[key];
    if (direction) {
      this.held.add(direction);
      event.preventDefault();
      return;
    }
    if (event.repeat) return;
    if (key >= '1' && key <= '9') {
      controls.answer(Number(key) - 1);
      return;
    }
    const actions: Record<string, () => void> = {
      ' ': () => this.jump(),
      e: () => this.near && this.reach(this.near),
      Enter: () => this.near && this.reach(this.near),
      r: () => this.director.replay(),
      h: () => this.director.hint(),
      z: () => useStory.getState().toggleZh(),
      f: toggleFullscreen,
    };
    const action = actions[key];
    if (action) {
      event.preventDefault();
      action();
    }
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    const direction = MOVE_KEYS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (direction) this.held.delete(direction);
  };

  private onBlur = (): void => {
    this.held.clear();
  };

  // ------------------------------------------------------------ 给 Director 用的

  /** 过这么多秒以后。场景销毁后不会再触发。 */
  later(seconds: number): Promise<void> {
    return this.tweens.run(seconds, () => {});
  }

  lock(locked: boolean): void {
    this.locked = locked;
    if (locked) this.stopWalking();
  }

  /** 家人在主角身边站好；传 null 恢复成一串跟着走 */
  gather(formation: Formation | null): void {
    this.formation = formation;
  }

  basketPoint(out: THREE.Vector3): THREE.Vector3 {
    return out.copy(this.basket.root.position).setY(0.42);
  }

  bumpBasket(): void {
    this.basket.hop();
    sfx.land();
  }

  /** 让一件东西沿抛物线飞到 to() 所在的位置；飞的过程中目的地可以移动 */
  fly(
    object: THREE.Object3D,
    to: Anchor,
    { seconds = 0.7, arc = 1.3, shrink = 1 } = {},
  ): Promise<void> {
    const from = object.position.clone();
    const size = object.scale.x;
    const goal = new THREE.Vector3();
    return this.tweens.run(seconds, (k) => {
      to(goal);
      object.position.lerpVectors(from, goal, k);
      object.position.y += Math.sin(Math.PI * k) * arc;
      object.scale.setScalar(size * (1 + (shrink - 1) * k));
    });
  }

  /** 被点到的东西抖一下 */
  wiggle(thing: Thing): void {
    if (thing.actor) {
      thing.actor.wiggle();
      return;
    }
    const { object } = thing;
    const size = (object.userData.size as number | undefined) ?? object.scale.x;
    object.userData.size = size;
    void this.tweens.run(0.35, (k) => object.scale.setScalar(size * (1 + Math.sin(Math.PI * k) * 0.12)));
  }

  celebrate(point: THREE.Vector3): void {
    this.confetti.burst(point);
  }

  party(): void {
    this.confetti.rain(this.player.root.position);
    for (const id of Object.keys(this.actors) as ActorId[]) this.actors[id].cheering = true;
    void this.later(7).then(() => {
      for (const id of Object.keys(this.actors) as ActorId[]) this.actors[id].cheering = false;
    });
  }

  setArt(id: ActorId, art: string): void {
    void this.actors[id].setArt(artUrl(art));
  }

  showBubble(who: ActorId, en: string, zh: string): void {
    const cast = episode.cast[who];
    this.bubbleTicket += 1;
    this.bubble?.remove();
    this.bubble = this.labels.add(
      'w-bubble',
      `<i class="w-who" style="background:${cast.color}">${escapeHtml(cast.name)}</i>` +
        `<p class="bubble-en">${rich(en)}</p><p class="bubble-zh">${escapeHtml(zh)}</p>`,
      (out) => this.actors[who].top(out, 0.1),
      true,
    );
  }

  hideBubble(afterSeconds = 0): void {
    const ticket = ++this.bubbleTicket;
    void this.later(afterSeconds).then(() => {
      if (ticket !== this.bubbleTicket) return;
      this.bubble?.remove();
      this.bubble = null;
    });
  }

  /** 现在挂着"点我"的东西 */
  marked(): string[] {
    return [...this.marks.keys()];
  }

  /** 在这些东西头上挂"点我" */
  mark(ids: string[]): void {
    for (const [id, label] of this.marks) {
      if (ids.includes(id)) continue;
      label.remove();
      this.marks.delete(id);
    }
    for (const id of ids) {
      if (!this.marks.has(id)) this.marks.set(id, this.labels.add('w-tap', '点我', this.thing(id).anchor));
    }
  }

  /** 远远就能看到的路标：告诉全班该往哪儿走 */
  setBeacon(point: THREE.Vector3 | null, en = '', zh = ''): void {
    this.beacon?.remove();
    this.beacon = point
      ? this.labels.add(
          'w-beacon',
          `<b>${escapeHtml(en)}</b><small>${escapeHtml(zh)}</small>`,
          (out) => out.copy(point),
          true,
        )
      : null;
  }

  /** 数数时从箱子上蹦出来的数字 */
  popNumber(thing: Thing, digit: number, word: string): void {
    const at = thing.anchor(new THREE.Vector3());
    const label = this.labels.add('w-num', `<b>${digit}</b><span>${escapeHtml(word)}</span>`, (out) => out.copy(at));
    void this.later(1.2).then(() => label.remove());
  }

  /** 把一样东西的名字亮出来一会儿 */
  flashTag(thing: Thing): void {
    this.flashing = thing;
    this.flashUntil = this.time + 2;
    this.retag = true;
  }

  /** 走近一样东西，它的英文名字就浮出来 */
  private updateTag(): void {
    let nearest: Thing | null = null;
    if (!this.director.busy && !this.locked) {
      let best = Infinity;
      for (const thing of this.things.values()) {
        // reach 无限大的是远处的房子、彩旗：只能点，不算"走近"
        if (!thing.enabled || thing.quiet || !Number.isFinite(thing.reach)) continue;
        const distance = this.distanceTo(thing);
        if (distance < Math.min(thing.reach, FOCUS_RANGE) && distance < best) {
          best = distance;
          nearest = thing;
        }
      }
    }
    this.near = nearest;

    let wanted = this.time < this.flashUntil ? this.flashing : nearest;
    if (wanted && this.marks.has(wanted.id)) wanted = null;
    if (wanted === this.tagged && !this.retag) return;
    this.retag = false;
    this.tagged = wanted;
    this.tag?.remove();
    this.tag = wanted
      ? this.labels.add(
          'w-tag',
          `<b>${escapeHtml(wanted.en)}</b><small>${escapeHtml(wanted.zh)}</small>`,
          wanted.anchor,
          true,
        )
      : null;
  }
}
