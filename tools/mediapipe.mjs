// 把动作识别要用的 wasm 从 node_modules 复制到 public/mediapipe/wasm/，
// 这样它和模型文件一起从自己的网站加载，不依赖国外的 CDN。
// npm run dev / npm run build 之前会自动运行。
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const to = join(root, 'public', 'mediapipe', 'wasm');

mkdirSync(to, { recursive: true });
for (const file of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
  const source = join(from, file);
  const target = join(to, file);
  if (existsSync(target) && statSync(target).size === statSync(source).size) continue;
  copyFileSync(source, target);
  console.log(`已复制 ${file}`);
}
