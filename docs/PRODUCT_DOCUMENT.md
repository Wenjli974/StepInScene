# 🎮 EngWorld - 3D沙盒英语学习游戏

## 产品设计文档 v1.0 (MVP)

---

## 📋 目录

1. [项目概述](#1-项目概述)
2. [设计参考分析](#2-设计参考分析)
3. [核心功能设计](#3-核心功能设计)
4. [技术架构](#4-技术架构)
5. [场景与资源设计](#5-场景与资源设计)
6. [交互流程设计](#6-交互流程设计)
7. [词汇内容设计](#7-词汇内容设计)
8. [手势交互设计](#8-手势交互设计)
9. [开发计划](#9-开发计划)
10. [待确认事项](#10-待确认事项)

---

## 1. 项目概述

### 1.1 产品愿景

**EngWorld** 是一款基于 Web 的 3D 沙盒英语学习游戏。玩家在一个生动的交通场景中自由探索，通过与 NPC 互动（对话、填空、语音）学习英语单词。

### 1.2 目标用户

- 小学生（6-12岁）
- 英语初学者
- 需要趣味化学习交通/旅行词汇的学习者

### 1.3 核心价值

| 传统学习 | EngWorld |
|---------|----------|
| 静态图片+音频 | 3D沉浸式场景 |
| 被动听读 | 主动探索互动 |
| 单一练习方式 | 对话+填空+语音多模态 |
| 缺乏反馈 | 即时视觉/听觉反馈 |

### 1.4 MVP 范围

- ✅ 1个完整场景（交通/火车站）
- ✅ 5-8个可互动NPC
- ✅ 8个核心单词学习
- ✅ 3种互动模式（对话/填空/语音）
- ✅ 玩家自由移动
- ✅ 基础手势交互
- ❌ 多场景（后续版本）
- ❌ 用户系统/存档（后续版本）
- ❌ 多人模式（后续版本）

---

## 2. 设计参考分析

### 2.1 原始教材分析

基于提供的课件图片，我提取以下设计要素：

#### 美术风格特征

```
┌─────────────────────────────────────────────────────────┐
│                    美术风格定义                          │
├─────────────────────────────────────────────────────────┤
│  类型：卡通渲染 + 低多边形混合风格                        │
│  色彩：明亮饱和、对比强烈（蓝天、绿草、彩色车辆）          │
│  人物：圆润Q版比例、夸张表情、标志性服装                  │
│  场景：简洁几何形状、清晰层次、干净背景                   │
│  氛围：友好、活泼、适合儿童                              │
└─────────────────────────────────────────────────────────┘
```

#### 场景元素

| 区域 | 元素 | 对应单词 |
|-----|------|---------|
| 道路区 | 黄色出租车 | taxi |
| 道路区 | 白色救护车 | ambulance |
| 道路区 | 多辆汽车排队 | traffic |
| 道路区 | 高速公路 | motorway |
| 道路区 | 自行车 | bicycle |
| 站台区 | 红色火车 | railway |
| 站台区 | 等车的人群 | passengers |
| 站台区 | 站台地面 | platform |

#### NPC角色设计

| 角色 | 外观特征 | 位置 | 互动功能 |
|-----|---------|------|---------|
| 警察 | 蓝色制服、帽子 | 站台中央 | 问路对话 |
| 小丑 | 彩色服装、红鼻子 | 站台右侧 | 猜词游戏 |
| 女游客 | 粉色衣服、行李箱 | 站台左侧 | 词汇问答 |
| 商务男士 | 西装、公文包 | 站台等候 | 填空练习 |
| 学生 | 背包、休闲装 | 站台边缘 | 对话练习 |
| 司机 | 在出租车内 | 道路区 | 交通词汇 |

---

## 3. 核心功能设计

### 3.1 功能架构图

```
                    ┌─────────────────────┐
                    │     EngWorld        │
                    │    3D沙盒游戏       │
                    └──────────┬──────────┘
                               │
        ┌──────────────────────┼──────────────────────┐
        │                      │                      │
        ▼                      ▼                      ▼
┌───────────────┐    ┌───────────────┐    ┌───────────────┐
│   场景系统     │    │   交互系统     │    │   学习系统    │
├───────────────┤    ├───────────────┤    ├───────────────┤
│ • 3D场景渲染  │    │ • 点击交互     │    │ • 单词卡片    │
│ • 玩家移动    │    │ • 对话系统     │    │ • 填空练习    │
│ • 摄像机控制  │    │ • 手势识别     │    │ • 语音识别    │
│ • NPC管理     │    │ • UI面板       │    │ • 发音播放    │
└───────────────┘    └───────────────┘    └───────────────┘
```

### 3.2 玩家移动系统

#### 控制方式

| 输入方式 | 操作 | 说明 |
|---------|------|------|
| **键盘** | WASD / 方向键 | 角色前后左右移动 |
| **鼠标** | 点击地面 | 角色自动寻路到目标点 |
| **触屏** | 虚拟摇杆 | 移动端控制（可选） |
| **手势** | 挥手 | 向NPC打招呼触发对话 |

#### 移动特性

- 第三人称视角，摄像机跟随玩家
- 玩家可在道路区和站台区自由行走
- 接近NPC时显示交互提示
- 平滑的移动动画

### 3.3 NPC交互系统

#### 交互触发流程

```
     玩家接近NPC（3米内）
            │
            ▼
    ┌───────────────┐
    │  显示交互提示  │  💬 "点击对话" / "挥手打招呼"
    └───────┬───────┘
            │
            ▼
    ┌───────────────┐
    │  点击/手势触发 │
    └───────┬───────┘
            │
            ▼
    ┌───────────────┐
    │  NPC转向玩家   │
    │  播放问候动画  │
    └───────┬───────┘
            │
            ▼
    ┌───────────────┐
    │  打开对话面板  │
    └───────────────┘
```

### 3.4 学习交互模式

#### 模式一：对话学习

```
┌─────────────────────────────────────────────────────┐
│                    对话面板                          │
├─────────────────────────────────────────────────────┤
│                                                     │
│   👮 Police Officer:                                │
│   "Hello! How do you usually get to school?"        │
│                                                     │
│   ─────────────────────────────────────────────     │
│                                                     │
│   选择回答:                                          │
│   ┌─────────────┐  ┌─────────────┐                  │
│   │  By taxi    │  │  By train   │                  │
│   └─────────────┘  └─────────────┘                  │
│   ┌─────────────┐  ┌─────────────┐                  │
│   │  By bicycle │  │  On foot    │                  │
│   └─────────────┘  └─────────────┘                  │
│                                                     │
│   🔊 [播放音频]     📖 [查看翻译]                    │
│                                                     │
└─────────────────────────────────────────────────────┘
```

#### 模式二：填空练习

```
┌─────────────────────────────────────────────────────┐
│                    填空练习                          │
├─────────────────────────────────────────────────────┤
│                                                     │
│   🤡 Clown:                                         │
│   "Let's play a word game!"                         │
│                                                     │
│   ─────────────────────────────────────────────     │
│                                                     │
│   填写单词:                                          │
│                                                     │
│   I see a [________] on the road and               │
│   there's lots of traffic.                          │
│                                                     │
│   提示: 🚕 (图片提示)                                │
│                                                     │
│   ┌─────────────────────────────────┐               │
│   │  输入: taxi                      │  ✓ 正确!     │
│   └─────────────────────────────────┘               │
│                                                     │
│   🎤 [语音输入]     ⌨️ [键盘输入]                    │
│                                                     │
└─────────────────────────────────────────────────────┘
```

#### 模式三：猜词游戏

```
┌─────────────────────────────────────────────────────┐
│                    猜词游戏                          │
├─────────────────────────────────────────────────────┤
│                                                     │
│   🤡 Clown:                                         │
│   "Guess the word!"                                 │
│                                                     │
│   ─────────────────────────────────────────────     │
│                                                     │
│   描述:                                              │
│   "It's when there are a lot of cars               │
│    and lorries on the road."                        │
│                                                     │
│   你的答案:                                          │
│   ┌─────────────────────────────────┐               │
│   │  🎤 按住说话: "Traffic"          │               │
│   └─────────────────────────────────┘               │
│                                                     │
│   🔊 [重听描述]     💡 [显示提示]                    │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### 3.5 语音交互系统

#### 技术方案

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   用户说话       │ ──▶ │  Web Speech API │ ──▶ │   文字匹配      │
│   🎤             │     │  语音转文字     │     │   正确性判断    │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                                                        │
                                                        ▼
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   视觉反馈       │ ◀── │   结果处理      │ ◀── │   相似度计算    │
│   ✓/✗ 动画      │     │   积分奖励      │     │   (Levenshtein) │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

#### 发音播放

- 使用 Web Speech Synthesis API 或预录制音频
- 支持单词和整句发音
- 可调节语速

---

## 4. 技术架构

### 4.1 技术栈选择

```
┌─────────────────────────────────────────────────────────────────┐
│                        前端技术栈                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   框架层:     React 18 + TypeScript                             │
│               ↓                                                 │
│   3D引擎:     Three.js + React Three Fiber                      │
│               ↓                                                 │
│   物理引擎:   Rapier (WASM高性能物理)                            │
│               ↓                                                 │
│   动画库:     Three.js AnimationMixer + Framer Motion           │
│               ↓                                                 │
│   手势识别:   MediaPipe Hands (Google)                          │
│               ↓                                                 │
│   语音API:    Web Speech API (浏览器原生)                        │
│               ↓                                                 │
│   状态管理:   Zustand (轻量级)                                   │
│               ↓                                                 │
│   构建工具:   Vite                                               │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 4.2 为什么选择这些技术？

| 技术 | 选择理由 |
|-----|---------|
| **React + TypeScript** | 类型安全、组件化、生态丰富 |
| **React Three Fiber** | React方式写Three.js，开发效率高 |
| **Rapier物理引擎** | WASM实现，性能优秀，支持碰撞检测 |
| **MediaPipe Hands** | Google开源，手势识别精准，浏览器运行 |
| **Web Speech API** | 浏览器原生支持，无需后端，免费 |
| **Zustand** | 简单轻量，适合游戏状态管理 |
| **Vite** | 快速热更新，开发体验好 |

### 4.3 项目结构

```
EngGame/
├── public/
│   ├── models/              # 3D模型文件 (.glb/.gltf)
│   │   ├── characters/      # 角色模型
│   │   │   ├── player.glb
│   │   │   ├── police.glb
│   │   │   ├── clown.glb
│   │   │   └── ...
│   │   ├── vehicles/        # 交通工具模型
│   │   │   ├── taxi.glb
│   │   │   ├── ambulance.glb
│   │   │   ├── train.glb
│   │   │   └── ...
│   │   └── environment/     # 环境模型
│   │       ├── road.glb
│   │       ├── platform.glb
│   │       └── ...
│   ├── audio/               # 音频文件
│   │   ├── words/           # 单词发音
│   │   └── effects/         # 音效
│   └── textures/            # 贴图
│
├── src/
│   ├── components/          # React组件
│   │   ├── Game/            # 游戏主容器
│   │   │   ├── Game.tsx
│   │   │   └── GameCanvas.tsx
│   │   ├── Scene/           # 场景相关
│   │   │   ├── Environment.tsx
│   │   │   ├── Ground.tsx
│   │   │   └── Lighting.tsx
│   │   ├── Characters/      # 角色组件
│   │   │   ├── Player.tsx
│   │   │   ├── NPC.tsx
│   │   │   └── NPCManager.tsx
│   │   ├── Vehicles/        # 交通工具
│   │   │   ├── Taxi.tsx
│   │   │   ├── Ambulance.tsx
│   │   │   └── Train.tsx
│   │   ├── UI/              # 界面组件
│   │   │   ├── DialogPanel.tsx
│   │   │   ├── FillBlankPanel.tsx
│   │   │   ├── GuessWordPanel.tsx
│   │   │   ├── WordCard.tsx
│   │   │   └── HUD.tsx
│   │   └── Gestures/        # 手势组件
│   │       ├── HandTracker.tsx
│   │       └── GestureHandler.tsx
│   │
│   ├── hooks/               # 自定义Hooks
│   │   ├── usePlayer.ts
│   │   ├── useNPCInteraction.ts
│   │   ├── useSpeechRecognition.ts
│   │   ├── useSpeechSynthesis.ts
│   │   └── useGestures.ts
│   │
│   ├── stores/              # 状态管理
│   │   ├── gameStore.ts     # 游戏状态
│   │   ├── learningStore.ts # 学习进度
│   │   └── uiStore.ts       # UI状态
│   │
│   ├── data/                # 数据文件
│   │   ├── vocabulary.ts    # 单词库
│   │   ├── dialogues.ts     # 对话脚本
│   │   └── npcConfig.ts     # NPC配置
│   │
│   ├── utils/               # 工具函数
│   │   ├── audioManager.ts
│   │   ├── stringMatch.ts   # 字符串相似度
│   │   └── helpers.ts
│   │
│   ├── types/               # TypeScript类型
│   │   └── index.ts
│   │
│   ├── styles/              # 样式文件
│   │   └── global.css
│   │
│   ├── App.tsx
│   └── main.tsx
│
├── docs/                    # 文档
│   └── PRODUCT_DOCUMENT.md
│
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

### 4.4 核心数据结构

```typescript
// types/index.ts

// 单词数据
interface Word {
  id: string;
  english: string;          // 英文单词
  chinese: string;          // 中文翻译
  phonetic: string;         // 音标
  audioUrl: string;         // 发音音频
  imageUrl?: string;        // 配图
  category: 'transport' | 'place' | 'people';
}

// NPC配置
interface NPCConfig {
  id: string;
  name: string;
  model: string;            // 模型路径
  position: [number, number, number];
  rotation: number;
  interactionType: 'dialogue' | 'fillblank' | 'guessword';
  dialogues: Dialogue[];
  relatedWords: string[];   // 关联的单词ID
}

// 对话数据
interface Dialogue {
  id: string;
  speaker: 'npc' | 'player';
  text: string;
  translation?: string;
  audioUrl?: string;
  options?: DialogueOption[];  // 玩家选项
  nextDialogueId?: string;
}

// 对话选项
interface DialogueOption {
  text: string;
  isCorrect: boolean;
  nextDialogueId: string;
}

// 填空题
interface FillBlankQuestion {
  id: string;
  sentence: string;         // 带 [____] 的句子
  answer: string;           // 正确答案
  hint?: string;            // 提示
  imageHint?: string;       // 图片提示
}

// 猜词题
interface GuessWordQuestion {
  id: string;
  description: string;      // 描述
  answer: string;           // 答案单词
  acceptableAnswers: string[]; // 可接受的答案变体
}

// 游戏状态
interface GameState {
  currentScene: string;
  playerPosition: [number, number, number];
  activeNPC: string | null;
  interactionMode: 'explore' | 'dialogue' | 'fillblank' | 'guessword';
  learnedWords: string[];
  score: number;
}
```

---

## 5. 场景与资源设计

### 5.1 场景布局

```
┌─────────────────────────────────────────────────────────────────────┐
│                           天空背景                                   │
│                      (渐变蓝色 + 白云)                               │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│    ┌─────────────────────────────────────────────────────────┐      │
│    │                      道路区域                            │      │
│    │   ┌─────┐  ┌─────┐  ┌─────┐  ┌─────┐                    │      │
│    │   │TAXI │  │ CAR │  │ CAR │  │AMBU-│     🚲 bicycle     │      │
│    │   │ 🚕  │  │     │  │     │  │LANCE│                    │      │
│    │   └─────┘  └─────┘  └─────┘  └─────┘                    │      │
│    │   ═══════════════════════════════════════ motorway      │      │
│    └─────────────────────────────────────────────────────────┘      │
│                                                                     │
│    ┌─────────────────────────────────────────────────────────┐      │
│    │                      站台区域                            │      │
│    │                                                         │      │
│    │    👩‍💼     👮     🧑‍💼     🤡     🎒                       │      │
│    │   女游客  警察   商务男  小丑   学生     ← NPC角色         │      │
│    │                                                         │      │
│    │   ════════════════════════════════════ platform         │      │
│    │                                                         │      │
│    │   ┌───────────────────────────────────────────────┐     │      │
│    │   │              🚂 TRAIN                         │     │      │
│    │   │              railway                          │     │      │
│    │   └───────────────────────────────────────────────┘     │      │
│    │                                                         │      │
│    └─────────────────────────────────────────────────────────┘      │
│                                                                     │
│    🧍 ← 玩家角色 (可自由移动)                                        │
│                                                                     │
│    ┌───────────────────────────────────────────────────────────┐    │
│    │                    草地/装饰区域                           │    │
│    │   🌳  🌲  🌳  🪨  🌲  🌳  🪨  🌳  🌲                        │    │
│    └───────────────────────────────────────────────────────────┘    │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### 5.2 3D模型规格

| 类别 | 模型 | 格式 | 面数建议 | 说明 |
|-----|------|-----|---------|------|
| 角色 | Player | .glb | < 5000 | 卡通风格，带骨骼动画 |
| NPC | Police, Clown等 | .glb | < 3000 | 简化版，关键特征明显 |
| 车辆 | Taxi, Ambulance | .glb | < 2000 | Low-poly卡通风格 |
| 环境 | Road, Platform | .glb | < 1000 | 简单几何体 |
| 火车 | Train | .glb | < 3000 | 红色卡通火车 |

### 5.3 资源获取方案

| 来源 | 推荐程度 | 说明 |
|-----|---------|------|
| **Sketchfab** | ⭐⭐⭐⭐⭐ | 大量免费CC协议模型，有卡通风格 |
| **Poly Pizza** | ⭐⭐⭐⭐⭐ | 专注Low-poly风格，完全免费 |
| **Kenney Assets** | ⭐⭐⭐⭐ | 高质量游戏资源包 |
| **Quaternius** | ⭐⭐⭐⭐ | 优质卡通角色模型 |
| **自制 (Blender)** | ⭐⭐⭐ | 完全自定义，需要建模技能 |

---

## 6. 交互流程设计

### 6.1 主游戏流程

```
                    ┌───────────────┐
                    │   游戏加载     │
                    └───────┬───────┘
                            │
                            ▼
                    ┌───────────────┐
                    │   场景初始化   │
                    │  显示欢迎动画  │
                    └───────┬───────┘
                            │
                            ▼
              ┌─────────────────────────────┐
              │                             │
              ▼                             │
      ┌───────────────┐                     │
      │   自由探索     │                     │
      │  移动、观察    │                     │
      └───────┬───────┘                     │
              │                             │
              ▼                             │
      ┌───────────────┐     否              │
      │  接近NPC？     │ ─────────────────────┘
      └───────┬───────┘
              │ 是
              ▼
      ┌───────────────┐
      │  显示互动提示  │
      │  "点击对话"   │
      └───────┬───────┘
              │
              ▼
      ┌───────────────┐     否
      │  触发互动？    │ ─────────────────────┐
      │ (点击/手势)   │                       │
      └───────┬───────┘                       │
              │ 是                            │
              ▼                               │
      ┌───────────────┐                       │
      │  进入学习模式  │                       │
      │ 对话/填空/猜词 │                       │
      └───────┬───────┘                       │
              │                               │
              ▼                               │
      ┌───────────────┐                       │
      │  完成学习任务  │                       │
      │  获得积分奖励  │                       │
      └───────┬───────┘                       │
              │                               │
              ▼                               │
      ┌───────────────┐                       │
      │  返回探索模式  │ ◀─────────────────────┘
      └───────────────┘
```

### 6.2 对话交互流程

```
     NPC说话（显示文字 + 播放音频）
                │
                ▼
    ┌─────────────────────┐
    │  显示选项/输入框     │
    └──────────┬──────────┘
               │
     ┌─────────┴─────────┐
     │                   │
     ▼                   ▼
┌─────────┐        ┌─────────┐
│ 选择选项 │        │ 语音输入 │
└────┬────┘        └────┬────┘
     │                  │
     └─────────┬────────┘
               │
               ▼
       ┌──────────────┐
       │  判断正确性   │
       └──────┬───────┘
              │
    ┌─────────┴─────────┐
    │                   │
    ▼                   ▼
┌─────────┐        ┌─────────┐
│  正确    │        │  错误    │
├─────────┤        ├─────────┤
│ ✓ 动画  │        │ ✗ 提示  │
│ 积分+10 │        │ 重试/跳过│
│ 进入下一 │        │         │
└─────────┘        └─────────┘
```

---

## 7. 词汇内容设计

### 7.1 MVP单词列表

基于参考图片课件，MVP版本包含以下8个核心单词：

| # | 单词 | 音标 | 中文 | 例句 |
|---|------|-----|------|-----|
| 1 | **motorway** | /ˈməʊtəweɪ/ | 高速公路 | We're in the car on the motorway. |
| 2 | **taxi** | /ˈtæksi/ | 出租车 | I see a taxi on the road. |
| 3 | **traffic** | /ˈtræfɪk/ | 交通/车流 | There's lots of traffic. |
| 4 | **ambulance** | /ˈæmbjələns/ | 救护车 | I see an ambulance. |
| 5 | **bicycle** | /ˈbaɪsɪkl/ | 自行车 | I see a bicycle. |
| 6 | **railway** | /ˈreɪlweɪ/ | 铁路 | There's my train at the railway station. |
| 7 | **passengers** | /ˈpæsɪndʒəz/ | 乘客 | There are passengers on the platform. |
| 8 | **platform** | /ˈplætfɔːm/ | 站台 | There are passengers on the platform. |

### 7.2 对话脚本示例

```typescript
// data/dialogues.ts

export const policeDialogues: Dialogue[] = [
  {
    id: 'police_greeting',
    speaker: 'npc',
    text: "Hello! Welcome to the railway station.",
    translation: "你好！欢迎来到火车站。",
    nextDialogueId: 'police_question_1'
  },
  {
    id: 'police_question_1',
    speaker: 'npc',
    text: "How do you usually get to school?",
    translation: "你通常怎么去上学？",
    options: [
      { text: "By taxi", isCorrect: true, nextDialogueId: 'police_response_taxi' },
      { text: "By train", isCorrect: true, nextDialogueId: 'police_response_train' },
      { text: "By bicycle", isCorrect: true, nextDialogueId: 'police_response_bicycle' },
      { text: "On foot", isCorrect: true, nextDialogueId: 'police_response_foot' }
    ]
  },
  {
    id: 'police_response_taxi',
    speaker: 'npc',
    text: "By taxi! That's convenient. Can you spell 'taxi'?",
    translation: "坐出租车！那很方便。你能拼写'taxi'吗？",
    nextDialogueId: 'police_spell_taxi'
  },
  // ... 更多对话
];
```

### 7.3 填空题设计

```typescript
// data/fillblank.ts

export const fillBlankQuestions: FillBlankQuestion[] = [
  {
    id: 'fb_1',
    sentence: "I see a [____] on the road.",
    answer: "taxi",
    hint: "A yellow car you can hire",
    imageHint: "/images/taxi_hint.png"
  },
  {
    id: 'fb_2',
    sentence: "There's lots of [____] on the motorway.",
    answer: "traffic",
    hint: "Many cars and lorries"
  },
  {
    id: 'fb_3',
    sentence: "The [____] are waiting on the platform.",
    answer: "passengers",
    hint: "People who travel on a train"
  },
  // ... 更多填空题
];
```

### 7.4 猜词题设计

```typescript
// data/guessword.ts

export const guessWordQuestions: GuessWordQuestion[] = [
  {
    id: 'gw_1',
    description: "It's when there are a lot of cars and lorries on the road.",
    answer: "traffic",
    acceptableAnswers: ["traffic", "traffics", "the traffic"]
  },
  {
    id: 'gw_2',
    description: "It's a yellow car that you can pay to take you somewhere.",
    answer: "taxi",
    acceptableAnswers: ["taxi", "a taxi", "the taxi", "cab"]
  },
  {
    id: 'gw_3',
    description: "It's a vehicle with flashing lights that takes sick people to hospital.",
    answer: "ambulance",
    acceptableAnswers: ["ambulance", "an ambulance", "the ambulance"]
  },
  {
    id: 'gw_4',
    description: "It's the place where you wait for a train.",
    answer: "platform",
    acceptableAnswers: ["platform", "the platform", "a platform"]
  },
  // ... 更多猜词题
];
```

---

## 8. 手势交互设计

### 8.1 技术实现方案

使用 **MediaPipe Hands** 实现浏览器端手势识别：

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   摄像头     │ ──▶ │  MediaPipe  │ ──▶ │   手势判断   │ ──▶ │   游戏响应   │
│   视频流     │     │  Hands API  │     │   21关键点   │     │   触发动作   │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
```

### 8.2 MVP支持的手势

| 手势 | 识别方式 | 游戏功能 | 优先级 |
|-----|---------|---------|-------|
| 👋 **挥手** | 手掌张开+左右移动 | 向NPC打招呼/开始对话 | P0 |
| 👍 **点赞** | 拇指竖起+其他手指握拳 | 确认/选择正确 | P1 |
| 👎 **反对** | 拇指向下 | 取消/跳过 | P2 |
| ✋ **停止** | 手掌向前张开+静止 | 暂停游戏 | P2 |
| ☝️ **指向** | 食指伸出 | 选择选项（指向UI） | P1 |

### 8.3 手势识别代码示例

```typescript
// hooks/useGestures.ts

import { Hands, Results } from '@mediapipe/hands';

export function useGestures(onGesture: (gesture: GestureType) => void) {
  const handsRef = useRef<Hands | null>(null);
  
  useEffect(() => {
    const hands = new Hands({
      locateFile: (file) => 
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });
    
    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.5,
    });
    
    hands.onResults((results: Results) => {
      if (results.multiHandLandmarks?.[0]) {
        const gesture = detectGesture(results.multiHandLandmarks[0]);
        if (gesture) onGesture(gesture);
      }
    });
    
    handsRef.current = hands;
    return () => hands.close();
  }, [onGesture]);
  
  return handsRef;
}

function detectGesture(landmarks: NormalizedLandmark[]): GestureType | null {
  // 检测挥手：手掌张开 + 水平移动
  const isOpenPalm = checkOpenPalm(landmarks);
  const isWaving = checkHorizontalMovement(landmarks);
  
  if (isOpenPalm && isWaving) return 'wave';
  
  // 检测点赞：拇指竖起
  if (checkThumbsUp(landmarks)) return 'thumbsUp';
  
  // 检测指向：食指伸出
  if (checkPointing(landmarks)) return 'point';
  
  return null;
}
```

### 8.4 手势使用场景

```
场景1：遇到NPC
┌──────────────────────────────────────┐
│                                      │
│     👮 NPC (等待中)                   │
│                                      │
│     💬 "挥手打招呼开始对话"            │
│                                      │
│         🧍 玩家                       │
│         👋 (挥手)                     │
│                                      │
└──────────────────────────────────────┘
          │
          ▼ 识别到挥手手势
┌──────────────────────────────────────┐
│                                      │
│     👮 NPC: "Hello! Nice to meet you!│
│                                      │
│     [开始对话...]                     │
│                                      │
└──────────────────────────────────────┘


场景2：选择答案
┌──────────────────────────────────────┐
│                                      │
│   选择正确答案:                       │
│                                      │
│   A. taxi    B. bus                  │
│                                      │
│   ☝️ (指向A选项)                      │
│                                      │
└──────────────────────────────────────┘
          │
          ▼ 识别到指向手势
┌──────────────────────────────────────┐
│                                      │
│   ✓ 正确！ "taxi" 出租车              │
│                                      │
│   👍 做得好！ +10分                   │
│                                      │
└──────────────────────────────────────┘
```

### 8.5 手势开关与提示

- 游戏设置中可开启/关闭手势功能
- 首次使用时显示手势教程
- 需要用户授权摄像头权限
- 提供传统点击作为备选方案

---

## 9. 开发计划

### 9.1 阶段划分

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         开发时间线 (预计6-8周)                           │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  Week 1-2          Week 3-4          Week 5-6          Week 7-8        │
│  ─────────         ─────────         ─────────         ─────────       │
│  基础框架           核心功能          学习系统          优化上线         │
│                                                                         │
│  • 项目搭建         • NPC系统         • 语音识别        • 性能优化       │
│  • 3D场景           • 对话系统        • 手势识别        • 兼容性测试     │
│  • 玩家控制         • UI面板          • 填空/猜词       • Bug修复       │
│  • 模型导入         • 基础交互        • 音频播放        • 部署上线       │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### 9.2 详细任务分解

#### Phase 1: 基础框架 (Week 1-2)

| 任务 | 预估时间 | 优先级 |
|-----|---------|-------|
| 项目初始化 (Vite + React + TypeScript) | 0.5天 | P0 |
| Three.js + React Three Fiber 配置 | 0.5天 | P0 |
| 基础3D场景搭建 (地面、天空) | 1天 | P0 |
| 玩家角色加载与移动控制 | 2天 | P0 |
| 摄像机跟随系统 | 1天 | P0 |
| 环境模型导入 (道路、站台) | 2天 | P0 |
| 交通工具模型导入 | 1天 | P1 |
| 基础光照和材质 | 1天 | P1 |

#### Phase 2: 核心功能 (Week 3-4)

| 任务 | 预估时间 | 优先级 |
|-----|---------|-------|
| NPC模型导入和放置 | 1天 | P0 |
| NPC交互检测 (接近提示) | 1天 | P0 |
| 对话UI面板组件 | 2天 | P0 |
| 对话数据结构和流程 | 1天 | P0 |
| 选项点击交互 | 1天 | P0 |
| 正确/错误反馈动画 | 1天 | P1 |
| 积分系统 | 0.5天 | P1 |
| HUD界面 (积分、进度) | 1天 | P1 |

#### Phase 3: 学习系统 (Week 5-6)

| 任务 | 预估时间 | 优先级 |
|-----|---------|-------|
| Web Speech API 集成 (语音识别) | 2天 | P0 |
| 语音识别结果匹配 | 1天 | P0 |
| 单词发音播放 | 1天 | P0 |
| 填空练习面板 | 1.5天 | P0 |
| 猜词游戏面板 | 1.5天 | P0 |
| MediaPipe 手势识别集成 | 2天 | P1 |
| 手势与游戏交互联动 | 1天 | P1 |

#### Phase 4: 优化上线 (Week 7-8)

| 任务 | 预估时间 | 优先级 |
|-----|---------|-------|
| 性能优化 (模型LOD、纹理压缩) | 2天 | P0 |
| 移动端适配 | 1天 | P1 |
| 浏览器兼容性测试 | 1天 | P0 |
| Bug修复 | 2天 | P0 |
| 音效添加 | 1天 | P2 |
| 部署配置 (Vercel/Netlify) | 0.5天 | P0 |
| 用户测试和反馈 | 1天 | P1 |

---

## 10. 待确认事项

在开始开发前，请确认以下事项：

### 10.1 功能范围确认

- [ ] **场景范围**：MVP只做交通/火车站场景，是否正确？
- [ ] **单词数量**：8个核心单词是否足够？
- [ ] **NPC数量**：5-6个NPC是否满足需求？
- [ ] **互动模式**：对话+填空+猜词三种模式是否足够？

### 10.2 技术方案确认

- [ ] **技术栈**：React + Three.js + TypeScript 是否接受？
- [ ] **语音识别**：使用浏览器Web Speech API（免费但可能识别率有限），还是集成第三方服务（更准确但需付费）？
- [ ] **手势识别**：是否需要在MVP中实现？可以作为P1功能后续添加
- [ ] **移动端**：MVP是否需要支持手机浏览器？

### 10.3 美术资源确认

- [ ] **模型风格**：使用开源Low-poly模型是否接受？
- [ ] **自制模型**：是否需要完全按照图片风格自制模型？（需要额外时间）
- [ ] **角色设计**：NPC外观按照图片中的风格（警察、小丑等）是否OK？

### 10.4 其他问题

- [ ] **目标用户**：主要面向小学生还是成人初学者？
- [ ] **部署平台**：有指定的服务器/域名吗？
- [ ] **后续扩展**：MVP之后计划添加哪些功能？（用户系统、更多场景等）

---

## 附录：技术参考资料

### A. 开发工具

- [React Three Fiber 文档](https://docs.pmnd.rs/react-three-fiber)
- [Three.js 文档](https://threejs.org/docs/)
- [MediaPipe Hands](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker)
- [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)

### B. 免费模型资源

- [Poly Pizza](https://poly.pizza/) - 免费Low-poly模型
- [Sketchfab](https://sketchfab.com/) - 大量免费3D模型
- [Kenney Assets](https://kenney.nl/assets) - 游戏资源包

### C. 参考项目

- [React Three Fiber Examples](https://docs.pmnd.rs/react-three-fiber/getting-started/examples)
- [Three.js Journey](https://threejs-journey.com/)

---

**文档版本**: v1.0  
**创建日期**: 2026-01-25  
**作者**: AI Assistant  
**状态**: 待确认

---

> 📝 **下一步**: 请确认以上设计方案，特别是"待确认事项"部分。确认后即可开始开发！
