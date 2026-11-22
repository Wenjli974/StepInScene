import * as THREE from 'three';
import type { PropDef } from '../types';
import { loadArt, type Art } from './assets';
import type { Obstacle, Site } from './scenery';
import { Cutout, type Thing } from './Thing';
import { PALETTE } from './toon';

/** 世界把玩家的操作告诉外面（导演） */
export interface WorldEvents {
  /** 任何一次点按。返回 true 表示这次点按已经被用掉（比如跳过台词），世界不再处理 */
  press(): boolean;
  /** 玩家点了一样东西，并且已经走到它跟前 */
  touch(thing: Thing): void;
}

interface Flyer {
  mesh: THREE.Mesh;
  from: THREE.Vector3;
  to: () => THREE.Vector3;
  size: number;
  aspect: number;
  age: number;
  done?: () => void;
}

interface Speck {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  spin: THREE.Vector3;
  age: number;
  life: number;
  gravity: number;
}

interface Glide {
  thing: Thing;
  from: THREE.Vector3;
  to: THREE.Vector3;
  age: number;
  seconds: number;
  arc: number;
  resolve: () => void;
}

interface Tracked {
  element: HTMLElement;
  anchor: () => THREE.Vector3 | null;
  marginX: number;
  marginTop: number;
}

const PITCH = THREE.MathUtils.degToRad(17);
const CAMERA_DISTANCE = 19;
const LOOK_HEIGHT = 1.9;
const WALK_SPEED = 6.4;
const HERO_RADIUS = 0.55;
/** 离东西这么近就算"走到跟前" */
const REACH = 3.3;
const FOLLOW_GAP = 1.9;
const TAP_SLOP = 12;
const FLY_TIME = 0.75;
const BOUNDS = { x0: -27, x1: 27, z0: -12, z1: 9.5 };
const ZOOM_RANGE: [number, number] = [0.62, 1.35];

const SPECK_GEOMETRY = new THREE.PlaneGeometry(0.17, 0.24);
const FLYER_GEOMETRY = new THREE.PlaneGeometry(1, 1);

export class World implements Site {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(48, 1, 0.5, 600);
  readonly things = new Map<string, Thing>();
  events: WorldEvents = { press: () => false, touch: () => undefined };

  /** 镜头模式：tour 是封面上的慢慢巡游，follow 是跟着主角 */
  mode: 'tour' | 'follow' = 'tour';
  /** 为 true 时不能走动、不能点东西（对话和选择题进行中） */
  locked = false;
  /** 虚拟摇杆的方向，x 向右、z 向下，长度不超过 1 */
  stick = { x: 0, z: 0 };

  private readonly renderer: THREE.WebGLRenderer;
  private readonly sun: THREE.DirectionalLight;
  private readonly raycaster = new THREE.Raycaster();
  private readonly tickers: Array<(time: number, dt: number) => void> = [];
  private readonly obstacles: Obstacle[] = [];
  private readonly tracked = new Set<Tracked>();
  private readonly flyers: Flyer[] = [];
  private readonly specks: Speck[] = [];
  private readonly glides: Glide[] = [];
  private readonly markers: THREE.Group[] = [];
  private marked: Thing[] = [];
  private readonly ripple: THREE.Mesh;
  private rippleAge = 1;

  private hero!: Cutout;
  private followers: Cutout[] = [];
  private carried: { item: Cutout; by: Cutout } | null = null;
  private trail: THREE.Vector3[] = [];
  private goal: { x: number; z: number; arrive?: () => void; stuck: number } | null = null;

  private readonly focus = new THREE.Vector3(8, 0, -1);
  private zoom = 1.25;
  private userZoom = 1;
  private attention: Thing | null = null;

  private readonly keys = new Set<string>();
  private pressAt: { x: number; y: number; id: number } | null = null;
  private frame = 0;
  private time = 0;
  private lastStamp = 0;
  private width = 1;
  private height = 1;
  private disposed = false;
  private readonly cleanups: Array<() => void> = [];

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly arts: Map<string, Art>,
    renderer: THREE.WebGLRenderer,
  ) {
    this.renderer = renderer;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene.add(new THREE.HemisphereLight('#fffaf0', '#f3e2bd', 2.3));
    this.sun = new THREE.DirectionalLight('#fff4dc', 2.5);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.03;
    const shade = this.sun.shadow.camera;
    shade.left = -30;
    shade.right = 30;
    shade.top = 24;
    shade.bottom = -24;
    shade.near = 1;
    shade.far = 80;
    this.scene.add(this.sun, this.sun.target);

    this.ripple = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.56, 40),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }),
    );
    this.ripple.rotation.x = -Math.PI / 2;
    this.ripple.position.y = 0.07;
    this.ripple.visible = false;
    this.scene.add(this.ripple);

    this.listen();
    this.resize();
    this.frame = requestAnimationFrame(this.loop);
  }

  static async create(canvas: HTMLCanvasElement, artUrl: string, artNames: string[]): Promise<World> {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const [arts] = await Promise.all([
      loadArt(artUrl, artNames, renderer.capabilities.getMaxAnisotropy()),
      // 招牌和路牌上的字是画在贴图里的，要等字体就绪
      document.fonts.load('600 80px Fredoka').catch(() => undefined),
    ]);
    return new World(canvas, arts, renderer);
  }

  // ---------------------------------------------------------------- 搭建

  add<T extends Thing>(thing: T): T {
    this.things.set(thing.id, thing);
    this.scene.add(thing.root);
    return thing;
  }

  block(obstacle: Obstacle): void {
    this.obstacles.push(obstacle);
  }

  tick(update: (time: number, dt: number) => void): void {
    this.tickers.push(update);
  }

  art(name: string): Art {
    const art = this.arts.get(name);
    if (!art) throw new Error(`没有加载贴纸: ${name}`);
    return art;
  }

  addCutout(def: PropDef): Cutout {
    const cutout = this.add(new Cutout(def.id, this.art(def.art), def.h));
    cutout.word = def.word;
    cutout.position.set(...def.at);
    cutout.root.visible = !def.hidden;
    return cutout;
  }

  thing(id: string): Thing {
    const thing = this.things.get(id);
    if (!thing) throw new Error(`世界里没有这样东西: ${id}`);
    return thing;
  }

  cutout(id: string): Cutout {
    const thing = this.thing(id);
    if (!(thing instanceof Cutout)) throw new Error(`${id} 不是贴纸`);
    return thing;
  }

  /** 谁是主角、谁跟在后面、谁提着篮子 */
  setParty(hero: Cutout, followers: Cutout[], carried: { item: Cutout; by: Cutout } | null): void {
    this.hero = hero;
    this.followers = followers;
    this.carried = carried;
    this.goal = null;
    // 让跟随的人一开始就站在各自的位置上，不会突然挪动
    this.trail = followers.map((follower) => follower.position.clone());
    if (carried) this.carry(1);
  }

  get player(): Cutout {
    return this.hero;
  }

  // ---------------------------------------------------------------- 给导演用的动作

  /** 对话时镜头照顾到说话的人 */
  attend(thing: Thing | null): void {
    this.attention = thing;
  }

  /** 在这些东西头上放跳动的箭头 */
  mark(ids: string[]): void {
    this.marked = ids.map((id) => this.thing(id));
    while (this.markers.length < this.marked.length) {
      const marker = createMarker();
      this.markers.push(marker);
      this.scene.add(marker);
    }
    this.markers.forEach((marker, index) => {
      marker.visible = index < this.marked.length;
    });
  }

  distanceToHero(thing: Thing): number {
    return Math.hypot(thing.position.x - this.hero.position.x, thing.position.z - this.hero.position.z);
  }

  /** 东西顶上的位置，气泡和标签跟着它 */
  above(thing: Thing, extra = 0.25): THREE.Vector3 {
    return new THREE.Vector3(thing.position.x, thing.position.y + thing.top + extra, thing.position.z);
  }

  /** 篮子口的位置，买到的水果飞到这里 */
  basketMouth(): THREE.Vector3 {
    const basket = this.carried?.item ?? this.hero;
    return new THREE.Vector3(basket.position.x, basket.position.y + 0.75, basket.position.z + 0.05);
  }

  /** 一张贴纸从 from 沿抛物线飞到 to */
  fly(artName: string, from: THREE.Vector3, to: () => THREE.Vector3, size: number, done?: () => void): void {
    const art = this.art(artName);
    const mesh = new THREE.Mesh(
      FLYER_GEOMETRY,
      new THREE.MeshBasicMaterial({ map: art.texture, alphaTest: 0.5, side: THREE.DoubleSide }),
    );
    mesh.renderOrder = 5;
    this.scene.add(mesh);
    this.flyers.push({ mesh, from: from.clone(), to, size, aspect: art.aspect, age: 0, done });
  }

  /** 把一样东西平滑地挪到新位置；arc 大于 0 时沿弧线跳过去 */
  glide(thing: Thing, to: [number, number, number], seconds: number, arc = 0): Promise<void> {
    return new Promise((resolve) => {
      this.glides.push({
        thing,
        from: thing.position.clone(),
        to: new THREE.Vector3(...to),
        age: 0,
        seconds,
        arc,
        resolve,
      });
    });
  }

  /** 撒一把彩色纸片 */
  burst(at: THREE.Vector3, colors: string[], count: number, power: number, gravity = 9): void {
    for (let i = 0; i < count; i += 1) {
      const mesh = new THREE.Mesh(
        SPECK_GEOMETRY,
        new THREE.MeshBasicMaterial({
          color: colors[Math.floor(Math.random() * colors.length)],
          side: THREE.DoubleSide,
        }),
      );
      mesh.position.copy(at);
      const angle = Math.random() * Math.PI * 2;
      const spread = Math.random() * power * 0.55;
      this.scene.add(mesh);
      this.specks.push({
        mesh,
        velocity: new THREE.Vector3(
          Math.cos(angle) * spread,
          power * (0.5 + Math.random() * 0.6),
          Math.sin(angle) * spread * 0.6,
        ),
        spin: new THREE.Vector3(Math.random() * 9, Math.random() * 9, Math.random() * 9),
        age: 0,
        life: 1.3 + Math.random() * 1.1,
        gravity,
      });
    }
  }

  /** 让一个界面元素跟着世界里的一个点走 */
  track(
    element: HTMLElement,
    anchor: () => THREE.Vector3 | null,
    margin: { x?: number; top?: number } = {},
  ): () => void {
    const entry: Tracked = { element, anchor, marginX: margin.x ?? 0, marginTop: margin.top ?? 0 };
    this.tracked.add(entry);
    this.place(entry);
    return () => {
      this.tracked.delete(entry);
    };
  }

  /** 主角走到 (x, z)，到了以后调用 arrive */
  walkTo(x: number, z: number, arrive?: () => void): void {
    this.goal = { x, z, arrive, stuck: 0 };
  }

  stop(): void {
    this.goal = null;
  }

  /** 把主角一行人直接放到某个位置 */
  teleport(hero: [number, number], followers: Array<[number, number]>): void {
    this.hero.position.set(hero[0], 0, hero[1]);
    this.followers.forEach((follower, index) => {
      const spot = followers[index];
      if (spot) follower.position.set(spot[0], 0, spot[1]);
    });
    this.trail = this.followers.map((follower) => follower.position.clone());
    this.goal = null;
    if (this.carried) this.carry(1);
  }

  setZoom(zoom: number): void {
    this.userZoom = THREE.MathUtils.clamp(zoom, ...ZOOM_RANGE);
  }

  /** 这个点在画面上的像素位置；看不见时返回 null */
  toScreen(point: THREE.Vector3): { x: number; y: number } | null {
    const projected = point.clone().project(this.camera);
    if (projected.z > 1) return null;
    return {
      x: (projected.x * 0.5 + 0.5) * this.width,
      y: (-projected.y * 0.5 + 0.5) * this.height,
    };
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.cleanups.forEach((cleanup) => cleanup());
    this.renderer.dispose();
  }

  // ---------------------------------------------------------------- 操作

  private listen(): void {
    const on = <K extends keyof WindowEventMap>(
      target: Window | HTMLElement,
      type: K,
      handler: (event: WindowEventMap[K]) => void,
      options?: AddEventListenerOptions,
    ) => {
      target.addEventListener(type, handler as EventListener, options);
      this.cleanups.push(() => target.removeEventListener(type, handler as EventListener, options));
    };

    on(window, 'resize', () => this.resize());
    on(window, 'keydown', (event) => {
      if (event.target instanceof HTMLInputElement || event.ctrlKey || event.metaKey || event.altKey) return;
      if (MOVE_KEYS[event.key.toLowerCase()]) {
        this.keys.add(event.key.toLowerCase());
        event.preventDefault();
      }
    });
    on(window, 'keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    on(window, 'blur', () => this.keys.clear());

    on(this.canvas, 'pointerdown', (event) => {
      this.pressAt = { x: event.clientX, y: event.clientY, id: event.pointerId };
    });
    on(this.canvas, 'pointerup', (event) => {
      const press = this.pressAt;
      this.pressAt = null;
      if (!press || press.id !== event.pointerId) return;
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > TAP_SLOP) return;
      this.tap(event.clientX, event.clientY);
    });
    on(
      this.canvas,
      'wheel',
      (event) => {
        event.preventDefault();
        this.setZoom(this.userZoom * (event.deltaY > 0 ? 1.08 : 0.925));
      },
      { passive: false },
    );
  }

  private tap(clientX: number, clientY: number): void {
    if (this.events.press() || this.locked) return;
    const bounds = this.canvas.getBoundingClientRect();
    const pointer = new THREE.Vector2(
      ((clientX - bounds.left) / bounds.width) * 2 - 1,
      -((clientY - bounds.top) / bounds.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(pointer, this.camera);

    const thing = this.pick();
    if (thing) {
      this.approach(thing);
      return;
    }
    if (this.mode !== 'follow') return;
    const ground = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(GROUND, ground)) {
      const x = THREE.MathUtils.clamp(ground.x, BOUNDS.x0, BOUNDS.x1);
      const z = THREE.MathUtils.clamp(ground.z, BOUNDS.z0, BOUNDS.z1);
      this.walkTo(x, z);
      this.ripple.position.set(x, 0.07, z);
      this.ripple.visible = true;
      this.rippleAge = 0;
    }
  }

  /** 射线碰到的第一样看得见、而且真的点在图案上的东西 */
  private pick(): Thing | null {
    const roots = [...this.things.values()].filter((thing) => thing.shown).map((thing) => thing.root);
    for (const intersection of this.raycaster.intersectObjects(roots, true)) {
      let node: THREE.Object3D | null = intersection.object;
      while (node && !node.userData.thing) node = node.parent;
      const thing = node ? this.things.get(node.userData.thing as string) : undefined;
      if (thing && thing.hit(intersection)) return thing;
    }
    return null;
  }

  /** 走到东西跟前再碰它；够得着或者太远的东西直接碰 */
  private approach(thing: Thing): void {
    const touch = () => {
      const dx = thing.position.x - this.hero.position.x;
      if (Math.abs(dx) > 0.3 && thing !== this.hero) this.hero.facing = dx > 0 ? 1 : -1;
      this.events.touch(thing);
    };
    if (this.mode !== 'follow' || thing.remote || thing === this.hero || this.distanceToHero(thing) < REACH) {
      this.goal = null;
      touch();
      return;
    }
    this.walkTo(thing.position.x + thing.stand[0], thing.position.z + thing.stand[1], touch);
  }

  // ---------------------------------------------------------------- 每一帧

  private readonly loop = (stamp: number): void => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.lastStamp ? (stamp - this.lastStamp) / 1000 : 0.016);
    this.lastStamp = stamp;
    this.time += dt;

    if (this.hero) this.moveParty(dt);
    for (const thing of this.things.values()) thing.update(dt, this.time);
    for (const update of this.tickers) update(this.time, dt);
    this.updateEffects(dt);
    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
    for (const entry of this.tracked) this.place(entry);
  };

  private moveParty(dt: number): void {
    const hero = this.hero;
    const steer = this.steering();
    let dx = 0;
    let dz = 0;

    if (this.mode === 'follow' && !this.locked && (steer.x || steer.z)) {
      this.goal = null;
      dx = steer.x * WALK_SPEED * dt;
      dz = steer.z * WALK_SPEED * dt;
    } else if (this.goal && !this.locked) {
      const toX = this.goal.x - hero.position.x;
      const toZ = this.goal.z - hero.position.z;
      const distance = Math.hypot(toX, toZ);
      const step = WALK_SPEED * dt;
      if (distance <= Math.max(step, 0.12)) {
        this.finishWalk();
      } else {
        dx = (toX / distance) * step;
        dz = (toZ / distance) * step;
      }
    }

    const before = hero.position.clone();
    if (dx || dz) {
      hero.position.x += dx;
      hero.position.z += dz;
      this.pushOut(hero.position);
    }
    const moved = hero.position.distanceTo(before);
    hero.walking = moved > 0.3 * WALK_SPEED * dt && (dx !== 0 || dz !== 0);
    if (Math.abs(dx) > 0.2 * WALK_SPEED * dt) hero.facing = dx > 0 ? 1 : -1;

    // 被挡住走不动：等一小会儿就算到了，免得一直顶着墙
    if (this.goal && (dx || dz)) {
      this.goal.stuck = moved < 0.25 * WALK_SPEED * dt ? this.goal.stuck + dt : 0;
      if (this.goal.stuck > 0.45) this.finishWalk();
    }

    if (moved > 0 && (this.trail.length === 0 || this.trail[0].distanceTo(hero.position) > 0.25)) {
      this.trail.unshift(hero.position.clone());
      this.trail.length = Math.min(this.trail.length, 80);
    }
    this.followers.forEach((follower, index) => {
      const spot = this.behind((index + 1) * FOLLOW_GAP);
      const toX = spot.x - follower.position.x;
      const toZ = spot.z - follower.position.z;
      const distance = Math.hypot(toX, toZ);
      follower.walking = distance > 0.15;
      if (!follower.walking) return;
      const step = Math.min(distance, WALK_SPEED * 1.05 * dt);
      follower.position.x += (toX / distance) * step;
      follower.position.z += (toZ / distance) * step;
      if (Math.abs(toX) > 0.15) follower.facing = toX > 0 ? 1 : -1;
    });
    if (this.carried) this.carry(Math.min(1, dt * 10));
  }

  private finishWalk(): void {
    const arrive = this.goal?.arrive;
    this.goal = null;
    arrive?.();
  }

  private steering(): { x: number; z: number } {
    let x = this.stick.x;
    let z = this.stick.z;
    for (const key of this.keys) {
      const direction = MOVE_KEYS[key];
      if (direction) {
        x += direction[0];
        z += direction[1];
      }
    }
    const length = Math.hypot(x, z);
    return length > 1 ? { x: x / length, z: z / length } : { x, z };
  }

  /** 把一个点推出障碍物，并留在世界边界以内 */
  private pushOut(position: THREE.Vector3): void {
    for (const obstacle of this.obstacles) {
      if (obstacle.kind === 'circle') {
        const dx = position.x - obstacle.x;
        const dz = position.z - obstacle.z;
        const distance = Math.hypot(dx, dz);
        const minimum = obstacle.r + HERO_RADIUS;
        if (distance < minimum && distance > 0.0001) {
          position.x = obstacle.x + (dx / distance) * minimum;
          position.z = obstacle.z + (dz / distance) * minimum;
        }
      } else {
        const x0 = obstacle.x0 - HERO_RADIUS;
        const x1 = obstacle.x1 + HERO_RADIUS;
        const z0 = obstacle.z0 - HERO_RADIUS;
        const z1 = obstacle.z1 + HERO_RADIUS;
        if (position.x > x0 && position.x < x1 && position.z > z0 && position.z < z1) {
          const exits = [position.x - x0, x1 - position.x, position.z - z0, z1 - position.z];
          const nearest = exits.indexOf(Math.min(...exits));
          if (nearest === 0) position.x = x0;
          else if (nearest === 1) position.x = x1;
          else if (nearest === 2) position.z = z0;
          else position.z = z1;
        }
      }
    }
    position.x = THREE.MathUtils.clamp(position.x, BOUNDS.x0, BOUNDS.x1);
    position.z = THREE.MathUtils.clamp(position.z, BOUNDS.z0, BOUNDS.z1);
  }

  /** 沿着主角走过的路往回数 distance 这么远的位置 */
  private behind(distance: number): THREE.Vector3 {
    let from = this.hero.position;
    let remaining = distance;
    for (const point of this.trail) {
      const segment = from.distanceTo(point);
      if (segment >= remaining) return from.clone().lerp(point, remaining / Math.max(segment, 0.0001));
      remaining -= segment;
      from = point;
    }
    return from.clone();
  }

  /** 篮子跟在提着它的人手边 */
  private carry(blend: number): void {
    if (!this.carried) return;
    const { item, by } = this.carried;
    const target = new THREE.Vector3(by.position.x + by.facing * 1.15, 0, by.position.z + 0.12);
    item.position.lerp(target, blend);
    item.walking = by.walking;
  }

  private updateEffects(dt: number): void {
    for (let i = this.glides.length - 1; i >= 0; i -= 1) {
      const glide = this.glides[i];
      glide.age = Math.min(1, glide.age + dt / glide.seconds);
      const eased = glide.age * glide.age * (3 - 2 * glide.age);
      glide.thing.position.lerpVectors(glide.from, glide.to, eased);
      glide.thing.position.y += Math.sin(Math.PI * glide.age) * glide.arc;
      if (glide.age >= 1) {
        this.glides.splice(i, 1);
        glide.resolve();
      }
    }

    for (let i = this.flyers.length - 1; i >= 0; i -= 1) {
      const flyer = this.flyers[i];
      flyer.age += dt / FLY_TIME;
      const t = Math.min(1, flyer.age);
      const eased = t * t * (3 - 2 * t);
      flyer.mesh.position.lerpVectors(flyer.from, flyer.to(), eased);
      flyer.mesh.position.y += Math.sin(Math.PI * t) * 2.2;
      flyer.mesh.rotation.z = eased * Math.PI * 2;
      const size = flyer.size * (1 - 0.45 * eased);
      flyer.mesh.scale.set(size * flyer.aspect, size, 1);
      if (t >= 1) {
        this.scene.remove(flyer.mesh);
        (flyer.mesh.material as THREE.Material).dispose();
        this.flyers.splice(i, 1);
        flyer.done?.();
      }
    }

    for (let i = this.specks.length - 1; i >= 0; i -= 1) {
      const speck = this.specks[i];
      speck.age += dt;
      speck.velocity.y -= speck.gravity * dt;
      speck.velocity.multiplyScalar(1 - dt * 0.9);
      speck.mesh.position.addScaledVector(speck.velocity, dt);
      speck.mesh.rotation.x += speck.spin.x * dt;
      speck.mesh.rotation.y += speck.spin.y * dt;
      speck.mesh.rotation.z += speck.spin.z * dt;
      const fade = Math.min(1, (speck.life - speck.age) / 0.4);
      speck.mesh.scale.setScalar(Math.max(0.001, fade));
      if (speck.age >= speck.life || speck.mesh.position.y < 0) {
        this.scene.remove(speck.mesh);
        (speck.mesh.material as THREE.Material).dispose();
        this.specks.splice(i, 1);
      }
    }

    this.marked.forEach((thing, index) => {
      const marker = this.markers[index];
      marker.visible = thing.shown;
      marker.position.copy(this.above(thing, 0.95 + Math.abs(Math.sin(this.time * 4 + index)) * 0.35));
      marker.rotation.y = this.time * 2.2;
    });

    if (this.rippleAge < 1) {
      this.rippleAge = Math.min(1, this.rippleAge + dt / 0.5);
      this.ripple.scale.setScalar(0.5 + this.rippleAge * 1.4);
      (this.ripple.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - this.rippleAge);
      this.ripple.visible = this.rippleAge < 1;
    }
  }

  private updateCamera(dt: number): void {
    const target = new THREE.Vector3();
    let zoom = this.userZoom;
    if (this.mode === 'tour' || !this.hero) {
      target.set(7 + Math.sin(this.time * 0.16) * 7, 0, -2.2);
      zoom = 1.18 + Math.sin(this.time * 0.11) * 0.06;
    } else {
      target.copy(this.hero.position);
      if (this.attention && this.attention !== this.hero) {
        const gap = this.distanceToHero(this.attention);
        target.lerp(this.attention.position, 0.5);
        zoom *= THREE.MathUtils.clamp(gap / 13, 0.8, 1.3);
      }
    }
    target.y = 0;
    target.x = THREE.MathUtils.clamp(target.x, BOUNDS.x0 + 6, BOUNDS.x1 - 6);

    const ease = 1 - Math.exp(-dt * 3.2);
    this.focus.lerp(target, ease);
    this.zoom += (zoom - this.zoom) * ease;

    // 竖屏时画面窄，把镜头拉远一点
    const narrow = this.camera.aspect < 1.2 ? 1.25 : 1;
    const distance = CAMERA_DISTANCE * this.zoom * narrow;
    this.camera.position.set(
      this.focus.x,
      LOOK_HEIGHT + Math.sin(PITCH) * distance,
      this.focus.z + Math.cos(PITCH) * distance,
    );
    this.camera.lookAt(this.focus.x, LOOK_HEIGHT, this.focus.z);

    this.sun.position.set(this.focus.x - 9, 17, this.focus.z + 11);
    this.sun.target.position.copy(this.focus);
  }

  private place(entry: Tracked): void {
    const anchor = entry.anchor();
    const screen = anchor && this.toScreen(anchor);
    if (!screen) {
      entry.element.style.visibility = 'hidden';
      return;
    }
    const x = THREE.MathUtils.clamp(screen.x, entry.marginX, Math.max(entry.marginX, this.width - entry.marginX));
    const y = Math.max(entry.marginTop, screen.y);
    entry.element.style.visibility = 'visible';
    entry.element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    // 气泡被推回画面里时，小尾巴仍然指向说话的人
    entry.element.style.setProperty('--shift', `${(screen.x - x).toFixed(1)}px`);
  }

  private resize(): void {
    const parent = this.canvas.parentElement;
    this.width = parent?.clientWidth || window.innerWidth;
    this.height = parent?.clientHeight || window.innerHeight;
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.fov = this.camera.aspect < 1 ? 62 : 48;
    this.camera.updateProjectionMatrix();
  }
}

const GROUND = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

const MOVE_KEYS: Record<string, [number, number]> = {
  w: [0, -1],
  arrowup: [0, -1],
  s: [0, 1],
  arrowdown: [0, 1],
  a: [-1, 0],
  arrowleft: [-1, 0],
  d: [1, 0],
  arrowright: [1, 0],
};

function createMarker(): THREE.Group {
  const marker = new THREE.Group();
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.34, 0.62, 4),
    new THREE.MeshBasicMaterial({ color: PALETTE.coral }),
  );
  cone.rotation.x = Math.PI;
  const rim = new THREE.Mesh(
    new THREE.ConeGeometry(0.44, 0.8, 4),
    new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.BackSide }),
  );
  rim.rotation.x = Math.PI;
  rim.position.y = 0.03;
  marker.add(rim, cone);
  marker.visible = false;
  return marker;
}
