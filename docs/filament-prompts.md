# 《弦光》美术图集和生成记录

[角色设定板](../output/FILAMENT-character.png) · [制作笔记](filament.md) · [通用流程](research-guide.md)

以下为这部作品调用 imagegen 时的英文原始提示词。首张是原创角色设定，第 2–6 张都只以上面这张角色原案为参考。第 7、8 张分别生成对手和舞台。使用 Galgame 官网页面观察构图与光色，未将其中的画面作为生成输入或游戏素材。

需要精确复现时，直接使用仓库中的八张 PNG。重新出图时要检查透明边界、关节包边和分区间距，再更新 [动作](../src/fila-motion.js)、[绘制](../src/fila-art.js) 及[鸟灵](../src/fila-raven.js)里的图集坐标。图片尺寸相同，也可能需要重新标定锚点。

## 1　铃岚原案

[fila-concept.png](../assets/fila-concept.png)　1024 × 1536。从人物设定直接生成。制作分件时，将此 PNG 作为身份、颜色和衣褶参考。

```text
A premium Japanese visual novel character key illustration on transparent background. One full-body original adult anime heroine, 24-year-old Linglan, a calm athletic courier of the twilight sky. Mature adult proportions, about seven heads tall. Camera at waist level. Three-quarter standing pose facing screen RIGHT, elegant weight shift, hands away from sides, feet planted apart, alert and confident ready to spring. Complete figure, ponytail, fingers, shoes and fabric entirely inside portrait canvas.
Distinctive identity: warm luminous fair complexion, fine mature almond amber eyes with crystalline vermilion ring and intense highlights, a few wispy powder-blue bangs, glossy icy silver-blue hair with rich periwinkle shadows. ONE long high ponytail tied on the back of the head with a large vermilion braided cord knot, tapering into flowing turquoise tips, sweeping out to screen LEFT. A single small gold four-pointed spark hairpin at her temple. No animal ears.
Costume: sporty high-collared pearl-white short flight jacket, loose three-quarter sleeves ending in dark ribbed elbow cuffs, elegant narrow dark navy piping, one bright vermilion flight stripe down outer upper arm, little angular gold clasps. Closed dark navy fitted high-neck full length undershirt, high-waisted tailored deep navy skort with short pleated overlapping panels, tiny gold fasteners and a diagonal red belt. The silhouette is athletic, full coverage. Fully opaque midnight navy tights to the feet, short vermilion ankle bands, gorgeous white high-top racing boots with gold buckles and scarlet soles. Slim dark half gloves and a single luminous cyan bangle at each wrist. At her neck a saturated vermilion scarf knotted at the nape with two free long flame-red fabric ends flying left in the wind.
Exquisite commercial Japanese galgame CG, confident polished anime face, expressive eyes, elegant precise tapered dark colored line art of varying width, clean cel shading, carefully painted bounced light, delicate warm orange sunset rimlight on the left and cool cyan edging on the right. Consistent stylized anatomy. Strong large color shapes with readable design. Character only. No prop, no magic effects, no text or sheet layout, no logos, no weapon. No ground, cast shadow, outer glow or scenery. Transparent background.
```

## 2　上衣与裙摆

[fila-body.png](../assets/fila-body.png)　1254 × 1254。参考铃岚原案。左右分别给常态和冲刺，上衣、裙摆要有能重合的腰线。

```text
Use the attached reference, our original adult 24-year-old fantasy courier. Re-illustrate her CLOTHING ONLY as real production parts for animating this character. Preserve the exact design, shapes, cel shading, dark fine ink outlines, gold details and proportions of the clothing. NO MANNEQUIN, NO PERSON, NO ARMS, NO LEGS, NO HEAD, NO HAIR. Focus on a clean 2D texture atlas, 4 distinct, isolated, non-touching parts in a 2 by 2 grid. All parts upright. Keep each fully inside its own quadrant with an empty transparent gap, on real transparent background. No grid lines, numbers, shadows or text.
TOP LEFT: EXACTLY her ARMLESS upper body in the reference direction (3/4 facing viewer's RIGHT), from the short red wrapped scarf collar to BELOW the belt line, WITHOUT sleeves. Pearl-white fitted cropped open jacket around a midnight-blue high-neck top as shown, gold diamond clasps and piping, fully clothed solid dark midriff down to a rounded waist cap, small red scarf KNOT on back of neck to the left but NO flowing ends. No neck sticking out. The shoulders themselves should be rounded closed white caps, no holes, no dark circles. Shoulders end right where sleeves would normally be stitched. NO sleeve or arm or skort.
TOP RIGHT: the very SAME armless torso in strict side profile facing screen RIGHT (chest contour on RIGHT edge, back edge on LEFT). Same red scarf collar and gold clasps. Still no sleeves, no arms, no head or hair.
BOTTOM LEFT: an isolated high-waisted dark navy pleated skort from this reference with the diagonally slanting red belt, gold buckle and two tiny gold tabs. Natural 3/4 facing screen right. Draw a great clear pleated flared hem. Entire skirt only. Front panel covering shorts. No legs or skin, no torso.
BOTTOM RIGHT: same skort with belt in a pure side view facing screen RIGHT, the pleated hem kicking up a little toward the LEFT with motion, as she dashes to the right. Entire skirt only. No legs or skin.
All are beautiful large precisely refined anime illustration parts matching the attached art. No external lighting halo. Square canvas. FOUR floating clothing components only, two upper and two lower, separated.
```

## 3　袖子、前臂与手型

[fila-arms.png](../assets/fila-arms.png)　1536 × 1024。参考铃岚原案。肩球、弹力袖口、腕环要有足够的覆盖。手型按表演选择。

```text
Production assets for Japanese 2D game rigging. Repaint the attached 24-year-old anime courier's ARM COSTUME in 6 independent, opaque colored sprites using the EXACT style, materials and palette of the attached image. LANDSCAPE transparent PNG in a clear 3-column, 2-row layout with large empty gutters all around. Each part fills its own invisible cell. NO BODY anywhere in this atlas. No text, labels, borders, shadows, shine around edges, or background. Soft warm light from left, cool shadow from right. Consistent fine dark line art, delicate high-end anime cel shading. No cutaway surfaces, cross sections or exposed holes.
TOP LEFT cell: one upper arm white flight jacket sleeve hanging straight DOWN. Very top is a complete rounded shoulder dome. The broad upper sleeve is white, casually billowed with some folds, a sporty vermilion stripe running from shoulder to elbow. It ends with a navy ribbed elastic cuff at the bottom. Completely filled silhouette. NO forearm and NO hand.
TOP MIDDLE: one isolated slender warm peach forearm pointing straight DOWN. At top draw smoothly rounded skin (the elbow), gently tapered toward the bottom wrist. A slim luminous cyan bracelet at the wrist near the lower end and just a small dark navy glove wrist band below it. NO hand, NO fingers, NO upper sleeve.
TOP RIGHT: a firm closed fist in dark fingerless glove from this design, knuckles at bottom, wrist at top, side view facing right in an athletic natural shape. Just the hand with a rounded overlapping glove cuff at wrist. No arm.
BOTTOM LEFT: a graceful relaxed half-open hand in the same dark fingerless glove, straight down, gently curved natural fingers, wrist at top. Hand only.
BOTTOM MIDDLE: a decisive outstretched spellcasting hand, dark fingerless glove and elegant fanned open fingers reaching DOWN, wrist at the top, back of hand towards viewer. Foreshortened stylized perspective, correct anatomy, adult, 5 fingers.
BOTTOM RIGHT: a single open hand raised in a STOP gesture in profile with fingertips pointing RIGHT, slightly spread, palm flat, thumb uppermost and wrist on the LEFT, same dark navy fingerless glove.
ONLY the six separate 2D costume and hand assets described, no additional motifs. Keep all six pieces separated by at least 50 transparent pixels, fully inside the frame.
```

## 4　腿部和靴子

[fila-legs.png](../assets/fila-legs.png)　1774 × 887。参考铃岚原案。踝关节在靴子内部，靴底轮廓在源图中单独标定。

```text
Hand-painted Japanese anime game 2D leg rig parts. Re-illustrate the attached adult heroine's navy tights and white ankle racing footwear with precisely the same colors, design, lighting, cel shading, sharp dark fine line art. Four completely separate large floating game assets, on a genuine transparent background, evenly spaced in a SINGLE horizontal ROW, equal sized roomy invisible columns, do not overlap or touch. LANDSCAPE format. No ground or cast shadows.
From left to right:
1. a vertical upper leg piece ENTIRELY covered in the reference opaque midnight-navy tight fabric, top from hip joint to bottom knee, tapered athletic shape, the top and bottom MUST be smoothly rounded caps of continuous dark cloth, no flat cuts, no holes, angled very slightly in 3/4 facing right. NO SKIRT, no boot.
2. a separate vertical shin and calf piece, rounded closed upper knee at top to narrow ankle at bottom, same opaque navy tights, fully capped in navy, ankle with narrow vermilion red band. No shoe.
3. one detached boot in pure SIDE view facing screen RIGHT, sole flat on invisible ground, a short white high-top racing boot with red striped outsole, two small gold buckles, white straps and gray laces from the exact reference, red ankle band over its top. Just the boot with no leg.
4. the very same racing boot, turned slightly toward camera, in three-quarter view with toe pointing to the lower right, complete sole, red ankle band on top. Just the boot with no leg.
Only ONE of each part, four artwork islands with empty gutters in between. Equal level of polish, soft silver light, warm orange rim lighting on left, dark blue cool shadow on right. No explanation or text of any kind. No grid. No other body parts or skin, no decorations outside the pieces.
```

## 5　面部表情与侧面

[fila-face.png](../assets/fila-face.png)　1254 × 1254。参考铃岚原案。安静、闭眼、呼喊和高速侧身。眨眼只取第二格眼窝。

```text
For an original animated visual novel. Exact attached character identity, face and palette. Production HEAD AND EXPRESSION sprite atlas on transparent alpha, SQUARE 2x2 equal quadrants with a generous blank gutter. Exactly four HEADS ONLY, no body, no costume or shoulders, all same proportions, same scale, do not touch. Beautiful Japanese galgame event-CG quality. Mature 24 year old woman. Gorgeous luminous amber-orange iris gradients and pinpoint catchlights, intense fine lashes and eyebrows, pale warm skin. Silvery ice blue wispy hair, cool lavender-blue shadows, fine loose windblown strands at cheek, asymmetric swept bangs, small four-point gold star pin above the visible ear. Each hair mass is pulled back tightly high up to the crown behind her head. ONLY a very short base of the ponytail, with attached looped vermilion braided ribbon tied to it and two little hanging silk tassels. DO NOT include the cascading ponytail itself; that's a separate part. Short natural neck ending smoothly below jaw. Clean varied cel ink, exceptional polished color, warm peach rimlight from the left, cyan rimlight from right.
UPPER LEFT: her beautiful calm focused neutral face with both eyes open, gaze directed to the RIGHT of the screen. Classic 3/4 view (35 degrees from front) looking at eye level, both eyes clearly visible.
UPPER RIGHT: EXACTLY THE SAME VIEW and expression as upper left, but her eyelids are gently closed, for a blink, same position of all hair and features.
LOWER LEFT: the same three-quarter view looking hard toward the right, fearless furrowed brows, challenging eyes, mouth slightly open as she calls out.
LOWER RIGHT: a strict side PROFILE of her looking RIGHT, just one eye visible, brows fiercely determined, intense speed pose, lips pressed together.
No neck accessories, no clothes, no long ponytail, no extra hair pieces, no letters, no backgrounds, no glow or shadows around silhouettes. Fill each region with one large head but leave a transparent margin on every side of each.
```

## 6　马尾与围巾

[fila-flow.png](../assets/fila-flow.png)　1774 × 887。参考铃岚原案。两种长条的根部都在右侧。围巾第二条使用同纹理的缩短版本。

```text
Generate the two detached wind-blown accessories of this original anime character as 2D game sprite layers. NO HEAD and NO PERSON anywhere. Transparent background. Wide LANDSCAPE canvas. TWO SEPARATE HORIZONTAL strips with a large clear transparent gap.
TOP 60 percent: a single very long high ponytail ONLY. The narrow bound root is on the far RIGHT. From the right it curves upward just slightly, billows out in a rich thick unified bundle of graceful flowing silver-blue locks that sweep to the LEFT horizontally, then split into delicate tapered cyan-turquoise wisps and curls at the far LEFT. Side view as though blown back in a wind toward the left. Make it glossy, detailed large anime hair shapes with beautiful airy fine flyaway strands. Color matches exactly the original attached illustration. Icy silver hair at the root and middle, rich blue lavender shade planes underneath, warm sunset rimlight at the upper edge, dipping into clear turquoise accents in the tips. No hair tie, no ribbon, no bangs, no braid, no red on this part. JUST one very long elegant ponytail flowing horizontally to the left with both ends entirely inside its area.
BOTTOM 32 percent: a SINGLE long flowing vermilion scarf streamer, root on the far RIGHT, broad waving red fabric tapering to a pointed tip on the far LEFT, horizontal with a subtle S curve. One pure crimson silk scarf tail with deep dark red shadows and bright warm highlights like the reference, no other objects.
Equal horizontal lengths. Fine dark tapered ink contours and exquisite premium Japanese visual novel cel paint. Leave transparent margins on all sides of each object. Transparent PNG with no external shadow, no glow, no text, no ruler, no border, no background. Must be two floating accessories, no face or body.
```

## 7　黑翼鸟灵与纸鹤

[fila-raven.png](../assets/fila-raven.png)　1536 × 1024。独立生成。四个区分别是躯干和面具、翼、丝尾与折纸鹤，飞行动作来自后续的骨骼和关键帧。

```text
Production sprite parts atlas for an original fantastical Japanese visual novel. Landscape 3:2 canvas with genuine transparent background. EXACTLY FOUR large ISOLATED, separate, non-touching object illustrations, one in each QUADRANT, evenly spaced wide transparent empty gutters: left half and right half, upper and lower rows. No visible grid, labels or lettering. All parts of ONE mythical flying crow shrine spirit, a nonhumanoid bird made of folded black lacquered origami and vermilion paper, elegant threatening and mysterious. Deep ink purple black with rich violet blue facet highlights, glowing thin vermilion and amber gilt edges like kintsugi. Painterly Japanese anime action game art, crisp cel-shaded brushwork, polished and richly detailed like a premium hand-painted boss sprite. Warm sunset rimlight. Light enough shadow hues to read against navy.
TOP LEFT: the complete CENTRAL BODY ONLY, without wings or tails. Dynamic THREE QUARTER view toward the LEFT. A very dramatic, beautiful, fierce long white lacquered avian ceremonial mask with a hooked beak pointing LEFT, flame-red painted red eye lines and fiercely glowing vermilion eyes, black swept hornlike crown feathers, red tassels, connected to a compact round feather-ruff chest of dark origami with a glowing red diamond sun in its center and feather tufts ending in downward points. No human features or legs or arms.
TOP RIGHT: ONE single complete extended wing. Its round shoulder root on the LEFT sweeps out and upward to a majestic rightmost tip. Elegant jointed feather shapes, layered angular stepped obsidian plumage, jagged long primary feather tips, fine glowing red/gold ornament along the leading edge. Full unattached wing only.
BOTTOM LEFT: one single long flowing segmented arc of tail feathers. The widest root is on the left, three tapering trailing ribbony black and crimson paper streamers with gold trims sweep out to fine points to the right, ONE connected elegant flourish.
BOTTOM RIGHT: one solitary separate stylized folded vermilion paper origami crane, angular red and orange with warm gold fold lines, beak to the LEFT, wings lifted, simple iconic pure shape.
CRUCIAL: actual transparent PNG alpha. No ground, shadow, text, effects, background, blur, loose particles or glow outside the silhouettes. Leave a clear 6% transparent margin on all four sides of each of the four separate parts. No cropping.
```

## 8　傍晚的海上站台

[fila-station.png](../assets/fila-station.png)　1672 × 941。独立生成。不透明场景底图。远近镜头通过缩放、位置、景深、色调与投影分层处理。

```text
A breathtaking original 16:9 cinematic hand-painted Japanese visual novel event background for a 2D anime fighting scene. Ultra wide SIDE VIEW of an empty, long straight outdoor seaside railway station platform in Japan floating high on a bridge above the ocean in the blue hour of a glorious sunset. Empty foreground arena and unobstructed broad center for action. Single unified landscape illustration. Art direction: gorgeous lyrical golden hour feeling, immense sky, bittersweet summer nostalgia, masterful anime film background painting, meticulously painted detail with clean restrained contour linework, rich saturation, fine atmospheric depth, thin clouds on enormous painterly cumulus and long diagonal contrails.
Composition must be level. Face the platform BROADSIDE from beside the railway, not looking down its length. Top 65% of canvas is expansive cobalt, indigo, periwinkle through pink and intense tangerine sky, sunlight breaking dramatically through huge rose-lit cloudbanks framing the sides, luscious luminous peach sky near the horizon and a tiny bright low evening sun just RIGHT of center near the horizon. Far off silhouette of an island town and curved viaduct in hazy blue, twinkling lights, the distant sea between. Just a few elegant thin overhead electric wires cutting diagonally across the top edge. Tall detailed weathered blue-green Japanese station canopy, iron pillars and overhead beams at the far LEFT BORDER only, one warm glowing hanging rectangular lamp. Far right edge just a single thin power pole, a small round red signal light. Low delicate railings and cables at back edge of platform. Make sure that there is no vertical object in the central 75% of the frame.
Bottom 25% is smooth dark cool blue tiled concrete platform floor all across from left edge to right edge. Platform goes STRAIGHT LEFT TO RIGHT, gleaming gold horizontal reflected sunset on damp concrete tiles and a single narrow yellow guidance strip crossing HORIZONTALLY near back edge. Entire floor flat with NOTHING on it. No train, no tracks on the platform, no stairs, no fences in front, no people or figures or animals, no lettering or signs or readable text, no graphics or borders. Luminous high contrast.
```
