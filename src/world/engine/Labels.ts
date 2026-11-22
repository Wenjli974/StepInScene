import * as THREE from 'three';

/**
 * 跟着 3D 物体走的网页标签：对话气泡、单词牌、"点我"、数数的数字。
 * 外层 div 由这里每帧摆位置，里面的内容可以自己带 CSS 动画。
 */

export type Anchor = (out: THREE.Vector3) => THREE.Vector3;

export interface Label {
  element: HTMLElement;
  remove(): void;
}

interface Entry {
  holder: HTMLElement;
  anchor: Anchor;
  /** 贴着屏幕边缘时往里收，不跑到画面外 */
  keepInside: boolean;
}

const DESIGN = { width: 1600, height: 900 };
const SIDE_BAR = 172; // 两侧栏（购物清单、老师工具）的宽度，标签不盖住它们
const TOP_BAR = 84; // 顶栏的高度

export class Labels {
  private entries: Entry[] = [];
  private readonly point = new THREE.Vector3();

  constructor(
    private readonly layer: HTMLElement,
    private readonly camera: THREE.Camera,
  ) {}

  add(className: string, html: string, anchor: Anchor, keepInside = false): Label {
    const holder = document.createElement('div');
    holder.className = 'w-label';
    holder.style.visibility = 'hidden';
    const element = document.createElement('div');
    element.className = className;
    element.innerHTML = html;
    holder.appendChild(element);
    this.layer.appendChild(holder);

    const entry: Entry = { holder, anchor, keepInside };
    this.entries.push(entry);
    return {
      element,
      remove: () => {
        holder.remove();
        this.entries = this.entries.filter((candidate) => candidate !== entry);
      },
    };
  }

  /** fit 是界面相对 1600x900 设计稿的缩放比例 */
  update(width: number, height: number, fit: number): void {
    for (const { holder, anchor, keepInside } of this.entries) {
      const point = anchor(this.point).project(this.camera);
      if (point.z > 1) {
        holder.style.visibility = 'hidden';
        continue;
      }
      let x = (point.x * 0.5 + 0.5) * width;
      let y = (-point.y * 0.5 + 0.5) * height;
      if (keepInside) {
        // 界面（1600x900 的设计稿）居中盖在画面上：标签留在两侧栏和顶栏之间
        const side = (width - DESIGN.width * fit) / 2 + SIDE_BAR * fit;
        const top = (height - DESIGN.height * fit) / 2 + TOP_BAR * fit;
        const half = (holder.offsetWidth * fit) / 2;
        const wanted = x;
        x = Math.min(Math.max(x, side + half), width - side - half);
        y = Math.max(y, holder.offsetHeight * fit + top);
        // 气泡挪了位置，小尾巴还要指着说话的人
        const reach = holder.offsetWidth / 2 - 48;
        const shift = Math.min(Math.max((wanted - x) / fit, -reach), reach);
        holder.style.setProperty('--shift', `${shift}px`);
      }
      holder.style.visibility = 'visible';
      holder.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%) scale(${fit})`;
    }
  }

  clear(): void {
    for (const { holder } of this.entries) holder.remove();
    this.entries = [];
  }
}
