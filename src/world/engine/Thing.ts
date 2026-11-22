import * as THREE from 'three';
import type { Bilingual } from '../types';
import type { Art } from './assets';

/** 世界里所有"点一下会有反应"的东西：贴纸、房子、树、气球…… */
export abstract class Thing {
  readonly root = new THREE.Group();
  /** 点它时显示的单词 */
  word?: Bilingual;
  /** 点它时读出的话；没有就读单词 */
  says?: string;
  /** 太远、够不着的东西（云、太阳、远处的房子）：点了不用走过去 */
  remote = false;
  /** 走过去以后站在哪里，相对于它自己的位置 (x, z) */
  stand: [number, number] = [0, 1.9];
  /** 标签和气泡离地多高 */
  top = 2;

  protected hopTime = 1;
  protected hopHeight = 0.5;

  constructor(readonly id: string) {
    this.root.userData.thing = id;
  }

  get position(): THREE.Vector3 {
    return this.root.position;
  }

  get shown(): boolean {
    return this.root.visible;
  }

  /** 被点到时跳一下 */
  hop(height = 0.5): void {
    this.hopTime = 0;
    this.hopHeight = height;
  }

  /** 跳跃进度对应的高度和挤压量 */
  protected hopping(dt: number): { lift: number; squash: number } {
    if (this.hopTime >= 1) return { lift: 0, squash: 0 };
    this.hopTime = Math.min(1, this.hopTime + dt / 0.5);
    const arc = Math.sin(Math.PI * this.hopTime);
    return { lift: arc * this.hopHeight, squash: Math.sin(Math.PI * 2 * this.hopTime) * 0.12 };
  }

  /** 这一下点击是不是真的点在它身上（贴纸要排除透明的边角） */
  hit(_intersection: THREE.Intersection): boolean {
    return true;
  }

  abstract update(dt: number, time: number): void;
}

const PLANE = (() => {
  const geometry = new THREE.PlaneGeometry(1, 1);
  geometry.translate(0, 0.5, 0); // 原点放在底边中点，贴纸从地面"长"出来
  return geometry;
})();

const FLIP_SPEED = 9;
const STEP_RATE = 11;

/** 一张立着的纸片贴纸：人物、水果、箱子 */
export class Cutout extends Thing {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  height: number;
  /** 正在走路：一颠一颠 */
  walking = false;
  /** 正在说话：轻轻弹动 */
  talking = false;
  /** 朝向：1 朝右，-1 朝左。转身时像纸片一样翻过去 */
  facing: 1 | -1 = 1;

  private art: Art;
  private flip = 1;
  private stride = 0;
  private grow = 1;
  private readonly phase = Math.random() * 6;

  constructor(id: string, art: Art, height: number) {
    super(id);
    this.art = art;
    this.height = height;
    this.top = height;
    const material = new THREE.MeshBasicMaterial({
      map: art.texture,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(PLANE, material);
    this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = art.depth;
    this.root.add(this.mesh);
    this.update(0, 0);
  }

  get width(): number {
    return this.height * this.art.aspect;
  }

  get artName(): string {
    return this.art.name;
  }

  setArt(art: Art, height = this.height): void {
    this.art = art;
    this.height = height;
    this.top = height;
    this.mesh.material.map = art.texture;
    this.mesh.customDepthMaterial = art.depth;
  }

  /** 立刻朝向某一边，不播放翻转 */
  face(direction: 1 | -1): void {
    this.facing = direction;
    this.flip = direction;
  }

  /** 从无到有"啵"地冒出来 */
  appear(): void {
    this.root.visible = true;
    this.grow = 0;
  }

  hit(intersection: THREE.Intersection): boolean {
    return !intersection.uv || this.art.opaque(intersection.uv.x, intersection.uv.y);
  }

  update(dt: number, time: number): void {
    this.flip += (this.facing - this.flip) * Math.min(1, dt * FLIP_SPEED);
    this.grow = Math.min(1, this.grow + dt / 0.35);
    // 冒出来时略微过冲再回弹
    const pop = this.grow < 1 ? 1 + 0.25 * Math.sin(Math.PI * this.grow) - (1 - this.grow) : 1;

    let lift = 0;
    let lean = 0;
    let stretch = 1 + Math.sin(time * 2 + this.phase) * 0.012;

    if (this.walking) {
      this.stride += dt * STEP_RATE;
      lift += Math.abs(Math.sin(this.stride)) * 0.16;
      lean += Math.sin(this.stride) * 0.07;
    } else {
      this.stride = 0;
    }
    if (this.talking) stretch += Math.sin(time * 15) * 0.025;

    const jump = this.hopping(dt);
    lift += jump.lift;
    stretch += jump.squash;

    this.mesh.position.y = lift;
    this.mesh.rotation.z = lean;
    this.mesh.scale.set(
      Math.max(0.001, this.width * pop) * this.flip,
      Math.max(0.001, this.height * stretch * pop),
      1,
    );
  }
}

/** 用模型搭出来的东西：树、房子、气球…… */
export class Model extends Thing {
  /** 每帧额外的动作（摇摆、漂浮），由搭建它的代码提供 */
  animate?: (time: number, dt: number) => void;
  /** 模型平时的高度；跳起来时在它上面叠加 */
  baseY = 0;
  /** 整体放大倍数 */
  size = 1;

  constructor(id: string, ...parts: THREE.Object3D[]) {
    super(id);
    this.root.add(...parts);
  }

  update(dt: number, time: number): void {
    const jump = this.hopping(dt);
    const wide = this.size * (1 - jump.squash * 0.5);
    this.root.position.y = this.baseY + jump.lift * 0.6 * this.size;
    this.root.scale.set(wide, this.size * (1 + jump.squash), wide);
    this.animate?.(time, dt);
  }
}
