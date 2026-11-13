# 🎨 模型资源使用指南

本文档介绍如何下载和使用免费的3D模型资源来升级游戏视觉效果。

---

## 📥 第一步：下载模型资源

### 推荐资源（全部免费商用）

#### 1. Kenney Assets - 角色和车辆
- **网址**: https://kenney.nl/assets
- **推荐下载**:
  - [Animated Characters 2](https://kenney.nl/assets/animated-characters-2) - 带动画的卡通角色
  - [Car Kit](https://kenney.nl/assets/car-kit) - 汽车模型
  - [City Kit (Suburban)](https://kenney.nl/assets/city-kit-suburban) - 城市场景

#### 2. Quaternius - 高质量角色
- **网址**: https://quaternius.com/packs.html
- **推荐下载**:
  - [Ultimate Characters](https://quaternius.com/packs/ultimatecharacters.html) - 多种职业角色
  - [Vehicles](https://quaternius.com/packs/vehicles.html) - 车辆模型

#### 3. Poly Pizza - 低多边形风格
- **网址**: https://poly.pizza
- **搜索关键词**: police, clown, taxi, ambulance, train, bicycle

#### 4. Mixamo - 带动画的角色
- **网址**: https://www.mixamo.com
- **特点**: 可以选择角色 + 动画，导出为 FBX/GLB

---

## 📁 第二步：放置模型文件

将下载的模型转换为 `.glb` 格式（推荐），放入以下目录：

```
D:\pythonProject\EngGame\
└── public/
    └── models/
        ├── characters/          ← 角色模型
        │   ├── police.glb
        │   ├── clown.glb
        │   ├── tourist.glb
        │   ├── businessman.glb
        │   ├── student.glb
        │   └── player.glb
        │
        └── vehicles/            ← 车辆模型
            ├── taxi.glb
            ├── ambulance.glb
            ├── car_red.glb
            ├── car_blue.glb
            ├── bicycle.glb
            └── train.glb
```

---

## 🔧 第三步：转换模型格式

如果下载的是 FBX 或 OBJ 格式，需要转换为 GLB：

### 方法1：使用 Blender（推荐）
1. 安装 [Blender](https://www.blender.org/) (免费)
2. 导入模型：File → Import → FBX/OBJ
3. 调整缩放和位置（确保角色高度约2个单位）
4. 导出：File → Export → glTF 2.0 (.glb/.gltf)
   - 勾选 "Apply Modifiers"
   - 勾选 "Export Animations" (如果有动画)

### 方法2：在线转换
- https://gltf.report/ - 在线GLTF编辑器
- https://products.aspose.app/3d/conversion - 格式转换

---

## 📐 模型规格要求

| 参数 | 推荐值 | 说明 |
|-----|-------|------|
| **格式** | .glb | 二进制格式，包含所有资源 |
| **面数** | < 5,000 | 保证性能 |
| **文件大小** | < 2MB | 快速加载 |
| **角色高度** | ~2 单位 | 与场景比例协调 |
| **原点** | 脚底中心 | 方便定位 |
| **朝向** | 正Z轴 | 面向前方 |

---

## 💻 第四步：在代码中使用模型

### 角色模型使用示例

编辑 `src/components/Characters/NPC.tsx`:

```typescript
import { GLTFCharacter } from './models/GLTFCharacter';

// 在 renderNPCModel 函数中
switch (config.modelType) {
  case 'police':
    return (
      <GLTFCharacter 
        modelPath="/models/characters/police.glb"
        scale={1}
        animationName="Idle"
      />
    );
  // ... 其他角色
}
```

### 车辆模型使用示例

编辑 `src/components/Vehicles/VehicleManager.tsx`:

```typescript
import { GLTFCharacter } from '../Characters/models/GLTFCharacter';

<GLTFCharacter 
  modelPath="/models/vehicles/taxi.glb"
  scale={1}
/>
```

---

## 🎯 快速开始：使用现成资源包

如果您不想手动下载，这里是一些直接可用的资源包：

### Kenney 一键下载
1. 访问 https://kenney.itch.io/kenney-game-assets-1
2. 下载完整资源包（免费，包含3000+资源）
3. 解压后在 `3D models` 文件夹找到所需模型

### Quaternius 完整包
1. 访问 https://quaternius.com/
2. 点击 "All Packs" 下载完整资源包
3. 所有模型都是 FBX 格式，需转换为 GLB

---

## ⚠️ 注意事项

1. **版权说明**：
   - Kenney: CC0 协议，完全免费商用
   - Quaternius: 免费商用，需保留署名
   - Poly Pizza: 各模型协议不同，请查看具体说明

2. **模型优化**：
   - 删除不需要的动画可减小文件大小
   - 合并相同材质可提升性能
   - 使用 LOD (Level of Detail) 优化远景

3. **常见问题**：
   - 模型太大/太小：调整 scale 参数
   - 模型位置偏移：在 Blender 中调整原点
   - 动画不播放：检查动画名称是否正确

---

## 📞 需要帮助？

如果您已下载模型但不知道如何使用，请告诉我：
1. 模型文件的格式和名称
2. 模型放置的位置
3. 遇到的具体问题

我可以帮您编写对应的加载代码！
