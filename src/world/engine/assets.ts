import * as THREE from 'three';

/** 一张贴纸图：贴图、宽高比、投影用的材质，以及"这一点是不是透明"的查询 */
export interface Art {
  name: string;
  texture: THREE.Texture;
  /** 宽 / 高 */
  aspect: number;
  /** 让贴纸按轮廓投下影子 */
  depth: THREE.MeshDepthMaterial;
  /** 贴图坐标 (u, v) 处是否不透明，点选时用来忽略贴纸四周的空白 */
  opaque(u: number, v: number): boolean;
}

const MASK_SIZE = 96;
const MASK_ALPHA = 60;

function alphaMask(image: HTMLImageElement): (u: number, v: number) => boolean {
  const scale = MASK_SIZE / Math.max(image.width, image.height);
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height).data;
  return (u, v) => {
    const x = Math.min(width - 1, Math.max(0, Math.floor(u * width)));
    const y = Math.min(height - 1, Math.max(0, Math.floor((1 - v) * height)));
    return pixels[(y * width + x) * 4 + 3] > MASK_ALPHA;
  };
}

async function loadOne(url: string, name: string, anisotropy: number): Promise<Art> {
  const image = new Image();
  image.src = url;
  await image.decode();

  const texture = new THREE.Texture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;

  const depth = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: texture,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });

  return { name, texture, aspect: image.width / image.height, depth, opaque: alphaMask(image) };
}

export async function loadArt(
  baseUrl: string,
  names: string[],
  anisotropy: number,
): Promise<Map<string, Art>> {
  const arts = await Promise.all(
    names.map((name) => loadOne(`${baseUrl}/${name}.png`, name, anisotropy)),
  );
  return new Map(arts.map((art) => [art.name, art]));
}
