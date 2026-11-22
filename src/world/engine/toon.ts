import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** 玩具小镇的配色，取自绘本原画 */
export const PALETTE = {
  grass: '#b5d98a',
  grassDark: '#9ccb74',
  leaf: '#8fc468',
  leafLight: '#a9d47e',
  leafDeep: '#74ad55',
  sand: '#f4e2bc',
  stone: '#e3cfa6',
  stoneGrey: '#d6ccbd',
  wood: '#d8a468',
  woodLight: '#e9bd84',
  woodDark: '#b9824d',
  trunk: '#a9774a',
  cream: '#fbf0d9',
  wall: '#f8e6c3',
  roof: '#ea7f63',
  roofDeep: '#d0664d',
  coral: '#f2766b',
  butter: '#ffd45e',
  mint: '#8fd6b4',
  sky: '#9fd4f2',
  skyDeep: '#6fb4dc',
  lilac: '#c3a3e8',
  pink: '#f7a8b8',
  white: '#ffffff',
  ink: '#5b4636',
};

/** 三段式明暗，让模型有手绘卡通的感觉 */
const gradientMap = (() => {
  const texture = new THREE.DataTexture(new Uint8Array([170, 220, 255]), 3, 1, THREE.RedFormat);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  return texture;
})();

const toonCache = new Map<string, THREE.MeshToonMaterial>();

export function toon(color: string): THREE.MeshToonMaterial {
  let material = toonCache.get(color);
  if (!material) {
    material = new THREE.MeshToonMaterial({ color, gradientMap });
    toonCache.set(color, material);
  }
  return material;
}

export function texturedToon(map: THREE.Texture): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({ map, gradientMap });
}

function solid(mesh: THREE.Mesh): THREE.Mesh {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** 圆角盒子，原点在底面中心 */
export function box(
  width: number,
  height: number,
  depth: number,
  material: THREE.Material | string,
  radius = 0.12,
): THREE.Mesh {
  const geometry = new RoundedBoxGeometry(
    width,
    height,
    depth,
    3,
    Math.min(radius, width / 2, height / 2, depth / 2),
  );
  geometry.translate(0, height / 2, 0);
  return solid(new THREE.Mesh(geometry, typeof material === 'string' ? toon(material) : material));
}

/** 圆柱（或圆台），原点在底面中心 */
export function post(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  color: string,
  segments = 18,
): THREE.Mesh {
  const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments);
  geometry.translate(0, height / 2, 0);
  return solid(new THREE.Mesh(geometry, toon(color)));
}

export function ball(radius: number, color: string, detail = 2): THREE.Mesh {
  return solid(new THREE.Mesh(new THREE.IcosahedronGeometry(radius, detail), toon(color)));
}

/** 用画布画一张贴图 */
export function paint(
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D, width: number, height: number) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** 可以平铺的贴图 */
export function tile(
  size: number,
  repeatX: number,
  repeatY: number,
  draw: (context: CanvasRenderingContext2D, size: number) => void,
): THREE.CanvasTexture {
  const texture = paint(size, size, (context) => draw(context, size));
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return texture;
}

/** 固定种子的随机数，保证每次打开世界长得一样 */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
