# 本次使用的 ImageGen 提示词

四张美术素材均通过内置 imagegen 生成。下面保留了实际发送的完整提示词。重做时附上对应参考图，生成结果仍需要重新检查。要精确复现本片，请直接使用仓库内已验收的 PNG 和绑定数据。

## 01　狐面角色设定

[flux-concept.png](../assets/flux-concept.png)　全新生成，透明背景。该图确定角色身份、比例和配色，动画运行时不直接使用它作为整张贴图。

```text
Use case: stylized-concept
Asset type: an original premium 2D side-scrolling animation character design, single full-body cutout, transparent RGBA.
Design one ridiculously cool adult urban courier called FLUX, with a sleek aerodynamic white ceramic robotic fox helmet (two large pointed swept back mechanical ears with black insets, a short sharp fox muzzle, black glass visor with ONE luminous cyan tapered eye slit in profile, two vermilion racing stripes, a round black earpiece with a yellow center). No human face, no hair. Compact, athletic adult figure, about 6 heads tall including ears. High vermilion scarf tied at back, two long separate tapered vermilion scarf tails streaming horizontally to screen LEFT, one above the other, never touching the arms. Cropped puffy vivid safety-orange techwear bomber jacket with a thick folded hood, black panel seams, canary yellow pull tabs, bold off-white graphic chevrons on the sleeve, black ribbed cuffs and hem. Fitted black gloves. Charcoal almost-black baggy tapered technical cargo jogger pants with one big side pocket with orange webbing tab on the outer thigh, visible knee seam or small black circular knee cap, graphite shin wraps. Oversize beautifully designed ivory high-top running sneakers with angular orange heel guards, hints of luminous cyan in the segmented spring soles. No weapons, no backpacks, no props.
Pose: standing poised to run in STRICT right-facing SIDE PROFILE, head looking right, upright chest only slightly forward, one leg forward with the other behind in an open stride BOTH feet planted, feet pointing right. Near-side arm hanging slightly back away from body, far arm slightly forward, both hands relaxed athletic half-fist, negative space between the arms and torso and between legs for rigging. Clean silhouette.
Style: strikingly stylish high-end Japanese anime key visual crossed with crisp bold graphic cel shaded street art, confident tapered dark ink contours, dimensional cut shadows and small highlights, beautiful folds, premium crafted shoe and helmet details, strong shape design, limited colors, cool blue edge light on shadow side. Instantly iconic even small. Side view orthographic. Full figure including scarf tips, ears and soles entirely within image with some margin. Isolated on genuine transparency, no environment, no shadow on ground, no motion effects, no particles, no text or letters or logos, no watermark, no variations. Square or portrait framing as needed.
```

## 02　狐面分件

[flux-parts.png](../assets/flux-parts.png)　参考第一张角色图生成，透明背景。检查九个部件彼此独立、关节补全，按实际像素位置登记锚点。

```text
Use case: identity-preserve
Input image 1 is the exact original character reference. Turn this design into a professional CUTOUT RIGGING SPRITE ATLAS on a transparent background. SQUARE 3 by 3 invisible grid. Draw ONLY nine individual SEPARATE isolated modular body parts in the same polished anime cel style. Every part is floating in its own one-ninth cell, large, centered, NEVER touching another part, blank transparent gutters on every side. Fill in the hidden surfaces, close each joint with a rounded overlap end. Strict right-facing side view for everything. Keep exact colors, linework, proportions within each piece, graphics and identity of this character. Scale each piece to fit its cell. No full character.
TOP LEFT: the complete white fox helmet only, profile facing right, both ears, black visor glowing cyan eye, yellow earpiece, vermilion stripes and short dark neck stub. NO scarf or jacket.
TOP CENTER: the orange jacket TORSO only, right-facing profile, puffy hood at back, include the red scarf COLLAR around neck with little knot at back left, black elastic waist, yellow zipper pulls. NO scarf tails, absolutely NO sleeves, arms or head. Fill the orange side of jacket where the arm was.
TOP RIGHT: a single long thin red flowing scarf tail ribbon, horizontal from right to left, tapered pointed flared tip on left, little gathered attachment at right. No knot or neck.
MIDDLE LEFT: just ONE upper arm puffy orange jacket sleeve with three bold white chevrons and a black shoulder patch, round shoulder at top, round elbow at bottom. Vertical. Upper arm ONLY.
MIDDLE CENTER: just ONE lower arm orange puffy jacket forearm sleeve from rounded orange elbow at top to black ribbed cuff at bottom, vertical. No hand or upper arm.
MIDDLE RIGHT: just ONE black gloved closed runner's fist, short wrist on top and fist at bottom.
BOTTOM LEFT: just ONE upper leg. Near side black baggy cargo THIGH with big side pocket and orange strap, rounded hip at top, rounded end at knee. Vertical. No shin or foot.
BOTTOM CENTER: just ONE lower leg. Black pants SHIN from round knee at top down to the bunched up black pant cuff with slim graphite wrapped ankle below, vertical. No shoe or thigh.
BOTTOM RIGHT: ONE isolated high-top ivory orange and black sneaker with bright cyan details in sole, flat horizontal sole, toe to right.
NO other objects. NO words labels or text, NO boxes, NO grid lines, NO borders, NO shadows on background, NO connectors. All NINE objects spaced, fully visible, entire outer ink outline on each. Genuine transparent background.
```

## 03　港城夜景

[night-port.png](../assets/night-port.png)　全新生成，不透明背景。路面、桥栏、倒影、速度线及特效由场景代码绘制。

```text
Use case: illustration-story
Asset type: A cinematic widescreen panoramic BACKGROUND PAINTING ONLY for a high-end Japanese anime side scrolling 2D animation. Landscape 16:9 or wider.
An expansive view of the glimmering port district of a gorgeous futuristic coastal megacity in the blue hour of NIGHT after rain. Looking from a very high roof across a huge open gap to skyscrapers far away. Pure flat side-on elevation, city perfectly level, verticals vertical. No foreground whatsoever. Layer upon layer of graphic dark indigo and desaturated marine blue skyscraper silhouettes with inset pinprick window lights, red aircraft lights, teal strips, occasional vertical vermilion light bars, a light rail suspended over the distant city, radio towers, a few small distant streaks of flying transport. Vast distance and thin layers of luminous blue mist between the buildings. A dreamy luminous pale icy cyan round full moon in upper right third, half-veiled by painterly streaks of small shredded silver clouds. Stunning midnight cobalt to azure gradient night sky with glowing horizon. Cinematic scale.
Composition: A lot of open deep blue negative space and wispy clouds in the upper 50% of image. Small dark intricate skyline in the lower 50%, occasional taller towers extending up into sky near sides, a bright atmospheric cyan-blue haze towards middle behind skyline for contrast with an incoming runner. Image continues with buildings down to the bottom edge. Keep the middle open. Architecture is at a distance. Lush, incredibly refined, crisp hand-painted anime film background art, cel-shaded shapes, subtle atmospheric bloom, expressive brushwork. Cool palette, precious sparks of red-orange lights.
No foreground floor, no rooftop in front, no railings, no fences, no street, no road receding towards horizon. No big letters, NO typography, no graphic overlays, no characters, no people, no vehicles close to camera, no text, logo, frame, watermark. Full bleed.
```

## 04　鸦羽分件

[nox-parts.png](../assets/nox-parts.png)　参考第二张狐面分件图进行改装，透明背景。保留部件顺序、服装剪影和肢体比例，另行校准头盔、外套和鞋子。

```text
Use case: precise-object-edit
Image 1 is a 3x3 transparent sprite atlas for a right-facing side view adult anime runner. Create the same exact 3x3 arranged production-ready cutout rigging sheet on transparent background with a NEW CHARACTER SKIN. Keep the nine pieces' positions and outlines, rotation, length, joint placement, relative proportions, atlas layout, negative spaces, spacing all as close as possible. Keep ALL NINE parts separate in the same order as the original. Everything is designed for a sleek futuristic cyberpunk courier with signature raven motif instead of a fox. The only changes are as follows:
Top left only a different sleek dark midnight-purple black robotic RAVEN helmet (side profile facing right with short charcoal tapered beak, a bright golden yellow glowing eye slit, neon lavender and white angular racing stripes, circular glowing magenta earpiece, swept back FEATHER-like fins instead of ears, same general size as original head, small neck below). Top center torso only: a saturated bright turquoise cyan bomber jacket with white shoulder flash, purple pulls, yellow scarf collar. Top right floating ribbon identical but golden saffron yellow.
Middle left upper sleeve only, same shape, in bright turquoise cyan with a bold white stylized feather symbol. Middle center lower sleeve only, also bright turquoise. Middle right black closed glove with a yellow panel on the back of hand.
Bottom left upper cargo thigh only (rich dark indigo black baggy pants with pockets and a bright yellow tab). Bottom middle lower leg only (same dark indigo with a single purple stripe). Bottom right exactly same isolated high top sneaker shape facing right with same flat horizontal sole but recolor it white and teal with neon yellow lights. Make the design look insanely stylish and high-end anime hard cel-shading. No extra parts. No text, no full bodies, no labels, transparent gutters on all sides, no background or cast shadows.
```

## 给新角色改稿

先以步骤 01 固定朝向、角色比例、手势、关节和身份特征。把步骤 02 的角色描述改成新角色的衣服、头部和配色，保留部件清单和位置要求。若只是同体型换装，像步骤 04 一样把已验收的分件图作为参考，避免为了改配色而重新设计整套骨架。

出现缺件、两个部件粘连、手掌方向错误或视角不一致时，单独请求修正对应部件。保留其他区域、画布和透明度。复核新图边界，禁止沿用未经校准的旧坐标。
