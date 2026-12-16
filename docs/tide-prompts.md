# 《潮汐之心》原始提示词

全部美术素材由内置 imagegen 生成。下列顺序按素材依赖分组。除月夜潮池外均请求透明背景，生成后直接保留 PNG。精确复现使用归档图片，重新生成后要复核透明边缘、尺寸、关节和眼位。

## 1　角色原案

[tide-concept.png](../assets/tide-concept.png)　原创设定。先定下体量、面甲、珊瑚、腹部褶皱和日轮胸核。

```text
Use case: stylized-concept. Design and paint ONE original astonishing cinematic Japanese 2D fantasy game boss character, a gigantic ancient tidal guardian called the Tidemaker. A solitary massive gentle but awe-inspiring spirit of the deep ocean, a hybrid of humpback whale anatomy, ancient jade temple guardian and sea-turtle kaiju, NOT humanoid armor. The entire idea is immense rounded weight: a squat hulking primate-like silhouette with an enormous barrel chest and fat round soft whale belly of pale blue-gray horizontal pleated ventral folds widening toward the bottom, very small wide-set sturdy legs and giant heavy arms almost touching ground. Crouched standing in a relaxed powerful pose seen from the FRONT THREE-QUARTER, head looking toward screen LEFT, BOTH arms and BOTH feet visible. Enormous muscular dark petrol blue skin, chunky layered deep peacock turquoise shell plates on back and shoulders, thin intricate polished golden bronze scroll edges with art nouveau Japanese wave ornament. A large luminous circular gold sun seal with glowing amber center on its upper sternum. Head is a striking broad carved IVORY white ceremonial whale mask, two glowing narrow gold eyes in a black inset, blunt broad angular lower jaw, gold filigree, vermilion accents, majestic branching RED CORAL antlers like asymmetric bonsai, very distinct. Tiny clusters of red coral on shoulders too. Long powerful biceps. Huge blue armored forearms ending in weighty clenched four-digit dark stone fists, golden spiral motifs and jade barnacles. Short planted heavy feet, dark chunky toes tipped with ivory nails. A single thick vermilion braided rope with tassels draped low around one shoulder. Distinct masses, very strong negative space around limbs. No props.
Style: meticulously hand-painted stylized 2D anime game production key art. Strong expressive tapered dark ink contours, sophisticated painted cel shading with ocean reflected turquoise accents against midnight indigo shadows, very sharp golden decoration, warm rim light, glowing seams, gorgeous sculptural sense of volume. Not photorealistic, not 3D, no plastic toy. Readable even at small scale. Wide frame, entire character centered from coral tips to fingers and feet fully inside canvas with padding, isolated on genuine transparent background. NO environment, no ground shadow, no effects, no bubbles, no text, labels or frame, no other figures.
```

## 2　首轮分件

[tide-rig-draft.png](../assets/tide-rig-draft.png)　参考角色原案。首轮有灰色关节截面，实际试拼后在肩肘与腹侧露出。保留作问题示例。

```text
Use case: identity-preserve. Image 1 is the original character concept, Tidemaker, a gigantic round whale temple guardian. Transform the reference into production cutout animation sprite parts, with real transparent background. SQUARE high-resolution 3-by-3 invisible regular grid. Precisely nine completely separate floating parts, one per cell. Preserve the exact style, impressive anatomy, colors, delicate hand-painted gold patterns, details, identity and front three-quarter view, facing screen LEFT. Draw all previously hidden rounded joint surfaces on each piece. CRISP solid outlines, same cel-shaded dark ink and painterly textures. No glow haze outside the outlines, no shadow, nothing between pieces. Use maximum space inside each cell but leave clear empty transparent margins to each other and to page edges. Different parts scaled to fit their own tile.
TOP LEFT: ONLY the complete whale HEAD looking to the LEFT with ivory golden mask, glowing amber eye, jaw and short thick neck, include the entire beautiful two branching scarlet red CORAL antlers. No shoulders or chest.
TOP CENTER: ONLY the wide round barrel TORSO from dark blue chest through huge plump silver blue pleated belly with exactly the golden amber round sun core on the high chest. Smooth rounded egg-shaped outline, broadest at lower belly, entirely filled in. NO arms, no legs, no head, no back shell, no tassels.
TOP RIGHT: ONLY a single broad dome-shaped stack of overlapping teal-and-gold turtle carapace plates, the back armor shell, viewed like the right of the original, filled and rounded, no body attached.
MIDDLE LEFT: ONLY the near upper arm from the right of the reference, with ornate teal shoulder shell, coral cluster and thick vermilion rope tied to the shoulder pad, NO hanging tassel. Full dark blue bulging muscular biceps down to rounded blue elbow at bottom. Vertical. NO forearm, no hand.
MIDDLE CENTER: ONLY the opposite upper arm shown on the left of the reference, same coral and gold pauldron and dark bulky muscle to elbow, no rope on this side. NO forearm or hand. Vertical.
MIDDLE RIGHT: ONLY ONE red silk hanging tassel attached to a short braided red string, with beautiful gold clasp. Vertical, isolated.
BOTTOM LEFT: ONLY the near right-of-screen complete armored LOWER ARM with attached huge clenched stone fist at bottom, identical to reference, teal curved plates with gold spiral, knuckles and thumb facing viewer, starting from a rounded dark blue elbow at top, thumb on screen left. Vertical.
BOTTOM CENTER: ONLY the opposite complete lower arm, with attached FIST, mirrored forearm with thumb on screen right. No upper arm. Vertical.
BOTTOM RIGHT: ONLY ONE short squat blue dinosaur LEG from rounded thick haunch at top down to grounded gold-trimmed foot and toes with ivory nails, facing a little left.
Transparent background. No body assembly. ONLY NINE FULLY ISOLATED ITEMS, NO text or grid, no labels, no dropshadows, no glow, no gradient behind, no environment, no touching.
```

## 3　修正分件

[tide-rig.png](../assets/tide-rig.png)　以上一张初稿为参考，补全关节表面。运行时使用此图集中的躯干、甲壳、近远臂、短腿和绳穗。

```text
Use case: precise-object-edit. Make just one targeted correction to this 3x3 transparent production character sprite atlas: erase ALL visible grey circular/elliptical joint discs or cross sections and cover them seamlessly with the neighboring color and natural painted organic surface folds. In particular on the big round torso in top middle, remove every grey ring at top, shoulders and legs, extend the dark blue organic skin of the shoulders and pleats of the light silver whale belly naturally to the very edges instead. Cover the cut ends of neck and all limbs (especially tops of forearms, on both fists) with the same dark blue muscle texture and NO sockets, no cross sections, no grey painted metal circles, no holes. Preserve the amber core and gold decorations. Preserve exactly the same nine separated items, contour shapes, detailed brush painting and colors. Preserve each object's position, size, alignment and all blank spacing between parts, no rotation or rearranging. No words, no dividers, no borders. Transparent outside of all sprites, no glow or shadows on the background.
```

## 4　头部四个角度

[tide-faces.png](../assets/tide-faces.png)　参考角色原案。按各自眼位和颈根重新量锚点。

```text
Use case: identity-preserve. Reference is the original broad white masked whale deity with red branching antlers. Draw a precise turnaround atlas for JUST ITS HEAD cropped at the base of the neck. All the same majestic ivory armored whale mask with the same thin gold trim and red under-eye ornament, amber slits for eyes, silver pleated throat, and two coral red branching antlers each curving up then out. No torso, no arms. Flat transparent background. Four entirely separate clean head sprites in an invisible 2 x 2 grid of equal square cells. Each complete set of antlers must be within the same cell as its head, no clipping or overlaps. Each head about the same size and facial expression. All heads look TOWARDS SCREEN LEFT or toward camera.
Top left: looking to screen left in left-side PROFILE, one eye visible, low flat forehead.
Top right: mostly left but more toward camera, matching the exact reference facing and angle, face at 3/4 to the LEFT, one full eye and small hint of far eye.
Bottom left: 3/4 front, facing just 22 degrees to the LEFT of center, BOTH eyes visible, wider neck, slight asymmetry.
Bottom right: COMPLETELY FRONT FACING straight at the viewer. Perfectly symmetrical face with amber eyes.
Use the same fine ink outlines, ornate hand-painted creature design, amber gem eyes, high detail. Four isolated cutouts, no circular connector caps at base, fill neck with dark blue, no other parts. NO text or labels, no borders, NO glow or shadow outside the silhouette, no background, real transparent PNG.
```

## 5　月夜潮池

[tide-bay.png](../assets/tide-bay.png)　独立生成的场景底图。

```text
Use case: illustration-story. A gorgeous cinematic WIDESCREEN film background painting for a high-end hand-painted fantasy 2D animation. Landscape wide 16:9 composition. Empty setting, NO characters. We stand at water level in an enormous ancient sanctuary of the tides open to the ocean, during luminous deep blue NIGHT. In the far distance at CENTER, a wide opening with layers of pale cyan luminous coastal mist, delicate receding silhouettes of sharp distant mountains, huge ice-blue lunar sky, streaming wisps of clouds. A round ivory moon in UPPER LEFT quarter at x=22%, y=20%. Dark shadowy soaring ruined basalt pillars with eroded golden spiral carvings and long hanging vines frame the extreme left and right edges only. Far twin waterfalls pour down into silver mist along the sides. Small embedded gold votive lamps, very sparse specks of warm light on the two edges. A sense of ancient monumental scale. Dramatic deep dark navy at edges, strong atmospheric luminous frosted blue negative space through center behind a future character. Keep the central 62% unoccupied with soft atmospheric detail and bright moonlit haze. A perfectly LEVEL horizontal ocean surface across lower 28 percent of picture starting at y=72%. A calm dark blue mirror-like tidal pool in foreground, painterly luminous thin horizontal azure reflection streaks and subtle gold reflections at sides, no obstacles or rocks in the water. NO ground or platform, nothing standing front, no buildings in center, no characters, no creatures, no people, no boats, no text, no UI or symbols. Rich stylized 2D game art illustration, detailed elegant atmospheric matte painting and anime film, expressive confident brushwork, ornate yet clean and quiet, inky lines, brilliant backlighting, amazing depth and clarity. No vignette border, full bleed.
```

## 6　破浪的波峰

[tide-surge.png](../assets/tide-surge.png)　独立生成的浪峰图形。浪花运动、泡沫、反射、光轨和水滴由代码控制。

```text
Use case: stylized-concept. An exceptionally beautiful hand painted effects element, one isolated dramatic curling plume of deep ocean seawater flung up into a broken crest with lots of flying foam, for a Japanese 2D fantasy game. Wide 3:2 frame. Transparent PNG. Side view. The source of the wave is at the lower LEFT, rushing diagonally up and out towards the top RIGHT and breaking over to the right, like a spectacular huge staggered spray of multiple sweeping tapered S-shaped jets after a gigantic impact. A very powerful sense of direction from bottom left to top right, filled with graphic sharp delicate white seafoam and many separate droplets shedding from the upper arc. Layered curving opaque cerulean cyan turquoise translucent liquid sheets, lit from behind by moonlight. Exquisite woodblock foam tips, high end anime splash VFX, graceful confident brushstrokes and stylized 2 tone shadows with brilliant almost white electric cyan highlights, painterly not photorealistic, no black ink contour. Isolated with blank transparent gutters, tiny tip droplets all contained, no background, NO sea horizon, no shadows, no seabed or ground, no other object or characters, NO lettering, NO frame. Single splash only.
```

## 7　鲸灵与两片胸鳍

[tide-starwhale.png](../assets/tide-starwhale.png)　透明图集为 1774 × 887。上方是身体及尾鳍，下方为深色近鳍、浅色远鳍。眼睛和两肩的坐标在 [tide-whale.js](../src/tide-whale.js) 中标定。若换图，应重测头尾范围、尾柄关节、胸鳍根部和亮星位置。

```text
Use case: stylized-concept. Production-quality transparent game sprite atlas, LANDSCAPE. Original mythical astral humpback whale spirit for a painterly East Asian fantasy 2D action game. Exactly 3 separate painted islands on alpha, no scenery, no cast shadows, text or guides. Everything has generous transparent margins, nothing touches, every extremity visible.
Upper 60 percent of canvas: one entire majestic humpback whale swimming horizontally, straight neutral spine, strict side view with its massive, rounded rostrum and jaw on the left, tapering tailstock and complete forked horizontal crescent flukes in slight perspective on the right. NO side flippers on this body, leave the sides unbroken. Strong beautiful natural whale anatomy: small luminous amber eye with sweeping delicate antique gold ornament like a curled wave, pearlescent white-blue pleated throat, deep ultramarine skin dappled with galaxies and pinprick stars, a few elegant thin flowing gold constellation marks along the spine, brilliant cyan glowing water caustics and a foaming edge of pale turquoise moonlight, tiny dorsal fin. Dark and light shapes with strong readable silhouette. It embodies the night sea, quietly godlike. A luminous celestial animal, not a machine.
Lower third of the image, well separated below the whale with empty alpha between, arrange the two detached long tapered elegant humpback pectoral flippers, side by side in a single row, each about one third of the whale length. Each has an overlapping rounded shoulder root at left and tapers to the right, tubercles on its leading edge. Left flipper shows starry blue dorsal face with gold line accents, right flipper shows pale glowing pleated underside.
Crisp beautiful hand-painted fine gouache and enamel illustration, saturated luminous blue-on-blue shading and moonlit white edges with restrained gold details, like high end Japanese RPG summon art. Alpha silhouette clean, unbroken opaque illustrated forms. No glow fog outside silhouettes, no outer splashes or ribbons, no loose stars, no other animals, no panels.
```
