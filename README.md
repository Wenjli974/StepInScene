# 🌍 EngWorld - 3D沙盒英语学习游戏

一款基于 Web 的 3D 沙盒英语学习游戏，通过与 NPC 互动学习英语单词。

![EngWorld](https://img.shields.io/badge/EngWorld-v1.0.0-blue)
![React](https://img.shields.io/badge/React-18-61DAFB)
![Three.js](https://img.shields.io/badge/Three.js-0.162-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.2-3178C6)

## ✨ 特性

- 🎮 **3D沙盒世界** - 自由探索交通/火车站场景
- 👥 **NPC互动** - 与5个独特NPC对话学习
- 📝 **多种学习模式** - 对话选择、填空练习、猜词游戏
- 🔊 **发音播放** - 内置TTS语音朗读
- 🎨 **卡通风格** - 明亮友好的视觉设计
- ⭐ **积分系统** - 学习获得奖励

## 🎯 学习内容

本游戏包含8个交通主题单词：

| 单词 | 中文 | 单词 | 中文 |
|------|-----|------|-----|
| motorway | 高速公路 | railway | 铁路 |
| taxi | 出租车 | passengers | 乘客 |
| traffic | 交通 | platform | 站台 |
| ambulance | 救护车 | bicycle | 自行车 |

## 🚀 快速开始

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

游戏将在 http://localhost:3000 运行

### 构建生产版本

```bash
npm run build
```

## 🎮 操作说明

| 操作 | 按键/动作 |
|------|---------|
| 移动 | WASD 或 方向键 |
| 移动 | 鼠标点击地面 |
| 对话 | 靠近NPC后点击 |
| 学习单词 | 点击交通工具 |

## 🏗️ 技术栈

- **前端框架**: React 18 + TypeScript
- **3D引擎**: Three.js + React Three Fiber
- **状态管理**: Zustand
- **动画**: Framer Motion
- **样式**: Tailwind CSS
- **构建工具**: Vite

## 📁 项目结构

```
src/
├── components/
│   ├── Game/           # 游戏核心组件
│   ├── Characters/     # 玩家和NPC
│   ├── Vehicles/       # 交通工具
│   └── UI/             # 界面组件
├── data/               # 数据配置
├── stores/             # 状态管理
├── utils/              # 工具函数
└── types/              # TypeScript类型
```

## 🗺️ 开发路线图

### MVP1 (当前版本)
- ✅ 3D场景和玩家移动
- ✅ NPC对话系统
- ✅ 填空练习
- ✅ 猜词游戏
- ✅ 单词发音(TTS)
- ✅ 积分系统

### MVP2 (计划中)
- ⏳ 语音识别输入
- ⏳ 手势交互
- ⏳ 更多场景
- ⏳ 用户系统/存档

## 📄 License

MIT

---

Made with ❤️ for English learners
