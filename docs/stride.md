# 迎风　横版角色如何从 3/4 姿势转入侧身冲刺

[成片](../output/FLUX-stride.mp4) · [离线演示](../output/FLUX-stride.html) · [素材格式](stride-atlas.md)

[远臂修正前后对照](arm-review.md)记录了肩点、前臂、袖口和物料颜色的复查。成片和演示页已更新为修正版本。

![从待机到急停的五个动作](../output/FLUX-stride-poses.png)

角色全程向右移动，镜头维持水平，焦距和地面高度固定。待机、行走和蓄力时让观众看清肩胯、衣领与拉链。冲刺时头先转，躯干随后收窄，两腿沿水平方向拉开。制动时用两次真实落脚接住重心，张开手指、展开胸口，最后恢复站姿。

## 观察顺序

影片共 10 秒，1920 × 1080，60 fps。以下帧号从 0 开始，播放器计数从 1 开始。

| 时刻 | 动作 | 检查重点 |
| --- | --- | --- |
| 0–1.40 秒 | 待机与起步前的重心转移 | 头盔望向右，胸口朝观众打开。呼吸带动肩、衣领、手腕和围巾 |
| 1.40–4.50 秒 | 六步行走 | 双肩、髋部反向摆动。比较左右脚落下时衣襟和两侧口袋的位置 |
| 4.50–5.40 秒 | 预备与启动 | 第 276–297 帧两脚平放，髋部下降。第 300 帧换中间角度头盔，第 306 帧外套跟进 |
| 5.40–7.70 秒 | 侧身冲刺 | 每个完整步态周期为 36 帧。看左右手先后穿过胸前和后腿抬跟 |
| 7.70–8.63 秒 | 急停 | 第 468 帧近脚先着地，第 484 帧远脚跨出接住身体。躯干先后仰，再屈膝回弹 |
| 8.63–10 秒 | 回稳 | 手指重新放松，原地站稳，首尾姿势衔接 |

播放器的「连续动作」循环播放并支持音轨。单选「待机」「行走」「冲刺」可反复看一个周期。「起跑」「急停」属于过渡动作，单次播放后停在末帧，点播放即可重看。

## 绑定与修正

- [动作求解](../src/stride-motion.js) 用支撑脚的世界坐标确定脚印。平脚阶段把角色累计位移从脚印位置扣除。提踵、脚跟触地时根据鞋底凸轮廓计算接触高度，并积分得到脚踝随转角的水平补偿。鞋子只在摆动期切换画稿。
- 大腿、小腿的空间骨长分别为 161、153。膝关节绕髋踝连线转动，把部分弯曲分量放在深度方向。3/4 时适当打开近膝，进入侧身时逐渐回到平面运动。这样保留了膝盖在蓄力帧里的轮廓。
- [角色绘制](../src/stride-art.js) 使用三张角度不同的头盔和外套。外套从腰部到衣领分段控制，局部位移由肩和腰的权重决定，胸前拉链单独分隔左右两块面料。骨骼模式的橙色线框显示该变形网格。硬质头盔通过换图转向，手型随蓄力与制动切换。
- [场景](../src/stride-scene.js) 地面按同一位移曲线移动。净场显示两条脚底轨道和水平刻度。剪影模式便于检查哪只脚支撑、前后肢体有没有叠在一起。
- [声音](../tools/stride-audio.cjs) 的落脚、蹬离和制动声从脚印时间表生成。主片及播放器的连续动作使用同一条声音文件。

参考了 [Adglobe 的《ENDER LILIES》制作记录](https://blog.adglobe.co.jp/entry/2022/06/03/100000) 中分区域控制形体的思路，以及 [Spine 对纵深移动中鞋面和鞋底换图的建议](https://en.esotericsoftware.com/forum/d/11515-walkrun-cycle-on-the-y-axis-or-down-the-screen-method)。本项目沿用自制 Canvas 2D 运行时，以原创角色分件和关节数据绘制。只为这个右向横版动作设计了三个转面角度，不能任意转向。

## 复现与交付

依赖见 [README](../README.md)。在项目根目录运行下列命令。

```powershell
node tools/stride-audio.cjs
node tools/pack.cjs --stride
node tests/stride.cjs
node tests/stride-page.cjs
node tools/stride-poses.cjs 0 180 298 307 356 469
node tools/stride-preview.cjs 0 180 356 469
node tools/stride-sheet.cjs
node tools/render.cjs stride stage
node tools/stride-bake.cjs
```

将最后一个渲染模式 `stage` 改为 `clean`、`bones`、`ink` 或 `alpha` 可批量导出净场、骨骼、剪影或透明 ProRes 4444 版本。图集写入 `tmp/FLUX-stride-atlas`，按 [图集说明](stride-atlas.md) 使用。图集包含 456 个导出帧，重复使用待机和跑步周期后重建 600 帧的动作。图集只含角色，移动轨迹保存在 JSON。镜头、背景、音效需由使用方另行处理。

[数值测试](../tests/stride.cjs) 每秒采样 240 次，共 2,400 个姿势。测试覆盖全部支撑段、膝盖深度、鞋底接触、外套网格是否翻折和循环接缝。当前版本平脚锚点最大位移误差为 0，近远小腿二维投影的最小长度约 92.9。该结果针对骨架和鞋底采样点，贴图换面仍需目视检查。[离线测试](../tests/stride-page.cjs) 检查逐帧、变速、音频、动作切片和透明 PNG 导出。

## 本轮图像素材与提示词

内置 imagegen 参考 [3/4 部件](../assets/flux-quarter.png) 和 [侧身部件](../assets/flux-parts.png) 生成 [转面、鞋型与手型](../assets/flux-turn.png)，保留透明底。

```text
Use case: identity-preserve. Image 1 is our FRONT THREE-QUARTER cutout sprite sheet of adult fox courier FLUX. Image 2 is the same character from the RIGHT SIDE. Make a supplemental animation turn and gesture sheet of separate sprites for the same character. Keep the exact same polished cel-shaded anime art, white ivory and ink-black fox helmet with red racing stripes, orange jacket, black gloves, off-white chunky sneakers with orange heels and cyan soles. High quality bold smooth ink outlines, compact readable shape design.
Layout: SQUARE transparent sheet, exactly 9 separate sprites arranged in a regular 3x3 invisible grid, each sprite centered alone in its own equal size cell with clear transparent gutters. Scale each sprite to fill its own cell without touching. Close each piece at the joints. No other parts. We specifically need:
Top left: Only the white fox helmet looking to the RIGHT, at the intermediate angle HALFWAY BETWEEN the two sample heads. This is a 60 degree turn away from viewer toward screen right. Visible yellow ear piece on near side, one big glowing teal eye with only the smallest hint of the far eye peeking out, full ears and short dark neck stub.
Top center: The sleeveless orange JACKET TORSO ONLY facing to the RIGHT at that same intermediate angle, HALFWAY BETWEEN the two reference jackets, turned to show more of its side than its chest. Zipper to right of center, black ribbed hem, thick red scarf collar. No arms or head.
Top right: Only ONE big athletic sneaker, flat foot soles, toe pointing screen RIGHT at 60 degree rotation, HALFWAY BETWEEN the front view sneaker and the side view sneaker. Show laces and the side vents and orange heel, identical colors as reference.
Middle left: Single ivory orange sneaker with toe pointing right at 75 degrees, almost side profile. Show a little of the dark tread under the front of the toe as it lands heel first.
Middle center: One flat ivory running sneaker from the INNER or medial side of the OTHER FOOT with toe pointing screen right.
Middle right: Single sneaker in right profile seen slightly from the BACK, showing more of the orange heel, toes to right. Flat horizontal sole. For leaving the ground.
Bottom left: Isolated black gloved hand and very short wrist stub, BACK of a relaxed hand as if gently walking, wrist above and fingers hanging DOWN loosely slightly curled, thumb to right, black padded racing glove on back. Same black cuff and grey angular panel as reference.
Bottom center: Opposite relaxed black gloved hand with curled fingers pointing DOWN showing thumb-side of palm, matching black cuff. Short wrist on top.
Bottom right: A single open black gloved hand showing back of hand, fingers spread slightly like a sprinter keeping balance, fingers point DOWN, wrist straight above. No arm.
Keep a perfect 3x3 grid of nine clean objects entirely isolated on transparent background. No grid lines, no words, no text, no watermark, no extra objects, no assembled character, no shadows on background.
```

内置 imagegen 单独生成 [晨间海湾底图](../assets/morning-bay.png)，护栏、地面、阴影和飞鸟在运行时绘制。

```text
Use case: illustration-story. This is a wide landscape panoramic Japanese animation film background plate for a side-scrolling game. Widescreen extremely wide 16:9 composition. NO characters, NO foreground, NO floor.
A gorgeous light-filled ultramarine and turquoise bay at first morning light on a breezy summer day. We are on a high coastal elevated train platform looking horizontally across the bay to a distant gleaming Japanese coastal megacity. Quiet blue water at the bottom reflecting small streaks of sunlight. The city's slim elegant white and blue futuristic towers are hazy in the distance, concentrated near far left and right sides of the image. One distinctive tall tower with an orange tip on far left. Faint layered slate misty mountains behind. Large soft cream-white cumulus clouds frame both sides of a rich cobalt-to-sky-blue clean sky. Graceful sweeping thin cloud accents, streaks of wind, sunlight coming from high right.
The horizon is level at 64% of the picture height, open sea below from 64% to the bottom. The middle part of the picture must be very simple soft pale blue negative space with no salient detail to make an incoming runner readable. Sophisticated anime background art, painterly fine detail, crisp cel graphic shapes, painterly hard edged cloud masses, cinematic atmospheric depth, pastel mint and azure palette with a few warm gold sparkles, optimistic clean bright. Seen straight from the side very far away. No overhead camera. No large bridges in front, no nearby buildings, no land or rooftop on near side of bay. NO train, NO railway tracks, NO railing, NO walkway, NO people, NO text or letters, NO logos, NO watermark. Pure scenic background.
```
