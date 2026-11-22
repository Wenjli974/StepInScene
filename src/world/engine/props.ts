import * as THREE from 'three';
import { makeFruit, type FruitKind } from './fruit';
import { box, canvasTexture, matte, rng, sheet, solid } from './kit';

/** 小镇里的摆设：箱子、盒子、桌子、树、房子、彩旗。原点都在底部中心。 */

const WOOD = '#e2b77c';
const WOOD_DARK = '#c48f55';
const WOOD_LIGHT = '#efc98d';

export const CRATE = { width: 1, height: 0.42, depth: 0.7 };

/** 木条箱，里面堆满一种水果 */
export function crate(kind: Exclude<FruitKind, 'watermelon' | 'red-grapes' | 'green-grapes'>): THREE.Group {
  const { width, height, depth } = CRATE;
  const group = new THREE.Group();
  group.add(box(width, 0.04, depth, WOOD_DARK, 0, 0.02, 0));
  for (const y of [0.11, 0.31]) {
    for (const side of [-1, 1]) {
      group.add(box(width, 0.14, 0.035, WOOD, 0, y, (side * depth) / 2));
      group.add(box(0.035, 0.14, depth, WOOD, (side * width) / 2, y, 0));
    }
  }
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      group.add(box(0.07, height, 0.07, WOOD_DARK, (x * width) / 2, height / 2, (z * depth) / 2));
    }
  }
  // 垫在水果下面，从木条缝里看进去是水果的颜色而不是空的
  const filler = kind === 'banana' ? '#e9c53f' : kind === 'orange' ? '#e58a25' : '#b98a55';
  group.add(box(width - 0.08, 0.26, depth - 0.08, filler, 0, 0.16, 0));

  const random = rng(kind.length * 31 + kind.charCodeAt(0));
  const pile = new THREE.Group();
  if (kind === 'banana') {
    for (let i = 0; i < 8; i++) {
      const fruit = makeFruit('banana');
      fruit.position.set((random() - 0.5) * 0.22, 0.34 + (i % 2) * 0.075, -0.25 + i * 0.07);
      fruit.rotation.set(-0.5 + random() * 0.3, (random() - 0.5) * 0.45, 0);
      fruit.scale.setScalar(1.25);
      pile.add(fruit);
    }
  } else {
    const layers = [
      { columns: 4, rows: 3, y: 0.3 },
      { columns: 3, rows: 2, y: 0.47 },
    ];
    for (const layer of layers) {
      for (let column = 0; column < layer.columns; column++) {
        for (let row = 0; row < layer.rows; row++) {
          const fruit = makeFruit(kind);
          fruit.position.set(
            ((column + 0.5) / layer.columns - 0.5) * (width - 0.18) + (random() - 0.5) * 0.04,
            layer.y + random() * 0.03,
            ((row + 0.5) / layer.rows - 0.5) * (depth - 0.16) + (random() - 0.5) * 0.04,
          );
          fruit.rotation.set((random() - 0.5) * 0.7, random() * 6, (random() - 0.5) * 0.7);
          pile.add(fruit);
        }
      }
    }
  }
  group.add(pile);
  return solid(group);
}

export interface BlueBox {
  group: THREE.Group;
  /** 绕后沿转动的盖子 */
  lid: THREE.Group;
  /** 盒子里的东西挂在这里 */
  inside: THREE.Group;
}

export const BOX = { width: 0.9, height: 0.5, depth: 0.7 };

export function blueBox(): BlueBox {
  const { width, height, depth } = BOX;
  const BLUE = '#5aa9e6';
  const BLUE_DARK = '#4a95d2';
  const wall = 0.04;
  const group = new THREE.Group();
  group.add(box(width, wall, depth, BLUE_DARK, 0, wall / 2, 0));
  for (const side of [-1, 1]) {
    group.add(box(width, height, wall, BLUE, 0, height / 2, (side * (depth - wall)) / 2));
    group.add(box(wall, height, depth, BLUE, (side * (width - wall)) / 2, height / 2, 0));
  }
  const lid = new THREE.Group();
  lid.position.set(0, height, -depth / 2);
  lid.add(box(width + 0.07, 0.08, depth + 0.07, BLUE_DARK, 0, 0.04, depth / 2));
  const inside = new THREE.Group();
  inside.visible = false;
  group.add(lid, inside);
  return { group: solid(group), lid, inside };
}

export const ROUND_TABLE_TOP = 0.8;

export function roundTable(): THREE.Group {
  const group = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 28), matte(WOOD_LIGHT));
  top.position.y = ROUND_TABLE_TOP - 0.04;
  group.add(top);
  for (let leg = 0; leg < 3; leg++) {
    const angle = (leg / 3) * Math.PI * 2 + 0.5;
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.78, 8), matte(WOOD_DARK));
    mesh.position.set(Math.cos(angle) * 0.38, 0.38, Math.sin(angle) * 0.38);
    mesh.rotation.set(Math.sin(angle) * 0.16, 0, -Math.cos(angle) * 0.16);
    group.add(mesh);
  }
  return solid(group);
}

export const LONG_TABLE = { width: 3.2, depth: 1.1, top: 0.9 };

export function longTable(): THREE.Group {
  const { width, depth, top } = LONG_TABLE;
  const group = new THREE.Group();
  group.add(box(width, 0.1, depth, WOOD_LIGHT, 0, top - 0.05, 0));
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      group.add(box(0.12, top - 0.1, 0.12, WOOD_DARK, x * (width / 2 - 0.16), (top - 0.1) / 2, z * (depth / 2 - 0.14)));
    }
  }
  return solid(group);
}

export function bench(width: number, height = 0.36, depth = 0.9): THREE.Group {
  const group = new THREE.Group();
  group.add(box(width, 0.08, depth, WOOD_LIGHT, 0, height - 0.04, 0));
  group.add(box(width - 0.2, height - 0.08, depth - 0.2, WOOD_DARK, 0, (height - 0.08) / 2, 0));
  return solid(group);
}

/** 圆滚滚的树。返回的 crown 用来做轻轻摇晃的动画。 */
export function tree(seed: number, scale = 1): { group: THREE.Group; crown: THREE.Group } {
  const random = rng(seed);
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.9, 10), matte('#b98a5e'));
  trunk.position.y = 0.95;
  const crown = new THREE.Group();
  crown.position.y = 1.7;
  const greens = ['#a3d46e', '#8fca5f', '#b6de80'];
  const blobs = [
    [0, 1.0, 0, 1.35],
    [-0.85, 0.55, 0.2, 1.0],
    [0.85, 0.6, -0.1, 1.05],
    [0.1, 0.5, 0.75, 0.95],
    [0, 1.75, 0.1, 0.85],
  ];
  blobs.forEach(([x, y, z, radius], index) => {
    const blob = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 14), matte(greens[index % 3]));
    blob.position.set(x, y, z);
    crown.add(blob);
  });
  for (let flower = 0; flower < 7; flower++) {
    const [x, y, z, radius] = blobs[flower % blobs.length];
    const angle = random() * Math.PI * 2;
    const tilt = 0.2 + random() * 0.9;
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), matte('#f7a8b8'));
    bloom.position.set(
      x + Math.cos(angle) * Math.sin(tilt) * radius,
      y + Math.cos(tilt) * radius,
      z + Math.abs(Math.sin(angle)) * Math.sin(tilt) * radius,
    );
    crown.add(bloom);
  }
  group.add(trunk, crown);
  group.scale.setScalar(scale);
  return { group: solid(group), crown };
}

export function bush(seed: number): THREE.Group {
  const random = rng(seed);
  const group = new THREE.Group();
  const greens = ['#9bcf68', '#89c45c', '#aedb7a'];
  for (let i = 0; i < 3; i++) {
    const radius = 0.45 + random() * 0.25;
    const blob = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 10), matte(greens[i]));
    blob.position.set((i - 1) * 0.55, radius * 0.6, (random() - 0.5) * 0.3);
    blob.scale.y = 0.8;
    group.add(blob);
  }
  const petals = ['#f7a8b8', '#fff3c4', '#ffd45e'];
  for (let i = 0; i < 5; i++) {
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), matte(petals[i % 3]));
    bloom.position.set((random() - 0.5) * 1.5, 0.45 + random() * 0.3, 0.35 + random() * 0.2);
    group.add(bloom);
  }
  return solid(group);
}

interface HouseLook {
  width: number;
  depth: number;
  height: number;
  wall: string;
  roof: string;
  door: string;
  /** 门上挂的牌子 */
  plaque?: string;
}

/** 小房子，门朝 +z */
export function house(look: HouseLook): THREE.Group {
  const { width, depth, height } = look;
  const group = new THREE.Group();
  const front = depth / 2;
  group.add(box(width, height, depth, look.wall, 0, height / 2, 0));
  group.add(box(width + 0.1, 0.25, depth + 0.1, '#e8d2a6', 0, 0.125, 0));

  const roofHeight = height * 0.72;
  const side = Math.SQRT2; // 半径为 1 的四棱锥，底边长是根号 2
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1, roofHeight, 4), matte(look.roof));
  roof.rotation.y = Math.PI / 4;
  roof.scale.set((width + 0.9) / side, 1, (depth + 0.9) / side);
  roof.position.y = height + roofHeight / 2;
  group.add(roof);
  group.add(box(0.45, 0.9, 0.45, look.wall, width * 0.24, height + roofHeight * 0.55, -depth * 0.1));

  const door = box(1, 1.5, 0.1, look.door, 0, 0.75, front + 0.03);
  // 门顶的圆拱：一整个圆片，下半截和门板重合
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 24), matte(look.door));
  arch.rotation.x = Math.PI / 2;
  arch.position.set(0, 1.5, front + 0.03);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), matte('#ffd45e'));
  knob.position.set(0.3, 0.8, front + 0.1);
  group.add(door, arch, knob);

  for (const x of [-1, 1]) {
    const cx = x * width * 0.31;
    const cy = height * 0.58;
    group.add(box(0.86, 0.86, 0.08, '#ffffff', cx, cy, front + 0.02));
    group.add(box(0.7, 0.7, 0.1, '#bfe3f5', cx, cy, front + 0.03));
    group.add(box(0.06, 0.7, 0.12, '#ffffff', cx, cy, front + 0.03));
    group.add(box(0.7, 0.06, 0.12, '#ffffff', cx, cy, front + 0.03));
  }

  if (look.plaque) {
    const plaque = signBoard(look.plaque, 1.5, 0.56);
    plaque.position.set(0, 2.42, front + 0.08);
    group.add(plaque);
  }
  return solid(group);
}

/** 写着英文的木牌 */
export function signBoard(text: string, width: number, height: number, ink = '#5b4636'): THREE.Mesh {
  const texture = canvasTexture(512, Math.round((512 * height) / width), (ctx) => {
    const { width: w, height: h } = ctx.canvas;
    ctx.fillStyle = '#fff6df';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = WOOD_DARK;
    ctx.lineWidth = 22;
    ctx.strokeRect(0, 0, w, h);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lines = text.split('\n');
    const size = Math.min((h * 0.72) / lines.length, (w * 1.5) / Math.max(...lines.map((line) => line.length)));
    ctx.font = `600 ${size}px Fredoka, 'ZCOOL KuaiLe', sans-serif`;
    lines.forEach((line, index) => {
      ctx.fillText(line, w / 2, h / 2 + (index - (lines.length - 1) / 2) * size * 1.05);
    });
  });
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.06),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 }),
  );
  return mesh;
}

/** 摊位前面的立牌 */
export function standingSign(text: string): THREE.Group {
  const group = new THREE.Group();
  const board = signBoard(text, 1.3, 1.1, '#d95d52');
  board.position.set(0, 0.85, 0);
  board.rotation.x = -0.16;
  group.add(board);
  for (const x of [-0.55, 0.55]) {
    group.add(box(0.08, 1.5, 0.08, WOOD_DARK, x, 0.72, -0.08));
  }
  return solid(group);
}

const FLAG_COLORS = ['#f2766b', '#ffd45e', '#8fd6b4', '#9fd4f2', '#d7a6e8'];

/** 一串三角彩旗。返回每面旗，用来做飘动的动画。 */
export function bunting(from: THREE.Vector3, to: THREE.Vector3, count: number, sag: number) {
  const group = new THREE.Group();
  const middle = from.clone().lerp(to, 0.5);
  middle.y -= sag * 2;
  const curve = new THREE.QuadraticBezierCurve3(from, middle, to);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.018, 5), matte('#c9a36b')));

  const shape = new THREE.Shape();
  shape.moveTo(-0.2, 0);
  shape.lineTo(0.2, 0);
  shape.lineTo(0, -0.46);
  shape.closePath();
  const triangle = new THREE.ShapeGeometry(shape);
  const span = to.clone().sub(from);
  const yaw = Math.atan2(-span.z, span.x);

  const flags: THREE.Mesh[] = [];
  for (let i = 0; i < count; i++) {
    const flag = new THREE.Mesh(triangle, sheet(FLAG_COLORS[i % FLAG_COLORS.length]));
    flag.position.copy(curve.getPointAt((i + 0.5) / count));
    flag.rotation.y = yaw;
    flag.castShadow = true;
    flags.push(flag);
    group.add(flag);
  }
  return { group, flags };
}

export function cloud(seed: number): THREE.Group {
  const random = rng(seed);
  const group = new THREE.Group();
  const white = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false });
  for (let i = 0; i < 5; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1.2 + random() * 1.1, 14, 10), white);
    puff.position.set((i - 2) * 1.5, random() * 0.7, random() * 0.8);
    puff.scale.y = 0.72;
    group.add(puff);
  }
  return group;
}

export interface Butterfly {
  group: THREE.Group;
  left: THREE.Mesh;
  right: THREE.Mesh;
}

export function butterfly(color: string): Butterfly {
  const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
  const wing = (direction: number) => {
    const geometry = new THREE.CircleGeometry(0.12, 10);
    geometry.rotateX(-Math.PI / 2);
    geometry.scale(1, 1, 1.25);
    geometry.translate(direction * 0.12, 0, 0);
    return new THREE.Mesh(geometry, material);
  };
  const group = new THREE.Group();
  const left = wing(-1);
  const right = wing(1);
  group.add(left, right, box(0.03, 0.03, 0.2, '#5b4636'));
  return { group, left, right };
}

/** 水果摊：柜台、四根柱子、红白条纹的遮阳棚。原点在柜台正下方的地面上。 */
export const COUNTER_TOP = 1.02;

export function stall(): THREE.Group {
  const group = new THREE.Group();

  // 柜台
  group.add(box(6.4, 0.92, 1.1, '#d7a063', 0, 0.46, 0));
  group.add(box(6.5, 0.14, 1.2, WOOD_DARK, 0, 0.07, 0));
  group.add(box(6.8, 0.1, 1.4, WOOD_LIGHT, 0, COUNTER_TOP - 0.05, 0));
  for (let plank = -4; plank <= 4; plank++) {
    group.add(box(0.035, 0.74, 0.03, '#bb844c', plank * 0.71, 0.5, 0.555));
  }

  // 柱子和背板
  for (const x of [-3.45, 3.45]) {
    group.add(box(0.2, 3.6, 0.2, WOOD_DARK, x, 1.8, 0.78));
    group.add(box(0.2, 4.25, 0.2, WOOD_DARK, x, 2.125, -1.5));
  }
  group.add(box(6.9, 1.05, 0.1, '#d7a063', 0, 0.525, -1.5));
  group.add(box(6.9, 2.6, 0.08, '#f6e7c4', 0, 2.35, -1.5));

  // 遮阳棚：前低后高
  const stripes = 10;
  const stripeTexture = canvasTexture(stripes * 32, 32, (ctx) => {
    for (let stripe = 0; stripe < stripes; stripe++) {
      ctx.fillStyle = stripe % 2 ? '#fff4e0' : '#f2766b';
      ctx.fillRect(stripe * 32, 0, 32, 32);
    }
  });
  const roofWidth = 7.8;
  const roofDepth = 3.3;
  const tilt = 0.24;
  const awning = new THREE.Group();
  // 棚子要够高：从镜头看过去，花边不能挡住柜台上飘起来的箱子
  awning.position.set(0, 3.92, -0.35);
  awning.rotation.x = tilt;
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(roofWidth, 0.09, roofDepth),
    new THREE.MeshStandardMaterial({ map: stripeTexture, roughness: 0.95 }),
  );
  awning.add(roof);
  // 前沿垂下来的半圆花边
  const scallop = new THREE.CircleGeometry(roofWidth / stripes / 2, 18, Math.PI, Math.PI);
  for (let stripe = 0; stripe < stripes; stripe++) {
    const flap = new THREE.Mesh(scallop, sheet(stripe % 2 ? '#fff4e0' : '#f2766b'));
    flap.position.set(((stripe + 0.5) / stripes - 0.5) * roofWidth, -0.02, roofDepth / 2);
    flap.rotation.x = -tilt;
    awning.add(flap);
  }
  group.add(awning);

  return solid(group);
}
