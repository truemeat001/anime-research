# 2D 骨骼动画研究 · 弦光、潮汐之心与 FLUX

**[完整研究方法与资料索引](docs/research-guide.md)**　从原创立绘、分件和挂点开始，到 3/4 转向、双人接触、光效、声音与逐帧验收。

## 弦光 · FILAMENT

**[观看 16 秒有声成片](output/FILAMENT.mp4) · [动作拆解视频](output/FILAMENT-study.mp4) · [离线播放器](output/FILAMENT.html)**

![铃岚在海上站台对阵黑翼鸟灵](output/FILAMENT-shots.png)

海线信使铃岚挡下鸟灵的俯冲，借两腕的光线解开封印。常态保留 3/4，冲刺切到侧面。下载单个 HTML 文件即可离线观看，按 M 开声音，C 看双人净场，H 跟随铃岚，B 显示骨架。试试逐帧检查从零计数的 F144、F307、F394、F427 和 F720。

[角色设定板](output/FILAMENT-character.png) · [Galgame 参考与实际制作方法](docs/filament.md) · [八张原始图集和生成提示词](docs/filament-prompts.md)

## 潮汐之心 · TIDEMAKER

**[观看 12 秒成片《唤鲸》](output/TIDEMAKER.mp4) · [转头前后对照](output/TIDEMAKER-turn.mp4) · [双栏骨骼对照](output/TIDEMAKER-study.mp4) · [离线逐帧播放器](output/TIDEMAKER.html)**

![潮汐之心 · 星鲸跃过潮池](output/TIDEMAKER.png)

在 GitHub 下载单个 HTML 文件即可离线播放。打开声音能听到鲸鸣从右侧移向左侧。按 H 跟随头部，拖动朝向滑杆就能定格身体、单独转头。按 B 叠加骨骼。关闭特写后看 6.9 秒的星鲸和 8.0 秒的触水。

[双臂慢放对照](output/TIDEMAKER-arms.mp4) · [手腕与肘部修正方法](docs/tide-arms.md) · [初版和当前姿势](output/TIDEMAKER-pose-review.png) · [姿态复查](docs/tide.md#姿态复查)

| 阅读入口 | 内容 |
| --- | --- |
| [为什么眼位对齐了，转头还是会跳](docs/tide-turn.md) | 固定颈位的对照实验、连续面甲投影、鲸灵骨架、水效与音画节奏 |
| [从角色图到可信的动作](docs/spine-methods.md) | CGWORLD 七期、16 段正文与 Adglobe 动画制作案例的中文方法整理 |
| [潮汐之心的制作记录](docs/tide.md) | 关键姿势、受力与回弹、镜头、拟音、复现方式 |
| [原画、图集与完整提示词](docs/tide-prompts.md) | 角色设定、关节补面、四个头部角度、波峰与鲸灵分件 |
| [FLUX 远臂问题和同帧对照](docs/arm-review.md) | 肩点、远臂遮挡、袖口连接、颜色修正与剩余风险 |
| [SkyCourier 旧研究复核](docs/sky-research-review.md) | 四个分支的归档、复算与适用范围，历史链接需要原仓库权限 |

本仓库使用 Canvas 2D 编写动画和播放器，未提供 Spine 原生项目。视频、动作素材与交互版可以分开使用。需要自行渲染时，在项目根目录执行 `npm install`，并将 FFmpeg 放入 PATH。制作与测试命令详见各片的说明。

## 横版动作 · 迎风

[10 秒成片](output/FLUX-stride.mp4) · [离线播放器](output/FLUX-stride.html) · [制作说明与提示词](docs/stride.md) · [图集格式](docs/stride-atlas.md) · [手臂修正前后](output/FLUX-arm-review.png)

下载并双击 `output/FLUX-stride.html`。镜头保持横向，常态能看到胸前拉链和两侧肩膀，表现速度时收成侧身，制动后恢复 3/4 姿势。点击「关键姿势」跳到任一姿势，再按左右方向键逐帧检查。C 切换海岸、净场、剪影，B 显示肩胯、外套网格和脚底接触。

![迎风的五个关键姿势](output/FLUX-stride-poses.png)

## 3/4 视角 · 逐影

[观看成片](output/FLUX-quarter.mp4) · [离线播放器](output/FLUX-quarter.html) · [制作说明与提示词](docs/quarter.md)

下载 `output/FLUX-quarter.html` 后可直接双击打开。建议在 4.28 秒暂停，切换骨骼与净场，检查抬膝和前后腿的投影。全片 7.2 秒，1080p，60 fps。

![FLUX 迎面跨步](output/FLUX-quarter.png)

## 侧视角 · 夜行信使

[播放成片](output/FLUX.mp4) · [离线互动演示](output/FLUX.html) · [三栏骨骼对照](output/FLUX-study.mp4) · [制作手册与资料来源](docs/pipeline.md)

![夜行信使疾跑](output/FLUX.png)

## 先看动作，再看绑定

双击 `output/FLUX.html`，可离线运行，无需安装软件。页面默认静音，完整演出可点扬声器开启原创合成配乐。若设备偏好减少动态效果，页面会暂停在首帧。浏览器限制本地文件时请用独立 HTML，开发入口 `index.html` 需要旁边的 `assets` 和 `src`。

- 在 2.94 秒暂停，切换「狐面 / 鸦羽」，比较同姿势下的部件对齐。
- 在 4.6 秒打开「骨骼」和「净场」，用 0.25× 查看收腿、绕髋翻转与展开。
- 点「原画与分件」看九个分件和锚点。点「动作文件」可载入 [躬身致意](actions/salute.json) 或 [跃起致意](actions/jump.json)，替换当前会话的最后一个动作。
- 空格播放或暂停，左右方向键逐帧，B 切换骨骼，C 切换净场，M 控制完整演出配乐，F 进入或退出全屏。
- 「导出角色帧」保存透明 PNG。演示页不上传动作数据。重新打开页面会恢复默认动作。

![同帧对照](output/FLUX-study.png)

## 文件与用途

| 文件 | 内容 |
| --- | --- |
| [FLUX.mp4](output/FLUX.mp4) | 12 秒，1920 × 1080，60 fps，H.264 与 48 kHz 立体声 AAC |
| [FLUX-study.mp4](output/FLUX-study.mp4) | 12 秒静音，同步播放两个造型和骨骼 |
| [NOX-custom-clean.mp4](output/NOX-custom-clean.mp4) | 2.4 秒静音，1280 × 720。用鸦羽造型和外部躬身动作 JSON 生成的独立验证片 |
| [FLUX.html](output/FLUX.html) | 单文件播放器，已内嵌角色分件、原画、背景、音轨和运行时 |
| [流程与研究](docs/pipeline.md) · [提示词](docs/prompts.md) · [需求单](docs/brief.md) | 工艺、参考资料、示例参数、下一轮制作模板 |
| [狐面图集](output/FLUX-run.png) · [帧数据](output/FLUX-run.json) | 36 帧透明疾跑循环，每格 512 × 512 |
| [鸦羽图集](output/NOX-run.png) · [帧数据](output/NOX-run.json) | 共用相同时间、骨段与原点 |
| [数值验收](output/checks.json) | 两套造型，含额外导入动作，共 6,192 个采样姿势 |

### 图集使用方式

图集为 3072 × 3072 的 RGBA PNG，6 列 × 6 行，从左到右再从上到下。按每秒 60 帧播放 0–35 帧，接着回到第 0 帧，完整循环 0.6 秒。每格使用相同地面原点 `[256,473]`。切图时保留相同画布和原点，避免自动裁边引起抖动。

`frames[i].xywh` 是当前页 PNG 中的裁切矩形，`joints[k]` 是对应 `bones[k]` 的 `[起点X,起点Y,终点X,终点Y]`，单位为单格内像素。左上为零，向下为正。`travel` 表示累计前进的角色单位，乘 `scale` 后得到图集像素位移。图集中的人原地跑，游戏里若要匹配足迹，按每周期 `940 × 0.684 = 642.96` 图集像素的速度前进，再乘显示缩放。动态缩放、碰撞和角色控制由使用方处理。

`actions/*.json` 是可导入动作模板，`output/*-run.json` 是烘焙坐标。两种 JSON 用途不同，均为本项目格式。这里没有 Spine、Live2D 或 Godot 的原生工程。

## 复现与改动

查看或导入动作只需独立版 HTML。下列命令均在项目根目录运行，示范使用 PowerShell。建议 Node.js 20 或更新版本。重建演示页、数值测试、重新合成音轨只用 Node 内置功能。

```powershell
node tests/motion.cjs
node tools/sound.cjs
node tools/pack.cjs
```

渲染视频、预览与图集需要 `@napi-rs/canvas`。页面测试需要 Playwright 和本机 Chrome。依赖版本见 [package.json](package.json)。视频导出另需 FFmpeg，可放到 PATH，或把 `FFMPEG` 环境变量设置为运行文件的完整路径。导出会刷新同名成品，需保留旧版时先另存。

```powershell
npm install
node tests/page.cjs
node tools/poses.cjs
node tools/preview.cjs 0 2.94 4.6 8.1
node tools/bake.cjs run
node tools/render.cjs show stage
node tools/render.cjs show study
```

`tools/poses.cjs` 与 `tools/preview.cjs` 分别把姿势和场景样张写入 `tmp/`。可替换命令中的时间，单位为秒。

**用鸦羽导出自己的动作**。把 JSON 路径交给 `MOTION`。渲染时用 `custom`。关闭当前 PowerShell 后这些环境变量会自动失效。

```powershell
$env:SKIN = "nox"
$env:MOTION = "actions/salute.json"
node tools/render.cjs custom clean
node tools/bake.cjs custom
```

| 参数 | 可选值 |
| --- | --- |
| 动作 | `show`、`idle`、`run`、`flip`、`dash`、`custom` |
| 视频模式 | `stage` 有场景，`clean` 净场，`bones` 净场加骨骼，`alpha` 透明通道 ProRes 4444 MOV，`study` 三栏对照 |
| 环境变量 | `SKIN` 选 `flux` 或 `nox`，`MOTION` 指定自定义 JSON，`WIDTH` 默认 1920，`FPS` 默认 60，`SUPER` 为内部渲染倍率，默认 1.5 |

完整演出在 `stage` 模式混入配乐，其他导出默认为静音。需要进入剪辑软件合成时，先用较短的动作试导 `alpha`，文件通常比 MP4 大。只需跑步循环时，图集脚本会取独立疾跑中的一个完整周期。其他动作每页最多 36 帧。

## 源码导航

| 想改变什么 | 从哪里开始 |
| --- | --- |
| 角色外观、关节位置、骨长、鞋底轮廓 | [src/rig.js](src/rig.js) |
| 默认自定义动作 | [src/custom.js](src/custom.js) |
| 关键姿势、步幅、速度和落脚时机 | [src/motion.js](src/motion.js) |
| 分件绘制顺序、围巾、骨骼可视化 | [src/draw.js](src/draw.js) |
| 摄影机、地面、拖尾和水花 | [src/scene.js](src/scene.js) |
| 浏览器界面与本地导入 | [src/ui.js](src/ui.js) |
| 合成配乐、视频与图集 | [tools/sound.cjs](tools/sound.cjs)、[tools/render.cjs](tools/render.cjs)、[tools/bake.cjs](tools/bake.cjs) |

修改分件或源码后重新执行 `node tools/pack.cjs`，使单文件演示页同步更新。
