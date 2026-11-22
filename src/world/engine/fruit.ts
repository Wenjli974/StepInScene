import * as THREE from 'three';
import { canvasTexture, glossy, matte } from './kit';

/** 一个个的 3D 水果。原点都在水果的中心。 */

export type FruitKind =
  | 'banana'
  | 'green-apple'
  | 'yellow-apple'
  | 'red-apple'
  | 'orange'
  | 'red-grapes'
  | 'green-grapes'
  | 'watermelon';

/** 水果放在平面上时，中心离平面有多高 */
export const REST: Record<FruitKind, number> = {
  banana: 0.06,
  'green-apple': 0.135,
  'yellow-apple': 0.135,
  'red-apple': 0.135,
  orange: 0.15,
  'red-grapes': 0.2,
  'green-grapes': 0.2,
  watermelon: 0.4,
};

const COLOR = {
  'green-apple': '#a8d24f',
  'yellow-apple': '#f7d657',
  'red-apple': '#e65a4f',
  orange: '#f79b2f',
  banana: '#f8d84a',
  'red-grapes': '#a03e63',
  'green-grapes': '#bcd95c',
  stem: '#8a6238',
  leaf: '#6dab3c',
};

const ball = new THREE.SphereGeometry(1, 20, 14);
const stemShape = new THREE.CylinderGeometry(0.012, 0.016, 0.09, 6);

function sphere(color: string, x: number, y: number, z: number): THREE.Mesh {
  const mesh = new THREE.Mesh(ball, glossy(color));
  mesh.scale.set(x, y, z);
  return mesh;
}

function stem(y: number): THREE.Mesh {
  const mesh = new THREE.Mesh(stemShape, matte(COLOR.stem));
  mesh.position.y = y;
  return mesh;
}

function leaf(x: number, y: number): THREE.Mesh {
  const mesh = sphere(COLOR.leaf, 0.06, 0.012, 0.032);
  mesh.position.set(x, y, 0);
  mesh.rotation.z = 0.5;
  return mesh;
}

function apple(color: string): THREE.Group {
  const group = new THREE.Group();
  group.add(sphere(color, 0.15, 0.135, 0.15), stem(0.15), leaf(0.055, 0.17));
  return group;
}

function orange(): THREE.Group {
  const group = new THREE.Group();
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.02, 8), matte(COLOR.leaf));
  cap.position.y = 0.15;
  group.add(sphere(COLOR.orange, 0.15, 0.15, 0.15), cap);
  return group;
}

let bananaShape: THREE.BufferGeometry | null = null;

/** 一根弯弯的管子，两头收细 */
function bananaGeometry(): THREE.BufferGeometry {
  if (bananaShape) return bananaShape;
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.26, 0, 0),
    new THREE.Vector3(0, 0.2, 0),
    new THREE.Vector3(0.26, 0, 0),
  );
  const rings = 16;
  const sides = 8;
  const geometry = new THREE.TubeGeometry(curve, rings, 0.062, sides, false);
  const position = geometry.attributes.position;
  const centre = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  for (let ring = 0; ring <= rings; ring++) {
    const along = ring / rings;
    curve.getPointAt(along, centre);
    const taper = 0.32 + 0.68 * Math.sin(Math.PI * along) ** 0.55;
    for (let side = 0; side <= sides; side++) {
      const index = ring * (sides + 1) + side;
      vertex.fromBufferAttribute(position, index).sub(centre).multiplyScalar(taper).add(centre);
      position.setXYZ(index, vertex.x, vertex.y, vertex.z);
    }
  }
  geometry.computeVertexNormals();
  bananaShape = geometry;
  return geometry;
}

function banana(): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(bananaGeometry(), glossy(COLOR.banana));
  const tip = sphere('#6b4a2a', 0.024, 0.024, 0.024);
  tip.position.set(0.262, 0, 0);
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.07, 6), matte('#9a8a3a'));
  stalk.position.set(-0.285, -0.012, 0);
  stalk.rotation.z = -0.9;
  group.add(body, tip, stalk);
  return group;
}

/** 一串葡萄：从上到下一圈圈变小 */
const GRAPE_ROWS = [
  { y: 0.1, count: 6, ring: 0.115 },
  { y: 0.11, count: 1, ring: 0 },
  { y: 0.01, count: 5, ring: 0.09 },
  { y: -0.08, count: 3, ring: 0.06 },
  { y: -0.16, count: 1, ring: 0 },
];

function grapes(color: string): THREE.Group {
  const group = new THREE.Group();
  for (const [rowIndex, row] of GRAPE_ROWS.entries()) {
    for (let i = 0; i < row.count; i++) {
      const angle = (i / row.count) * Math.PI * 2 + rowIndex * 0.6;
      const berry = sphere(color, 0.062, 0.062, 0.062);
      berry.position.set(Math.cos(angle) * row.ring, row.y, Math.sin(angle) * row.ring);
      group.add(berry);
    }
  }
  group.add(stem(0.2), leaf(0.05, 0.19));
  return group;
}

let melonSkin: THREE.Texture | null = null;

function watermelon(): THREE.Group {
  melonSkin ??= canvasTexture(512, 128, (ctx) => {
    ctx.fillStyle = '#62b352';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#2f7f3d';
    ctx.lineWidth = 20;
    ctx.lineCap = 'round';
    const stripes = 9;
    for (let stripe = 0; stripe < stripes; stripe++) {
      const x = ((stripe + 0.5) / stripes) * 512;
      ctx.beginPath();
      for (let y = 0; y <= 128; y += 8) {
        ctx.lineTo(x + Math.sin(y / 9 + stripe * 2) * 7, y);
      }
      ctx.stroke();
    }
  });
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 20),
    new THREE.MeshStandardMaterial({ map: melonSkin, roughness: 0.5 }),
  );
  // 条纹从一头连到另一头，所以把南北极放倒
  body.rotation.z = Math.PI / 2;
  body.scale.set(0.4, 0.47, 0.4);
  group.add(body);
  return group;
}

export function makeFruit(kind: FruitKind): THREE.Group {
  const fruit = build(kind);
  fruit.traverse((child) => {
    if (child instanceof THREE.Mesh) child.castShadow = true;
  });
  return fruit;
}

function build(kind: FruitKind): THREE.Group {
  switch (kind) {
    case 'banana':
      return banana();
    case 'orange':
      return orange();
    case 'watermelon':
      return watermelon();
    case 'red-grapes':
    case 'green-grapes':
      return grapes(COLOR[kind]);
    default:
      return apple(COLOR[kind]);
  }
}
