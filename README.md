# 水果小镇

给小学英语课堂用的互动课。这一集是 **Let's Go Shopping**：一家人去水果摊，照着购物清单把水果买齐。

画面是立体绘本，人物是白边纸偶。角色读英文，中文只写在画面上，不跟着念出来。大屏幕、触摸白板和翻页笔都可以用。

封面有两扇门：

- **进入水果小镇**：走进去，踏步、挥手、跳，也可以直接说出答案。
- **绘本模式**：同一节课，点一点、翻一页就能上。

## 课堂里长什么样

下面几张图来自课堂录屏。右下角的摄像头画面没有放进来。

跟着 Jenny 说一遍。底栏是这一步要做什么，右边是老师的按钮。

![Jenny 说 Fruit! Yum, yum!，全班跟着说](docs/screenshots/town.jpg)

左边是购物清单。走到水果摊：原地踏步，或点地面，或按方向键。

![购物清单和走到水果摊](docs/screenshots/walk.jpg)

爸爸说出要买的水果，关键词会变色。点一下老板，也可以直接点想买的水果。

![Six yellow bananas, please.](docs/screenshots/order.jpg)

数香蕉。每跳一下拿一个，也可以点箱子。数到 6 才进入下一步。

![Jump and count! 数到 6](docs/screenshots/count.jpg)

帮 Jim 回答。直接说出 Red、Green 或 Yellow，也可以点。

![And you, Jim? 选出葡萄的颜色](docs/screenshots/choose.jpg)

## 能做什么

- 听一句，全班跟着说。关键词在气泡和底栏一起变色。
- 在画面里找水果、点角色、数个数。没做完不会自动翻过去。
- 帮角色把句子补完整。点选项，或对着麦克风说出答案。
- 打开摄像头之后，踏步就是走路，挥手是打招呼，跳一下数一个。拍手等于点画面上的「点我」。
- 右侧可以重听、开关中文、看提示、看这一步的玩法、开关摄像头。
- 英文用事先录好的神经网络语音。文件在 `public/voice/`，上课时不用再联网。

## 在自己的电脑上打开

需要 Node.js 18 或更新版本。

```bash
npm install
npm run dev
```

浏览器打开 http://localhost:3000 。摄像头和麦克风请用 Chrome 或 Edge，地址要是 `localhost` 或 `https://`。第一次使用时，在地址栏左边点「允许」。

打包：

```bash
npm run build
npm run preview
```

## 水果小镇怎么玩

摄像头是可选的。不打开时，点地面、点角色、点水果、按方向键，课一样能上完。

| 想做的事 | 摄像头打开时 | 不打开摄像头 |
| --- | --- | --- |
| 走到摊位、走回家 | 原地踏步 | 点地面，或按方向键 |
| 和老板、妈妈打招呼 | 挥手 | 点那个人 |
| 把箱子举高 | 双手举过肩 | 点那个箱子 |
| 打开盒子 | 张开双臂 | 点那个盒子 |
| 数数 | 跳一下数一个 | 点水果或箱子 |
| 点「点我」 | 在胸前拍一下手 | 直接点 |

- 选择题对着麦克风说出选项里的词，说中就选上。不用再确认一次。
- 角色正在朗读时，麦克风先不听，避免把喇叭里的声音当成回答。
- 任务条上会出现「听到：…」，方便确认麦克风听到了什么。
- 说中文名也可以。香蕉、苹果、葡萄、西瓜、橙子，以及上面、下面、里面，都会对上英文选项。
- 语音识别用的是浏览器自带的功能。Chrome 和 Edge 会把这一小段声音发给它们的语音服务，需要联网。
- 重新生成自然语音：`python tools/voice.py`。需要能联网，生成一次即可。

## 绘本模式怎么用

默认自动翻页：一句话读完，或一个任务做对之后，停一小会儿进入下一步。需要全班动手的任务会一直等到做对。关掉右侧的「自动」，就改成自己点空白处或按「下一步」。

| 按键 | 作用 |
| --- | --- |
| `→` / `PageDown` | 下一步（没做完时是跳过） |
| `←` / `PageUp` | 上一步 |
| `R` | 重听当前这句 |
| `H` | 提示：目标会跳一跳，并挂上「点我」 |
| `A` | 打开或关闭自动翻页 |
| `Z` | 显示或隐藏中文 |
| `F` | 全屏 |

画面下方的提示条写着这一步是听一听、点一点、找一找、选一选还是数一数。顶栏的幕名可以点，直接跳到那一幕。人物和水果可以点，会读出名字。

## 目录

```
src/story/episodes/fruitShopping.ts   买水果这一集的台词、题目和纸偶位置
src/story/engine.ts                   按当前步骤摆好舞台和清单
src/story/store.ts                    进度、交互和朗读
src/components/                       书页、纸偶、任务条、老师工具栏、封面
src/world/                            水果小镇（3D）
src/world/motion/camera.ts            摄像头和动作识别
src/world/motion/voice.ts             麦克风：把说的话对上选项
src/world/engine/Director.ts          小镇里谁说话、等全班做什么
src/lib/speech.ts                     播放录好的英文；中文不读
public/art/fruit/                     这一集的图片
public/voice/                         录好的英文语音
public/mediapipe/                     动作识别模型（wasm 由 tools/mediapipe.mjs 复制）
tools/voice.py                        生成自然语音
.cursor/skills/life-scene-lesson/     用一个生活场景生成下一节课
```

## 再做一节生活场景的课

给一个生活场景，就可以按水果小镇的做法做成新的一节。给 Cursor 用的步骤写在 [`.cursor/skills/life-scene-lesson/SKILL.md`](.cursor/skills/life-scene-lesson/SKILL.md)。

人手做的时候：

1. 照着 `src/story/episodes/fruitShopping.ts` 写一个新的 `Episode`。
2. 在 `src/story/store.ts` 里把 `episode` 指到新的一集。
3. 每一步用四种里的一种：`say` 听一句，`tap` 找到并点中，`choose` 帮角色把句子补全，`count` 点一次数一个。
4. 运行 `python tools/voice.py`，把新句子录成语音。
5. 封面只突出正在上的这一课，并保留绘本模式。点按在没开摄像头时也要能做完。
