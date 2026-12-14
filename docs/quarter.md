# FLUX · 逐影　3/4 视角动作示例

[播放 7.2 秒成片](../output/FLUX-quarter.mp4) · [独立演示页](../output/FLUX-quarter.html) · [16 个分件](../assets/flux-quarter.png)

![4.28 秒的跨步姿势](../output/FLUX-quarter.png)

角色沿面向镜头、偏向画面右侧的方向前进。此版本以 2D 分件绘制，关节位置在三维空间中计算，摄影机相对跑道的水平偏角为 39°。头盔、上衣、鞋面使用固定的 3/4 角度图稿，适用于这个镜头方向。自由绕视、转身或完整背面表演需要补画其他角度。

## 观看重点

| 时刻 | 推荐观察 |
| --- | --- |
| 0.00 s | 双眼、外套正面和两只不同朝向的鞋同时可见 |
| 1.50 s | 重心前移，手脚反向摆动 |
| 2.92 s | 打开「骨骼」观察肩与髋的反向转动。近侧手臂越过胸前，远侧手臂被躯干遮挡 |
| 4.28 s | 抬膝越过腰头，分件遮挡顺序改变。对比前后腿的投影长度 |
| 5.40–5.74 s | 远脚先触地，重心下沉，另一条腿朝侧后方伸展制动 |
| 6.26–7.20 s | 收脚站稳，回到首帧姿势 |

下载或直接双击独立 HTML 后，可用空格暂停，左右键逐帧，B 叠加骨骼，C 关闭场景和光效，M 打开配乐。点击「导出角色帧」可保存透明 PNG。下方按钮直接跳到各段起始位置。独立版只演示这套角色和动作，侧视版的换装与 JSON 导入仍保留在 [原播放器](../output/FLUX.html)。

## 与侧视版的不同

- **分件**　基于 [狐面设定](../assets/flux-concept.png) 用内置 imagegen 重新画出 16 个独立图块。躯干、骨盆、头盔和围巾各一个，两侧上臂、前臂、手、大腿、小腿、鞋各自独立。
- **空间坐标**　[quarter.js](../src/quarter.js) 中每个关节先用横向位置、高度和前进距离表示。两条腿在空间中由髋点、踝目标和膝盖弯曲方向求解。两条手臂由肩点、前后摆角和外展角推算。两段腿长分别保持 160 和 153 个角色单位。
- **透视缩短**　先将关节投影到画面。贴图沿关节轴适配投影长度，横向宽度主要跟随深度。关节几乎朝向镜头时，贴图保留最小厚度。膝盖抬到腰部时，局部图层平滑过渡到外套前侧。
- **动作节奏**　前 3.6 秒复用侧视版的跑步相位和摆臂节奏，加入左右脚间距、肩胯扭转及深度。后半段重新设计跨步跃起、空中换腿和落地缓冲。
- **场景**　[quarter-scene.js](../src/quarter-scene.js) 使用同一个投影函数绘制跑道、脚下阴影、接触光圈和拖尾。背景为 [日蚀港湾](../assets/eclipse-bay.png)，立体声音轨为 [eclipse.wav](../assets/eclipse.wav)。

## 复现

依赖与环境见 [项目说明](../README.md)。在项目根目录执行以下命令。导出 MP4 需要 FFmpeg。独立 HTML 可在无服务器、无依赖的设备上直接观看。

```powershell
node tools/sound.cjs --quarter
node tools/pack.cjs --quarter
node tests/quarter.cjs
node tests/quarter-page.cjs
node tools/quarter-poses.cjs
node tools/quarter-preview.cjs 0 1.73 4.28 5.6
node tools/render.cjs quarter stage
```

最后一个参数可以改为 `bones`、`clean` 或 `alpha`，分别导出骨骼、净场和透明通道版本。已交付的主片为 1920 × 1080、60 fps，共 432 帧。前端播放器按浏览器刷新率实时绘制，单步为 1/60 秒。

[数值测试](../tests/quarter.cjs) 在 7.2 秒内以每秒 240 次检查 1,728 个时刻，另检查循环端点。骨长、目标可达性、鞋底采样点、匀速平脚段的前进位移、关键部位的画面边界和首尾姿势均通过。本次测试不涵盖所有像素的自遮挡，极端姿势仍应逐帧查看。

## 美术提示词

### 狐面 3/4 分件

输入参考为 [flux-concept.png](../assets/flux-concept.png)，输出为 [flux-quarter.png](../assets/flux-quarter.png)，使用透明背景。

```text
Use case: identity-preserve. Image 1: exact original character design reference. Create the 2D cutout animation atlas for the same adult fox-helmet runner seen from the FRONT THREE QUARTER view facing diagonally toward us and toward screen RIGHT. Rotate the viewpoint so BOTH glowing cyan eyes and BOTH fox ears, the front zipper and shoulder width are clearly visible. Face mostly toward viewer, only about 30 degrees to the right. Near side is viewer LEFT. Keep original bold confident dark ink outlines and exquisite detailed hard cel shading, ivory white fox with vermilion stripes and yellow earpiece, orange jacket, charcoal-black baggy pants and gloves, white orange and cyan soled sneakers.
Composition: square 4 by 4 atlas, with EXACTLY sixteen entirely separate floating isolated elements in a perfect invisible grid of 16 equal cells with transparent gutters. Large high-resolution game asset. Center each part in its tile, generous clear space between parts. No assembled characters. Fill in all the hidden portions, close the joints with rounded overlap ends. Limbs are individually vertical, no bending. Every element separate! Each row from left to right:
ROW 1: [1] Only the complete white fox HELMET facing diagonally TOWARDS THE VIEWER and slightly right, both eyes visible, both ears, short neck stub. [2] Only the orange puffy tech jacket TORSO seen three-quarter front with chest, two diagonal pockets and front zipper with yellow pull visible, wide cut, red scarf COLLAR at neck, black elastic hem. No arms, no sleeves, no head. [3] Only the black pants PELVIS, a small rounded waist and crotch bridge, no legs at all. [4] A long flowing red scarf tail strip horizontal with pointed LEFT tip and attachment at right.
ROW 2: [1] NEAR UPPER ARM orange puffy jacket sleeve with iconic three bold white chevron stripes, round shoulder to round elbow only. [2] NEAR FOREARM orange puffy sleeve, spherical elbow top down to black ribbed cuff only. [3] FAR UPPER ARM same mirrored orange sleeve round shoulder to elbow. [4] FAR FOREARM orange puffy sleeve from spherical elbow to black cuff. No hands on sleeves.
ROW 3: [1] NEAR cargo joggers THIGH from rounded hip down to knee only, pocket with orange tab on its left outer surface, front of knee. [2] NEAR SHIN from round black knee pad to wrapped ankle, no shoe. [3] FAR THIGH from rounded hip to knee only, mirrored dark fabric folds, orange tab on right. [4] FAR SHIN from round dark knee to wrapped ankle, no shoe.
ROW 4: [1] only a black gloved runner's closed fist with wrist on top, knuckles at bottom, back of hand. [2] only the opposite black gloved fist, thumb side. [3] only ONE white orange high top sneaker, seen from the front, toe pointing TOWARDS VIEWER and a little right, cyan details. [4] matching other white sneaker pointing more diagonally toward screen RIGHT, same design.
Separate all parts, strictly NO touching between parts, no words, no grid lines, no labels, no borders or dividers, no ground or shadows. Genuine transparent background.
```

### 日蚀港湾

独立生成不透明的 [eclipse-bay.png](../assets/eclipse-bay.png)。

```text
Use case: illustration-story. Ultra-wide 16:9 hand-painted Japanese anime feature film background painting. A stunning luminous, elevated wide-angle panorama across a FUTURISTIC COASTAL CITY at deep blue and violet twilight. A huge luminous turquoise solar eclipse halo in the sky in the upper right quadrant, almost black violet disk with fine bright cyan light around its edge, wispy painterly broken clouds and a shimmering thin pink sunset horizon. Beautiful dark blue sky, mint luminous haze. Top 40 percent is sky. Far panorama of buildings stretches from left to right beginning at 45 percent picture height. Striking architecture like tall angular towers with a few magenta neon strips and cyan windows edge BOTH sides. Dramatic layers of receding high rise buildings far in the distance, deep in atmospheric perspective. Large central gap with luminous misty cyan air in the middle behind a future athlete. A bokeh of tiny warm lit windows. Distant illuminated skybridges between some towers. Rich atmospheric color design, saturated teal cyan haze, inky shadows, indigo, purple pink lights, crisp intricate anime cel architecture and glowing lights. No objects blocking the middle, camera is on a very high building looking across over the city to the opposite shore. The lower quarter is just tops of buildings and city lights that will be covered by the animated floor later. No close-up foreground, NO floor, no railings, no bridge or road in the foreground. No characters or people. Backdrop only, no lettering or typography or UI, no border or watermark.
```
