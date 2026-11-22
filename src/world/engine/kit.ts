import * as THREE from 'three';

/** 搭场景用的小工具：材质、方块、画布贴图、固定的随机数 */

const materials = new Map<string, THREE.MeshStandardMaterial>();

/** 哑光的纯色材质。同一种颜色只建一份。 */
export function matte(color: string, roughness = 0.92): THREE.MeshStandardMaterial {
  const key = `${color}|${roughness}`;
  let material = materials.get(key);
  if (!material) {
    material = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
    materials.set(key, material);
  }
  return material;
}

/** 带一点光泽，用在水果上 */
export const glossy = (color: string) => matte(color, 0.5);

/** 两面都能看见的薄片（彩旗、遮阳棚的花边） */
export function sheet(color: string): THREE.MeshStandardMaterial {
  const key = `${color}|sheet`;
  let material = materials.get(key);
  if (!material) {
    material = new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide });
    materials.set(key, material);
  }
  return material;
}

export function box(
  width: number,
  height: number,
  depth: number,
  color: string,
  x = 0,
  y = 0,
  z = 0,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), matte(color));
  mesh.position.set(x, y, z);
  return mesh;
}

/** 让一组东西既投下影子，也接住影子 */
export function solid<T extends THREE.Object3D>(object: T): T {
  object.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return object;
}

export function canvasTexture(
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** 固定种子的随机数：每次进入小镇，石头、花、树的位置都一样 */
export function rng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
