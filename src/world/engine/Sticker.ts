import * as THREE from 'three';
import { canvasTexture } from './kit';

/**
 * 立在 3D 世界里的纸偶：一张始终朝向镜头的贴纸。
 * 走路时一颠一颠、左右摇；说话时原地跳两下。
 */

const loader = new THREE.TextureLoader();
const textures = new Map<string, Promise<THREE.Texture>>();

function loadArt(url: string): Promise<THREE.Texture> {
  let pending = textures.get(url);
  if (!pending) {
    pending = loader.loadAsync(url).then((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      return texture;
    });
    textures.set(url, pending);
  }
  return pending;
}

/** 底边在原点的 1x1 平面，按贴纸的宽高缩放 */
const CARD = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
const DISC = new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2);
let softShadow: THREE.Texture | null = null;

const STRIDE_RATE = 11; // 走路时每秒颠几下（弧度）
const HOP_HEIGHT = 0.3;

export class Sticker {
  /** 脚底的位置。直接放在场景里，所以也是世界坐标。 */
  readonly root = new THREE.Group();
  /** 贴纸朝左还是朝右：1 是原图方向，-1 是镜像 */
  facing = 1;
  moving = false;
  /** 离地多高（跳起来的时候） */
  lift = 0;
  /** 一直蹦蹦跳跳 */
  cheering = false;

  private readonly turn = new THREE.Group();
  private readonly card: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly shadow: THREE.Mesh | null = null;
  private aspect = 0.55;
  private clock = Math.random() * 10;
  private stride = 0;
  private hops = 0;
  private hopClock = 0;
  private wiggleLeft = 0;

  constructor(
    readonly height: number,
    options: { shadow?: boolean } = {},
  ) {
    this.card = new THREE.Mesh(
      CARD,
      new THREE.MeshBasicMaterial({
        transparent: true,
        alphaTest: 0.04,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    this.card.visible = false;
    this.turn.add(this.card);
    this.root.add(this.turn);

    if (options.shadow ?? true) {
      softShadow ??= canvasTexture(64, 64, (ctx) => {
        const gradient = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
        gradient.addColorStop(0, 'rgba(70, 50, 30, 0.55)');
        gradient.addColorStop(1, 'rgba(70, 50, 30, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 64, 64);
      });
      this.shadow = new THREE.Mesh(
        DISC,
        new THREE.MeshBasicMaterial({ map: softShadow, transparent: true, depthWrite: false }),
      );
      this.shadow.position.y = 0.02;
      this.shadow.renderOrder = -1;
      this.root.add(this.shadow);
    }
  }

  get width(): number {
    return this.height * this.aspect;
  }

  /** 点击检测用的那张卡片 */
  get body(): THREE.Object3D {
    return this.card;
  }

  async setArt(url: string): Promise<void> {
    const texture = await loadArt(url);
    const image = texture.image as HTMLImageElement;
    this.aspect = image.width / image.height;
    this.card.material.map = texture;
    this.card.material.needsUpdate = true;
    this.card.visible = true;
  }

  /** 原地跳几下 */
  hop(times = 1): void {
    this.hops = Math.max(this.hops, times);
  }

  wiggle(): void {
    this.wiggleLeft = 0.5;
  }

  /** 头顶上方的位置，用来挂气泡和标签 */
  top(out: THREE.Vector3, gap = 0.12): THREE.Vector3 {
    return out.copy(this.root.position).setY(this.root.position.y + this.height + gap);
  }

  update(dt: number, cameraYaw: number): void {
    this.clock += dt;
    this.turn.rotation.y = cameraYaw;

    let y = this.lift;
    let tilt = Math.sin(this.clock * 1.7) * 0.02;
    let stretch = Math.sin(this.clock * 2.3) * 0.012;

    if (this.moving) {
      this.stride += dt * STRIDE_RATE;
      y += Math.abs(Math.sin(this.stride)) * 0.14;
      tilt = Math.sin(this.stride) * 0.1;
    } else {
      this.stride = 0;
    }

    if (this.hops > 0 || this.cheering) {
      this.hopClock += dt * (this.cheering ? 1.7 : 2.8);
      if (this.hopClock >= 1) {
        this.hopClock -= 1;
        this.hops = Math.max(this.hops - 1, 0);
      }
      if (this.hops > 0 || this.cheering) {
        const arc = Math.sin(Math.PI * this.hopClock);
        y += arc * HOP_HEIGHT;
        stretch += (arc - 0.5) * 0.06;
      } else {
        this.hopClock = 0;
      }
    }

    if (this.wiggleLeft > 0) {
      this.wiggleLeft -= dt;
      tilt += Math.sin(this.wiggleLeft * 38) * 0.14 * (this.wiggleLeft / 0.5);
    }

    this.card.position.y = y;
    this.card.rotation.z = tilt;
    this.card.scale.set(this.facing * this.width * (1 - stretch), this.height * (1 + stretch), 1);
    if (this.shadow) {
      const size = this.width * 0.95 * (1 - Math.min(y, 1.2) * 0.3);
      this.shadow.scale.set(size, 1, size * 0.55);
    }
  }
}
