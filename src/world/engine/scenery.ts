import * as THREE from 'three';
import type { Bilingual } from '../types';
import { Model, type Thing } from './Thing';
import { PALETTE, ball, box, paint, post, seeded, texturedToon, tile, toon } from './toon';

/** 挡路的东西：圆形或矩形 */
export type Obstacle =
  | { kind: 'circle'; x: number; z: number; r: number }
  | { kind: 'box'; x0: number; z0: number; x1: number; z1: number };

/** 搭建场景时用到的世界接口 */
export interface Site {
  scene: THREE.Scene;
  add<T extends Thing>(thing: T): T;
  block(obstacle: Obstacle): void;
  tick(update: (time: number, dt: number) => void): void;
}

/** 摊位柜台台面的高度，贴纸箱子摆在这上面 */
export const COUNTER_TOP = 1.63;
/** 小圆桌台面的高度 */
export const STOOL_TOP = 1.02;
/** 家门口长桌台面的高度 */
export const TABLE_TOP = 1.25;

const FONT = '600 {size}px Fredoka, "ZCOOL KuaiLe", sans-serif';

function font(size: number): string {
  return FONT.replace('{size}', String(size));
}

/** 在可平铺的画布上画一个图案，靠近边缘时在对面补画，接缝处不会断 */
function wrapped(size: number, x: number, y: number, draw: (x: number, y: number) => void): void {
  for (const dx of [-size, 0, size]) {
    for (const dy of [-size, 0, size]) draw(x + dx, y + dy);
  }
}

// ------------------------------------------------------------------ 地面

function grassTexture(): THREE.Texture {
  const random = seeded(7);
  return tile(256, 60, 60, (context, size) => {
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, 0, size, size);
    context.lineCap = 'round';
    for (let i = 0; i < 70; i += 1) {
      const x = random() * size;
      const y = random() * size;
      context.strokeStyle = random() > 0.5 ? PALETTE.grassDark : '#c6e69c';
      context.lineWidth = 3;
      wrapped(size, x, y, (px, py) => {
        context.beginPath();
        context.moveTo(px - 5, py);
        context.quadraticCurveTo(px, py - 9, px + 5, py);
        context.stroke();
      });
    }
  });
}

function cobbleTexture(): THREE.Texture {
  const random = seeded(21);
  const colors = [PALETTE.stone, PALETTE.stoneGrey, '#ecd9b0', '#dcc8a2', '#e8d2a8'];
  return tile(512, 0.2, 0.2, (context, size) => {
    context.fillStyle = PALETTE.sand;
    context.fillRect(0, 0, size, size);
    const columns = 6;
    const rows = 8;
    const cellW = size / columns;
    const cellH = size / rows;
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const x = (column + (row % 2 ? 0.5 : 0) + 0.5 + (random() - 0.5) * 0.25) * cellW;
        const y = (row + 0.5 + (random() - 0.5) * 0.25) * cellH;
        const rx = cellW * (0.33 + random() * 0.1);
        const ry = cellH * (0.3 + random() * 0.08);
        context.fillStyle = colors[Math.floor(random() * colors.length)];
        const tilt = (random() - 0.5) * 0.3;
        wrapped(size, x, y, (px, py) => {
          context.beginPath();
          context.ellipse(px, py, rx, ry, tilt, 0, Math.PI * 2);
          context.fill();
        });
      }
    }
  });
}

function sandTexture(): THREE.Texture {
  const random = seeded(33);
  return tile(256, 0.25, 0.25, (context, size) => {
    context.fillStyle = PALETTE.sand;
    context.fillRect(0, 0, size, size);
    for (let i = 0; i < 40; i += 1) {
      context.fillStyle = random() > 0.5 ? '#ead5a8' : '#faecd0';
      const x = random() * size;
      const y = random() * size;
      const r = 2 + random() * 4;
      wrapped(size, x, y, (px, py) => {
        context.beginPath();
        context.arc(px, py, r, 0, Math.PI * 2);
        context.fill();
      });
    }
  });
}

/** 把世界坐标 (x, z) 的一圈点变成贴在地面上的面 */
function groundPatch(points: Array<[number, number]>, map: THREE.Texture, y: number): THREE.Mesh {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geometry = new THREE.ShapeGeometry(shape, 24);
  geometry.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ map }));
  mesh.position.y = y;
  mesh.receiveShadow = true;
  return mesh;
}

function ellipse(cx: number, cz: number, rx: number, rz: number, steps = 48): Array<[number, number]> {
  return Array.from({ length: steps }, (_, i) => {
    const angle = (i / steps) * Math.PI * 2;
    return [cx + Math.cos(angle) * rx, cz + Math.sin(angle) * rz] as [number, number];
  });
}

/** 沿着一串点铺一条小路 */
function ribbon(waypoints: Array<[number, number]>, width: number): Array<[number, number]> {
  const curve = new THREE.CatmullRomCurve3(waypoints.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const samples = curve.getSpacedPoints(40);
  const left: Array<[number, number]> = [];
  const right: Array<[number, number]> = [];
  samples.forEach((point, index) => {
    const tangent = curve.getTangent(index / (samples.length - 1));
    const nx = -tangent.z;
    const nz = tangent.x;
    // 路边缘稍微有点起伏，不那么像尺子画的
    const half = (width / 2) * (1 + Math.sin(index * 0.9) * 0.08);
    left.push([point.x + nx * half, point.z + nz * half]);
    right.push([point.x - nx * half, point.z - nz * half]);
  });
  return [...left, ...right.reverse()];
}

export function buildGround(site: Site): void {
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(480, 480),
    new THREE.MeshLambertMaterial({ map: grassTexture() }),
  );
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  site.scene.add(grass);

  const sand = sandTexture();
  const cobble = cobbleTexture();
  // 家门口的小院、通往市场的小路、市场的石子广场
  site.scene.add(groundPatch(ellipse(-15, 3.2, 8.5, 4.6), sand, 0.02));
  site.scene.add(
    groundPatch(
      ribbon(
        [
          [-9, 3.6],
          [-5.5, 2.2],
          [-2.5, 2.9],
          [1, 1.2],
          [4, 0],
        ],
        3,
      ),
      sand,
      0.025,
    ),
  );
  site.scene.add(groundPatch(ellipse(8.5, -2.2, 13.2, 8.2), sand, 0.03));
  site.scene.add(groundPatch(ellipse(8.5, -2.2, 12.4, 7.5), cobble, 0.04));
}

// ------------------------------------------------------------------ 天空和远景

export function buildSky(site: Site): void {
  site.scene.background = paint(8, 512, (context, width, height) => {
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#8fd0f5');
    sky.addColorStop(0.16, '#c9ecfb');
    sky.addColorStop(0.24, '#f4f8e4');
    sky.addColorStop(1, '#f4f8e4');
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);
  });
  site.scene.fog = new THREE.Fog('#e3f2d2', 70, 210);

  const hillMaterial = new THREE.MeshBasicMaterial({ color: '#c3e3a0', fog: false });
  const farHillMaterial = new THREE.MeshBasicMaterial({ color: '#d5ecbd', fog: false });
  const hills: Array<[number, number, number, number, THREE.Material]> = [
    [-95, -150, 60, 17, farHillMaterial],
    [-10, -165, 75, 15, farHillMaterial],
    [90, -155, 65, 19, farHillMaterial],
    [-55, -115, 42, 11, hillMaterial],
    [35, -120, 50, 12, hillMaterial],
    [115, -112, 40, 10, hillMaterial],
  ];
  for (const [x, z, radius, height, material] of hills) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12), material);
    hill.scale.set(radius, height, radius * 0.5);
    hill.position.set(x, 0, z);
    site.scene.add(hill);
  }
}

const CLOUD_PUFFS: Array<[number, number, number]> = [
  [0, 0, 1],
  [-1.25, -0.2, 0.72],
  [1.3, -0.15, 0.8],
  [0.55, 0.5, 0.7],
  [-0.5, 0.42, 0.62],
];

export function buildClouds(site: Site, word: Bilingual): void {
  const material = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false });
  const spots: Array<[number, number, number, number]> = [
    [-75, 19, -150, 5.2],
    [-22, 23, -160, 6.4],
    [38, 18, -150, 5.4],
    [92, 22, -158, 6],
  ];
  spots.forEach(([x, y, z, size], index) => {
    const puffs = CLOUD_PUFFS.map(([px, py, scale]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), material);
      puff.position.set(px, py, 0);
      puff.scale.set(scale, scale * 0.82, 0.5);
      return puff;
    });
    const cloud = site.add(new Model(`cloud-${index + 1}`, ...puffs));
    cloud.word = word;
    cloud.remote = true;
    cloud.top = size * 0.9;
    cloud.size = size;
    cloud.position.set(x, y, z);
    cloud.baseY = y;
    cloud.animate = (time) => {
      // 慢慢飘，飘出右边再从左边回来
      cloud.position.x = ((x + time * 0.9 + 130) % 260) - 130;
    };
  });
}

export function buildSun(site: Site, word: Bilingual): void {
  const rays = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 2.9),
    new THREE.MeshBasicMaterial({
      fog: false,
      transparent: true,
      depthWrite: false,
      map: paint(256, 256, (context, size) => {
        context.translate(size / 2, size / 2);
        context.strokeStyle = '#ffd45e';
        context.lineWidth = 12;
        context.lineCap = 'round';
        for (let i = 0; i < 12; i += 1) {
          context.rotate(Math.PI / 6);
          context.beginPath();
          context.moveTo(0, 82);
          context.lineTo(0, 112);
          context.stroke();
        }
      }),
    }),
  );
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1, 40),
    new THREE.MeshBasicMaterial({ color: '#ffd45e', fog: false }),
  );
  disc.position.z = 0.01;
  const sun = site.add(new Model('sun', rays, disc));
  sun.word = word;
  sun.remote = true;
  sun.top = 9;
  sun.size = 8;
  sun.position.set(-58, 24, -170);
  sun.baseY = 24;
  sun.animate = (time) => {
    rays.rotation.z = time * 0.25;
  };
}

// ------------------------------------------------------------------ 植物

const FOLIAGE: Array<[number, number, number, number, string]> = [
  [0, 2.9, 0, 1.55, PALETTE.leaf],
  [-1.05, 2.4, 0.35, 1.1, PALETTE.leafLight],
  [1.05, 2.5, -0.2, 1.15, PALETTE.leafDeep],
  [0.15, 3.9, 0.1, 1.05, PALETTE.leafLight],
];

export function buildTree(site: Site, id: string, x: number, z: number, scale: number, word: Bilingual): Model {
  const trunk = post(0.26, 0.38, 1.9, PALETTE.trunk, 10);
  const crown = new THREE.Group();
  for (const [px, py, pz, radius, color] of FOLIAGE) {
    const puff = ball(radius, color);
    puff.position.set(px, py, pz);
    crown.add(puff);
  }
  const tree = site.add(new Model(id, trunk, crown));
  tree.word = word;
  tree.top = 5.2 * scale;
  tree.stand = [0, 2.2];
  tree.size = scale;
  tree.position.set(x, 0, z);
  const phase = x * 0.7 + z;
  tree.animate = (time) => {
    crown.rotation.z = Math.sin(time * 1.1 + phase) * 0.035;
  };
  site.block({ kind: 'circle', x, z, r: 0.75 * scale });
  return tree;
}

export function buildBush(site: Site, x: number, z: number, scale = 1): void {
  const bush = new THREE.Group();
  const puffs: Array<[number, number, number, string]> = [
    [0, 0.55, 0.8, PALETTE.leaf],
    [-0.7, 0.4, 0.58, PALETTE.leafLight],
    [0.72, 0.42, 0.62, PALETTE.leafDeep],
  ];
  for (const [px, py, radius, color] of puffs) {
    const puff = ball(radius, color);
    puff.position.set(px, py, 0);
    puff.scale.y = 0.85;
    bush.add(puff);
  }
  bush.position.set(x, 0, z);
  bush.scale.setScalar(scale);
  site.scene.add(bush);
  site.block({ kind: 'circle', x, z, r: 0.9 * scale });
}

export function buildFlower(
  site: Site,
  id: string,
  x: number,
  z: number,
  color: string,
  word: Bilingual,
): Model {
  const stem = post(0.045, 0.055, 0.75, PALETTE.leafDeep, 6);
  const head = new THREE.Group();
  for (let i = 0; i < 6; i += 1) {
    const petal = ball(0.17, color, 1);
    const angle = (i / 6) * Math.PI * 2;
    petal.position.set(Math.cos(angle) * 0.2, Math.sin(angle) * 0.2, 0);
    head.add(petal);
  }
  const centre = ball(0.15, PALETTE.butter, 1);
  centre.position.z = 0.08;
  head.add(centre);
  head.position.y = 0.85;
  const leaf = ball(0.16, PALETTE.leaf, 1);
  leaf.scale.set(1.5, 0.5, 0.8);
  leaf.position.set(0.18, 0.3, 0);
  // 花很小，给它一个看不见的大一点的点击范围
  const target = new THREE.Mesh(new THREE.SphereGeometry(0.55), new THREE.MeshBasicMaterial());
  target.position.y = 0.6;
  target.visible = false;

  const flower = site.add(new Model(id, stem, head, leaf, target));
  flower.word = word;
  flower.top = 1.5;
  flower.stand = [0, 1.3];
  flower.position.set(x, 0, z);
  const phase = x + z * 1.7;
  flower.animate = (time) => {
    flower.root.rotation.z = Math.sin(time * 1.6 + phase) * 0.07;
  };
  return flower;
}

// ------------------------------------------------------------------ 房子

interface HouseLook {
  wall: string;
  roof: string;
  door: string;
}

function facade(width: number, height: number, look: HouseLook): THREE.Texture {
  const scale = 96;
  return paint(Math.round(width * scale), Math.round(height * scale), (context, w, h) => {
    context.fillStyle = look.wall;
    context.fillRect(0, 0, w, h);
    const outline = 'rgba(91, 70, 54, 0.55)';
    context.lineWidth = 7;
    context.strokeStyle = outline;

    // 拱形的门
    const doorW = w * 0.2;
    const doorH = h * 0.56;
    const doorX = w * 0.5 - doorW / 2;
    context.fillStyle = look.door;
    context.beginPath();
    context.moveTo(doorX, h);
    context.lineTo(doorX, h - doorH + doorW / 2);
    context.arc(doorX + doorW / 2, h - doorH + doorW / 2, doorW / 2, Math.PI, 0);
    context.lineTo(doorX + doorW, h);
    context.closePath();
    context.fill();
    context.stroke();
    context.fillStyle = PALETTE.butter;
    context.beginPath();
    context.arc(doorX + doorW * 0.78, h - doorH * 0.45, 7, 0, Math.PI * 2);
    context.fill();

    // 两扇窗，窗台上有花
    for (const centre of [0.2, 0.8]) {
      const size = w * 0.16;
      const x = w * centre - size / 2;
      const y = h * 0.3;
      context.fillStyle = '#bfe3f7';
      context.fillRect(x, y, size, size);
      context.strokeStyle = '#ffffff';
      context.lineWidth = 9;
      context.strokeRect(x, y, size, size);
      context.beginPath();
      context.moveTo(x + size / 2, y);
      context.lineTo(x + size / 2, y + size);
      context.moveTo(x, y + size / 2);
      context.lineTo(x + size, y + size / 2);
      context.stroke();
      context.fillStyle = PALETTE.woodDark;
      context.fillRect(x - 8, y + size + 5, size + 16, 16);
      for (let i = 0; i < 4; i += 1) {
        context.fillStyle = [PALETTE.coral, PALETTE.butter, PALETTE.pink, '#ffffff'][i];
        context.beginPath();
        context.arc(x + size * (0.14 + i * 0.24), y + size + 2, 9, 0, Math.PI * 2);
        context.fill();
      }
    }
  });
}

export function buildHouse(
  site: Site,
  id: string,
  x: number,
  z: number,
  size: [number, number, number],
  look: HouseLook,
  word: Bilingual,
  remote: boolean,
): Model {
  const [width, height, depth] = size;
  const walls = box(width, height, depth, look.wall, 0.2);

  const front = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.5, height - 0.25),
    texturedToon(facade(width - 0.5, height - 0.25, look)),
  );
  front.position.set(0, (height - 0.25) / 2, depth / 2 + 0.012);
  front.receiveShadow = true;

  const roofHeight = width * 0.34;
  const profile = new THREE.Shape([
    new THREE.Vector2(-width / 2 - 0.55, 0),
    new THREE.Vector2(width / 2 + 0.55, 0),
    new THREE.Vector2(0, roofHeight),
  ]);
  const roofGeometry = new THREE.ExtrudeGeometry(profile, {
    depth: depth + 0.9,
    bevelEnabled: true,
    bevelSize: 0.12,
    bevelThickness: 0.12,
    bevelSegments: 2,
  });
  roofGeometry.translate(0, height - 0.08, -(depth + 0.9) / 2);
  const roof = new THREE.Mesh(roofGeometry, toon(look.roof));
  roof.castShadow = true;

  const chimney = box(0.7, 1.5, 0.7, look.wall, 0.08);
  chimney.position.set(width * 0.26, height + roofHeight * 0.18, -depth * 0.1);
  const cap = box(0.9, 0.22, 0.9, look.roof, 0.06);
  cap.position.set(width * 0.26, height + roofHeight * 0.18 + 1.5, -depth * 0.1);

  const house = site.add(new Model(id, walls, front, roof, chimney, cap));
  house.word = word;
  house.remote = remote;
  house.top = height + roofHeight + 0.4;
  house.stand = [0, depth / 2 + 1.6];
  house.position.set(x, 0, z);
  site.block({
    kind: 'box',
    x0: x - width / 2 - 0.2,
    x1: x + width / 2 + 0.2,
    z0: z - depth / 2 - 0.2,
    z1: z + depth / 2 + 0.2,
  });
  return house;
}

// ------------------------------------------------------------------ 水果摊

function plankTexture(): THREE.Texture {
  const random = seeded(5);
  return paint(512, 128, (context, width, height) => {
    context.fillStyle = PALETTE.wood;
    context.fillRect(0, 0, width, height);
    const planks = 12;
    for (let i = 0; i < planks; i += 1) {
      const x = (i / planks) * width;
      context.fillStyle = i % 2 ? 'rgba(255, 255, 255, 0.07)' : 'rgba(120, 70, 30, 0.05)';
      context.fillRect(x, 0, width / planks, height);
      context.fillStyle = 'rgba(140, 90, 45, 0.5)';
      context.fillRect(x - 2, 0, 4, height);
      context.strokeStyle = 'rgba(140, 90, 45, 0.22)';
      context.lineWidth = 2;
      for (let grain = 0; grain < 2; grain += 1) {
        const gx = x + 8 + random() * (width / planks - 16);
        context.beginPath();
        context.moveTo(gx, 10 + random() * 30);
        context.lineTo(gx + (random() - 0.5) * 6, height - 10 - random() * 30);
        context.stroke();
      }
    }
  });
}

const AWNING_STRIPES = 12;
const AWNING_COLORS = [PALETTE.coral, '#fff3dc'];

function signTexture(text: string): THREE.Texture {
  return paint(512, 160, (context, width, height) => {
    context.fillStyle = PALETTE.woodLight;
    context.beginPath();
    context.roundRect(6, 6, width - 12, height - 12, 36);
    context.fill();
    context.lineWidth = 10;
    context.strokeStyle = PALETTE.woodDark;
    context.stroke();
    context.font = font(104);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.lineWidth = 14;
    context.lineJoin = 'round';
    context.strokeStyle = PALETTE.ink;
    context.strokeText(text, width / 2, height / 2 + 6);
    context.fillStyle = '#ffffff';
    context.fillText(text, width / 2, height / 2 + 6);
  });
}

export interface StallPlan {
  x: number;
  z: number;
  width: number;
  sign: { text: string; word: Bilingual };
}

/** 水果摊：柜台、四根柱子、挡板、条纹遮阳棚和招牌。返回前排两根柱子的顶端，用来挂彩旗 */
export function buildStall(site: Site, plan: StallPlan): { left: THREE.Vector3; right: THREE.Vector3 } {
  const { x, z, width } = plan;
  const depth = 2.3;
  const stall = new THREE.Group();
  stall.position.set(x, 0, z);
  site.scene.add(stall);

  const planks = plankTexture();
  const counter = box(width, COUNTER_TOP - 0.18, depth, texturedToon(planks), 0.1);
  const top = box(width + 0.5, 0.18, depth + 0.45, PALETTE.woodLight, 0.08);
  top.position.y = COUNTER_TOP - 0.18;
  stall.add(counter, top);

  const postHeight = 4.5;
  const half = width / 2 + 0.05;
  for (const [px, pz] of [
    [-half, -depth / 2],
    [half, -depth / 2],
    [-half, depth / 2],
    [half, depth / 2],
  ]) {
    const pillar = box(0.3, postHeight, 0.3, PALETTE.woodLight, 0.06);
    pillar.position.set(px, 0, pz);
    stall.add(pillar);
  }

  const panel = box(width, 2.7, 0.14, PALETTE.cream, 0.05);
  panel.position.set(0, COUNTER_TOP, -depth / 2 - 0.02);
  stall.add(panel);

  // 遮阳棚：后高前低的条纹布，前沿挂一排圆角的布边
  const awningDepth = depth + 1.5;
  const rise = 0.75;
  const awningWidth = width + 1.1;
  const stripes = paint(AWNING_STRIPES * 32, 32, (context, w, h) => {
    for (let i = 0; i < AWNING_STRIPES; i += 1) {
      context.fillStyle = AWNING_COLORS[i % 2];
      context.fillRect((i / AWNING_STRIPES) * w, 0, w / AWNING_STRIPES + 1, h);
    }
  });
  const cloth = new THREE.Mesh(
    new THREE.PlaneGeometry(awningWidth, Math.hypot(awningDepth, rise)),
    new THREE.MeshToonMaterial({ map: stripes, side: THREE.DoubleSide }),
  );
  cloth.rotation.x = -Math.PI / 2 + Math.atan2(rise, awningDepth);
  cloth.position.set(0, postHeight + rise / 2 + 0.05, 0.35);
  cloth.castShadow = true;
  stall.add(cloth);

  const stripeWidth = awningWidth / AWNING_STRIPES;
  const frontY = postHeight + 0.05;
  const frontZ = 0.35 + awningDepth / 2;
  for (let i = 0; i < AWNING_STRIPES; i += 1) {
    const flap = new THREE.Shape();
    flap.moveTo(0, 0);
    flap.lineTo(stripeWidth, 0);
    flap.lineTo(stripeWidth, -0.3);
    flap.absarc(stripeWidth / 2, -0.3, stripeWidth / 2, 0, Math.PI, true);
    flap.lineTo(0, 0);
    const mesh = new THREE.Mesh(
      new THREE.ShapeGeometry(flap, 10),
      new THREE.MeshToonMaterial({ color: AWNING_COLORS[i % 2], side: THREE.DoubleSide }),
    );
    mesh.position.set(-awningWidth / 2 + i * stripeWidth, frontY, frontZ);
    mesh.castShadow = true;
    stall.add(mesh);
  }

  // 招牌挂在遮阳棚前沿的下面
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1),
    new THREE.MeshBasicMaterial({ map: signTexture(plan.sign.text), transparent: true }),
  );
  const sign = site.add(new Model('stall-sign', board));
  sign.word = plan.sign.word;
  sign.top = 0.9;
  sign.stand = [0, 1.6];
  sign.position.set(x, frontY - 1.05, z + frontZ + 0.02);
  sign.baseY = frontY - 1.05;
  sign.animate = (time) => {
    board.rotation.z = Math.sin(time * 1.3) * 0.03;
  };

  site.block({
    kind: 'box',
    x0: x - width / 2 - 0.45,
    x1: x + width / 2 + 0.45,
    z0: z - depth / 2 - 1.2,
    z1: z + depth / 2 + 0.35,
  });

  return {
    left: new THREE.Vector3(x - half, postHeight, z + depth / 2),
    right: new THREE.Vector3(x + half, postHeight, z + depth / 2),
  };
}

// ------------------------------------------------------------------ 桌子、路牌、彩旗、气球

export function buildStool(site: Site, x: number, z: number): void {
  const top = post(1.05, 1.05, 0.16, PALETTE.woodLight, 28);
  top.position.y = STOOL_TOP - 0.16;
  const stool = new THREE.Group();
  stool.add(top);
  for (let i = 0; i < 3; i += 1) {
    const angle = (i / 3) * Math.PI * 2 + 0.5;
    const leg = post(0.1, 0.13, STOOL_TOP - 0.16, PALETTE.wood, 8);
    leg.position.set(Math.cos(angle) * 0.65, 0, Math.sin(angle) * 0.65);
    stool.add(leg);
  }
  stool.position.set(x, 0, z);
  site.scene.add(stool);
  site.block({ kind: 'circle', x, z, r: 1.15 });
}

export function buildTable(
  site: Site,
  id: string,
  x: number,
  z: number,
  width: number,
  depth: number,
  word: Bilingual,
): Model {
  const top = box(width, 0.2, depth, PALETTE.woodLight, 0.08);
  top.position.y = TABLE_TOP - 0.2;
  const parts: THREE.Object3D[] = [top];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = box(0.24, TABLE_TOP - 0.2, 0.24, PALETTE.wood, 0.05);
      leg.position.set(sx * (width / 2 - 0.35), 0, sz * (depth / 2 - 0.3));
      parts.push(leg);
    }
  }
  const table = site.add(new Model(id, ...parts));
  table.word = word;
  table.top = TABLE_TOP + 1.3;
  table.stand = [0, depth / 2 + 1.5];
  table.position.set(x, 0, z);
  site.block({
    kind: 'box',
    x0: x - width / 2 - 0.1,
    x1: x + width / 2 + 0.1,
    z0: z - depth / 2 - 0.1,
    z1: z + depth / 2 + 0.1,
  });
  return table;
}

export function buildSignpost(
  site: Site,
  id: string,
  x: number,
  z: number,
  text: string,
  word: Bilingual,
  pointing: 1 | -1,
): Model {
  const pole = post(0.11, 0.13, 2.5, PALETTE.wood, 10);
  const arrow = new THREE.Shape();
  arrow.moveTo(-1.25, -0.4);
  arrow.lineTo(0.85, -0.4);
  arrow.lineTo(1.35, 0);
  arrow.lineTo(0.85, 0.4);
  arrow.lineTo(-1.25, 0.4);
  arrow.closePath();
  const board = new THREE.Mesh(
    new THREE.ExtrudeGeometry(arrow, { depth: 0.12, bevelEnabled: false }),
    toon(PALETTE.woodLight),
  );
  board.castShadow = true;
  board.scale.x = pointing;
  board.position.set(0.15 * pointing, 2.05, 0.06);
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 0.62),
    new THREE.MeshBasicMaterial({
      transparent: true,
      map: paint(384, 120, (context, width, height) => {
        context.font = font(84);
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillStyle = PALETTE.ink;
        context.fillText(text, width / 2, height / 2 + 4);
      }),
    }),
  );
  label.position.set(0.02 * pointing, 2.05, 0.2);

  const signpost = site.add(new Model(id, pole, board, label));
  signpost.word = word;
  signpost.top = 2.9;
  signpost.stand = [0, 1.5];
  signpost.position.set(x, 0, z);
  site.block({ kind: 'circle', x, z, r: 0.35 });
  return signpost;
}

const FLAG_COLORS = [PALETTE.coral, PALETTE.butter, PALETTE.mint, PALETTE.sky, PALETTE.lilac, PALETTE.pink];

/** 两点之间挂一串三角彩旗，会随风摆动 */
export function buildBunting(site: Site, from: THREE.Vector3, to: THREE.Vector3, sag: number): void {
  const count = Math.max(4, Math.round(from.distanceTo(to) / 0.85));
  const pointAt = (t: number) => {
    const point = from.clone().lerp(to, t);
    point.y -= Math.sin(Math.PI * t) * sag;
    return point;
  };
  const rope = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => pointAt(i / 12))),
      32,
      0.025,
      5,
    ),
    toon(PALETTE.woodDark),
  );
  site.scene.add(rope);

  const triangle = new THREE.Shape([
    new THREE.Vector2(-0.3, 0),
    new THREE.Vector2(0.3, 0),
    new THREE.Vector2(0, -0.62),
  ]);
  const geometry = new THREE.ShapeGeometry(triangle);
  const flags = Array.from({ length: count }, (_, i) => {
    const flag = new THREE.Mesh(
      geometry,
      new THREE.MeshToonMaterial({ color: FLAG_COLORS[i % FLAG_COLORS.length], side: THREE.DoubleSide }),
    );
    flag.position.copy(pointAt((i + 0.5) / count));
    flag.castShadow = true;
    site.scene.add(flag);
    return flag;
  });
  site.tick((time) => {
    flags.forEach((flag, i) => {
      flag.rotation.x = Math.sin(time * 2.4 + i * 0.8) * 0.28;
    });
  });
}

/** 挂彩旗的杆子 */
export function buildPole(site: Site, x: number, z: number, height: number): THREE.Vector3 {
  const pole = post(0.1, 0.13, height, PALETTE.woodLight, 10);
  pole.position.set(x, 0, z);
  const knob = ball(0.2, PALETTE.coral, 1);
  knob.position.set(x, height + 0.12, z);
  site.scene.add(pole, knob);
  site.block({ kind: 'circle', x, z, r: 0.3 });
  return new THREE.Vector3(x, height, z);
}

export function buildBalloon(
  site: Site,
  id: string,
  x: number,
  z: number,
  height: number,
  color: string,
  word: Bilingual,
): Model {
  const body = ball(0.5, color, 3);
  body.scale.y = 1.18;
  const knot = ball(0.09, color, 1);
  knot.position.y = -0.62;
  const shine = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 10, 8),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 }),
  );
  shine.position.set(-0.2, 0.25, 0.4);
  const string = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, height, 4),
    new THREE.MeshBasicMaterial({ color: '#b9a48c' }),
  );
  string.position.y = -0.62 - height / 2;

  const balloon = site.add(new Model(id, body, knot, shine, string));
  balloon.word = word;
  balloon.top = 0.9;
  balloon.stand = [0, 1.8];
  balloon.position.set(x, height + 0.62, z);
  balloon.baseY = height + 0.62;
  const phase = x * 2.1;
  balloon.animate = (time) => {
    balloon.root.rotation.z = Math.sin(time * 1.4 + phase) * 0.09;
    balloon.position.y += Math.sin(time * 1.9 + phase) * 0.06;
  };
  return balloon;
}

// ------------------------------------------------------------------ 蝴蝶

export function buildButterfly(
  site: Site,
  id: string,
  home: [number, number],
  color: string,
  word: Bilingual,
): Model {
  const wingShape = new THREE.Shape();
  wingShape.absellipse(0.2, 0, 0.2, 0.26, 0, Math.PI * 2, false, 0);
  const geometry = new THREE.ShapeGeometry(wingShape, 14);
  const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
  const left = new THREE.Mesh(geometry, material);
  const right = new THREE.Mesh(geometry, material);
  right.scale.x = -1;
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.035, 0.26, 3, 6),
    new THREE.MeshBasicMaterial({ color: PALETTE.ink }),
  );
  const target = new THREE.Mesh(new THREE.SphereGeometry(0.6), new THREE.MeshBasicMaterial());
  target.visible = false;

  const butterfly = site.add(new Model(id, left, right, body, target));
  butterfly.word = word;
  butterfly.remote = true;
  butterfly.top = 0.6;
  const phase = home[0] * 1.3 + home[1];
  butterfly.animate = (time) => {
    const t = time * 0.5 + phase;
    butterfly.position.set(
      home[0] + Math.sin(t) * 2.4 + Math.sin(t * 2.3) * 0.6,
      1.3 + Math.sin(t * 3.1) * 0.35,
      home[1] + Math.cos(t * 0.8) * 1.6,
    );
    const flap = Math.sin(time * 16 + phase) * 1.05;
    left.rotation.y = flap;
    right.rotation.y = -flap;
  };
  return butterfly;
}
