import * as THREE from 'three';
import { makeFruit, REST } from './fruit';
import { canvasTexture, matte, rng } from './kit';
import {
  bench,
  blueBox,
  bunting,
  bush,
  butterfly,
  cloud,
  COUNTER_TOP,
  crate,
  house,
  LONG_TABLE,
  longTable,
  ROUND_TABLE_TOP,
  roundTable,
  stall,
  standingSign,
  tree,
  type BlueBox,
  type Butterfly,
} from './props';

/** 把整个小镇搭出来：地面、天空、水果摊、家，以及会动的小装饰 */

export interface Circle {
  x: number;
  z: number;
  r: number;
}

export interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

/** 可以点、可以听名字的布景 */
export interface Scenery {
  id: string;
  object: THREE.Object3D;
  en: string;
  zh: string;
  /** 标签浮在离原点多高的地方 */
  top: number;
  /** 走到多近才算够得着；Infinity 表示远远地点一下就行 */
  reach: number;
}

export interface Town {
  crates: Record<'bananas' | 'green' | 'yellow' | 'red' | 'oranges', THREE.Group>;
  stallBox: BlueBox;
  homeBox: BlueBox;
  redGrapes: THREE.Group;
  greenGrapes: THREE.Group;
  watermelon: THREE.Group;
  scenery: Scenery[];
  circles: Circle[];
  rects: Rect[];
  animate(time: number): void;
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const STALL_Z = -6;
const COUNTER_Z = STALL_Z + 0.05;
const BENCH_TOP = 0.36;

/** 故事里用到的位置 */
export const PLACE = {
  /** 一家人出发的地方 */
  start: v(-6, 0, 4.6),
  stall: v(0, 0, STALL_Z),
  stallBeacon: v(0, 4.5, STALL_Z + 1),
  /** 买东西时镜头看向这里，一家人在这里站好 */
  stallShot: v(0.5, 1.2, STALL_Z + 1.8),
  stallSpot: v(0.9, 0, STALL_Z + 3.7),
  bananas: v(-2.45, COUNTER_TOP, COUNTER_Z),
  greenOnBananas: v(-2.45, COUNTER_TOP + 0.42, COUNTER_Z),
  greenAside: v(-1.3, COUNTER_TOP, COUNTER_Z),
  stallBox: v(-0.1, COUNTER_TOP, COUNTER_Z),
  keeper: v(1.95, 0.62, STALL_Z - 0.95),
  roundTable: v(4.3, 0, -4.75),

  home: v(12.6, 0, -4.4),
  homeBeacon: v(12.6, 5.6, -3),
  /** 回到家时镜头看向这里；一家人站在凳子左边，不挡住桌子 */
  homeShot: v(8.7, 1, 1.6),
  homeSpot: v(6.7, 0, 2.3),
  homeTable: v(10.8, 0, 1.2),
  stool: v(8.3, 0, 1.2),
  mum: v(13.5, 0, 1.3),
};

/** 走路的范围 */
export const BOUNDS: Rect = { x0: -12.5, x1: 15.5, z0: -4.9, z1: 8.5 };

const GROUND = 72; // 画了细节的地面有多大（米）
const GROUND_PX = 2048;
const GRASS = '#bfe08f';
const SAND = '#f4e2bb';

function onSand(x: number, z: number): boolean {
  const plaza = (x / 13.5) ** 2 + ((z - 1.2) / 7.6) ** 2 < 1;
  const yard = (x - 11.5) ** 2 + (z - 1.6) ** 2 < 5.2 ** 2;
  const stallPad = Math.abs(x) < 8 && z > -8.6 && z < 0.4;
  return plaza || yard || stallPad;
}

/** 地面是一张画出来的贴图：草地、沙地广场、鹅卵石、小花 */
function paintGround(): THREE.CanvasTexture {
  return canvasTexture(GROUND_PX, GROUND_PX, (ctx) => {
    const scale = GROUND_PX / GROUND;
    const px = (metres: number) => (metres + GROUND / 2) * scale;
    const random = rng(7);
    const blob = (x: number, z: number, rx: number, rz: number, turn = 0) => {
      ctx.beginPath();
      ctx.ellipse(px(x), px(z), rx * scale, rz * scale, turn, 0, Math.PI * 2);
      ctx.fill();
    };

    ctx.fillStyle = GRASS;
    ctx.fillRect(0, 0, GROUND_PX, GROUND_PX);
    for (let patch = 0; patch < 300; patch++) {
      ctx.fillStyle = random() < 0.5 ? 'rgba(158, 204, 108, 0.32)' : 'rgba(218, 238, 165, 0.4)';
      blob((random() - 0.5) * GROUND, (random() - 0.5) * GROUND, 1 + random() * 2.4, 0.5 + random(), random() * 3);
    }

    // 沙地：边缘虚一点，像水彩
    ctx.fillStyle = SAND;
    ctx.shadowColor = SAND;
    ctx.shadowBlur = 26;
    blob(0, 1.2, 13.5, 7.6);
    blob(11.5, 1.6, 5.2, 5.2);
    ctx.fillRect(px(-8), px(-8.6), 16 * scale, 9 * scale);
    ctx.shadowBlur = 0;

    // 鹅卵石：互相不重叠
    const stones: Array<[number, number]> = [];
    const colors = ['#ead3a6', '#e3cca2', '#d9c9b3', '#d0c8bd', '#edd9b0'];
    for (let attempt = 0; attempt < 2600; attempt++) {
      const x = -15 + random() * 33;
      const z = -9 + random() * 19;
      if (!onSand(x * 1.06, (z - 1.2) * 1.08 + 1.2)) continue;
      if (stones.some(([sx, sz]) => (sx - x) ** 2 + ((sz - z) * 1.6) ** 2 < 1.5)) continue;
      stones.push([x, z]);
      ctx.fillStyle = colors[Math.floor(random() * colors.length)];
      ctx.globalAlpha = 0.85;
      blob(x, z, 0.36 + random() * 0.3, 0.2 + random() * 0.14, (random() - 0.5) * 0.4);
      ctx.globalAlpha = 1;
    }

    // 草地上的小花
    const petals = ['#f7a8b8', '#ffffff', '#ffd45e', '#c9a6ee'];
    for (let flower = 0; flower < 520; flower++) {
      const x = (random() - 0.5) * 56;
      const z = (random() - 0.5) * 44;
      if (onSand(x * 0.94, (z - 1.2) * 0.92 + 1.2)) continue;
      ctx.fillStyle = petals[Math.floor(random() * petals.length)];
      blob(x, z, 0.09, 0.09);
      ctx.fillStyle = '#f2b93b';
      blob(x, z, 0.035, 0.035);
    }
  });
}

function sky(): THREE.CanvasTexture {
  return canvasTexture(4, 256, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, '#8fcdf3');
    gradient.addColorStop(0.55, '#c4e6f8');
    gradient.addColorStop(1, '#eef8fb');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 4, 256);
  });
}

export function buildTown(scene: THREE.Scene): Town {
  const animations: Array<(time: number) => void> = [];
  const scenery: Scenery[] = [];
  const circles: Circle[] = [];
  const rects: Rect[] = [];
  const place = <T extends THREE.Object3D>(object: T, x: number, y: number, z: number): T => {
    object.position.set(x, y, z);
    scene.add(object);
    return object;
  };

  // ---------- 天、地、远山 ----------
  scene.background = sky();
  scene.fog = new THREE.Fog('#e2f2f8', 34, 85);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(GROUND, GROUND),
    new THREE.MeshStandardMaterial({ map: paintGround(), roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const meadow = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), matte(GRASS, 1));
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = -0.02;
  scene.add(meadow);

  const hills: Array<[number, number, number]> = [
    [-34, -30, 17],
    [-4, -44, 22],
    [30, -34, 18],
    [-46, -4, 16],
    [48, -8, 17],
    [58, -40, 24],
  ];
  hills.forEach(([x, z, radius], index) => {
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 28, 16),
      matte(index % 2 ? '#c9e6a0' : '#b9dd8e', 1),
    );
    hill.scale.y = 0.42;
    place(hill, x, -1, z);
  });

  for (let index = 0; index < 8; index++) {
    const puffs = place(cloud(index + 3), 0, 13 + (index % 4) * 2.2, -52 + (index % 3) * 13);
    puffs.scale.setScalar(0.9 + (index % 3) * 0.3);
    const offset = index * 23;
    const speed = 0.35 + (index % 3) * 0.12;
    animations.push((time) => {
      puffs.position.x = ((offset + time * speed + 70) % 140) - 70;
    });
  }

  // ---------- 水果摊 ----------
  place(stall(), 0, 0, STALL_Z);
  rects.push({ x0: -3.6, x1: 3.6, z0: STALL_Z - 2.2, z1: STALL_Z + 0.75 });

  const crates: Town['crates'] = {
    bananas: place(crate('banana'), PLACE.bananas.x, PLACE.bananas.y, PLACE.bananas.z),
    green: place(crate('green-apple'), PLACE.greenOnBananas.x, PLACE.greenOnBananas.y, PLACE.greenOnBananas.z),
    yellow: place(crate('yellow-apple'), -5.55, BENCH_TOP, -5.25),
    red: place(crate('red-apple'), -4.35, BENCH_TOP, -5.25),
    oranges: place(crate('orange'), 5.85, BENCH_TOP, -5.25),
  };
  place(bench(2.6), -4.95, 0, -5.25);
  place(bench(1.5), 5.85, 0, -5.25);
  rects.push({ x0: -6.25, x1: -3.65, z0: -5.7, z1: -4.8 }, { x0: 5.1, x1: 6.6, z0: -5.7, z1: -4.8 });

  const stallBox = blueBox();
  place(stallBox.group, PLACE.stallBox.x, PLACE.stallBox.y, PLACE.stallBox.z);
  const redGrapes = makeFruit('red-grapes');
  const greenGrapes = makeFruit('green-grapes');
  redGrapes.position.set(-0.2, 0.26, 0);
  greenGrapes.position.set(0.2, 0.26, 0);
  stallBox.inside.add(redGrapes, greenGrapes);

  const table = place(roundTable(), PLACE.roundTable.x, 0, PLACE.roundTable.z);
  circles.push({ x: PLACE.roundTable.x, z: PLACE.roundTable.z, r: 0.66 });
  const watermelon = place(
    makeFruit('watermelon'),
    PLACE.roundTable.x,
    ROUND_TABLE_TOP + REST.watermelon,
    PLACE.roundTable.z,
  );

  const sign = place(standingSign('Fresh\nFruit'), 7.7, 0, -4.5);
  sign.rotation.y = -0.35;
  circles.push({ x: 7.7, z: -4.5, r: 0.7 });

  // ---------- 家 ----------
  const home = place(
    house({ width: 5.2, depth: 4, height: 2.9, wall: '#fff1cf', roof: '#e8574d', door: '#6fb4dc', plaque: 'HOME' }),
    PLACE.home.x,
    0,
    PLACE.home.z,
  );
  rects.push({ x0: PLACE.home.x - 2.8, x1: PLACE.home.x + 2.8, z0: PLACE.home.z - 2.2, z1: PLACE.home.z + 2.15 });

  const homeTable = place(longTable(), PLACE.homeTable.x, 0, PLACE.homeTable.z);
  rects.push({
    x0: PLACE.homeTable.x - LONG_TABLE.width / 2,
    x1: PLACE.homeTable.x + LONG_TABLE.width / 2,
    z0: PLACE.homeTable.z - LONG_TABLE.depth / 2,
    z1: PLACE.homeTable.z + LONG_TABLE.depth / 2,
  });
  place(bench(0.95, 0.45, 0.75), PLACE.stool.x, 0, PLACE.stool.z);
  circles.push({ x: PLACE.stool.x, z: PLACE.stool.z, r: 0.55 });
  const homeBox = blueBox();
  place(homeBox.group, PLACE.stool.x, 0.45, PLACE.stool.z);
  circles.push({ x: PLACE.mum.x, z: PLACE.mum.z, r: 0.45 });

  // ---------- 后面的房子 ----------
  const houses: Array<[number, number, string, string]> = [
    [-10.5, -11, '#f2a65a', '#8fd6b4'],
    [-2.5, -13.5, '#8ec3de', '#f2766b'],
    [6.5, -12, '#f2a65a', '#b48be0'],
  ];
  houses.forEach(([x, z, roof, door], index) => {
    const building = place(
      house({ width: 4.2, depth: 3.4, height: 2.5, wall: '#f8e8c2', roof, door }),
      x,
      0,
      z,
    );
    building.rotation.y = (index - 1) * -0.18;
    scenery.push({ id: `house-${index}`, object: building, en: 'a house', zh: '房子', top: 4.9, reach: Infinity });
  });

  // ---------- 树、灌木 ----------
  const trees: Array<[number, number, number]> = [
    [-14.6, -3.2, 1.1],
    [-15.6, 3.6, 0.95],
    [-8, -9.2, 1.2],
    [2.5, -17, 1.3],
    [9.4, -8.6, 1.05],
    [17.6, -1.5, 1.15],
    [18.2, 4.6, 0.9],
    [-17.5, -11, 1.3],
    [16, -13, 1.25],
  ];
  trees.forEach(([x, z, scale], index) => {
    const { group, crown } = tree(index + 11, scale);
    place(group, x, 0, z);
    circles.push({ x, z, r: 0.5 });
    animations.push((time) => {
      crown.rotation.z = Math.sin(time * 0.9 + index * 1.7) * 0.03;
      crown.rotation.x = Math.sin(time * 0.7 + index) * 0.02;
    });
    scenery.push({
      id: `tree-${index}`,
      object: group,
      en: 'a tree',
      zh: '树',
      top: 4.6 * scale,
      reach: index < 2 || index === 5 || index === 6 ? 3.2 : Infinity,
    });
  });

  const bushes: Array<[number, number]> = [
    [-13.6, 0.6],
    [-13.9, 7.2],
    [-9.5, 10.2],
    [-2, 10.6],
    [5.5, 10.4],
    [12.5, 10],
    [16.9, 8.2],
    [8.2, -3.4],
    [-7.6, -6.4],
    [16.6, 1.4],
  ];
  bushes.forEach(([x, z], index) => {
    const shrub = place(bush(index + 40), x, 0, z);
    circles.push({ x, z, r: 0.8 });
    scenery.push({ id: `bush-${index}`, object: shrub, en: 'flowers', zh: '花', top: 1.3, reach: 3 });
  });

  // ---------- 彩旗 ----------
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.6, 8), matte('#c48f55'));
  pole.castShadow = true;
  place(pole, -9.2, 1.8, -5.6);
  const strings = [
    bunting(v(-9.2, 3.5, -5.6), v(-3.45, 3.25, STALL_Z + 0.8), 9, 0.5),
    bunting(v(3.45, 3.25, STALL_Z + 0.8), v(10.2, 3.5, -2.9), 10, 0.55),
  ];
  strings.forEach((string, stringIndex) => {
    scene.add(string.group);
    string.flags.forEach((flag, index) => {
      animations.push((time) => {
        flag.rotation.x = Math.sin(time * 2.4 + index * 0.8 + stringIndex) * 0.28;
      });
    });
    scenery.push({ id: `flags-${stringIndex}`, object: string.group, en: 'flags', zh: '彩旗', top: 0, reach: Infinity });
  });
  // 彩旗的标签浮在绳子中间
  strings[0].group.userData.labelAt = v(-6.3, 3.1, -5.2);
  strings[1].group.userData.labelAt = v(6.8, 3.1, -4.2);

  // ---------- 蝴蝶 ----------
  const flutter = (insect: Butterfly, centre: THREE.Vector3, phase: number) => {
    scene.add(insect.group);
    animations.push((time) => {
      const t = time * 0.6 + phase;
      const { position } = insect.group;
      const x = centre.x + Math.cos(t) * 2.4 + Math.cos(t * 2.3) * 0.5;
      const z = centre.z + Math.sin(t * 0.8) * 1.8;
      insect.group.rotation.y = Math.atan2(x - position.x, z - position.z);
      position.set(x, centre.y + Math.sin(t * 2.1) * 0.35, z);
      const flap = Math.sin(time * 18 + phase) * 0.9;
      insect.left.rotation.z = flap;
      insect.right.rotation.z = -flap;
    });
  };
  flutter(butterfly('#f7a8b8'), v(-9.5, 1.3, 6), 0);
  flutter(butterfly('#ffd45e'), v(8, 1.5, 6.5), 2);
  flutter(butterfly('#9fd4f2'), v(-5, 1.8, -2.5), 4);
  flutter(butterfly('#ffffff'), v(14, 1.4, 3.5), 5.5);

  scenery.push(
    { id: 'round-table', object: table, en: 'a table', zh: '桌子', top: 1.1, reach: 2.4 },
    { id: 'sign', object: sign, en: 'Fresh fruit', zh: '新鲜水果', top: 1.7, reach: 2.6 },
    { id: 'home', object: home, en: 'home', zh: '家', top: 5.4, reach: 4.6 },
    { id: 'home-table', object: homeTable, en: 'a table', zh: '桌子', top: 1.2, reach: 2.6 },
  );

  return {
    crates,
    stallBox,
    homeBox,
    redGrapes,
    greenGrapes,
    watermelon,
    scenery,
    circles,
    rects,
    animate(time) {
      for (const animation of animations) animation(time);
    },
  };
}
