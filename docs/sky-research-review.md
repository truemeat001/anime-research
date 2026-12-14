# SkyCourier 动画研究复核

**最值得沿用的做法，是在整人合成后检查同一条手臂。** 手套露出来时，能否顺着袖口读到前臂？若袖口只剩一条线，是被衣服、另一只手还是膝盖盖住？修完层序，手套和袖子的颜色是否仍属于同一套服装？这三个问题要分别验证。

旧研究提供了有用的对照实验。最直接的反例来自固定正面的一组动作。只把手掌和腕部移到前面，确实让手更常露出，却让疑似脱接事件从 515 增到 549。让同一条前臂的靠手一段随腕部一起移动，事件降到 339。这个结果支持测试局部层序，无法单独证明新角色的肩点、动作和配色正确。

本次把证据分为三类。**复算**表示从存档字节或结构化结果重新计算。**代码审查**表示核对执行条件与数据约定。**历史报告**表示原团队留有结果，本次没有重跑对应的完整渲染。下文的链接固定到审查时的提交，访问需要原私有仓库权限。

## 一、四个分支提供了多少独立证据

| 分支和快照 | 核查方式 | 结果 |
| --- | --- | --- |
| [main · 9df4e22](https://github.com/truemeat001/AnimationResearch/tree/9df4e2214e011c769a2c31283ec4b6f20d638215) | 比较 Git 树 | 只有 1 份 README，不能据此判断研究规模 |
| [archive/original-animation-history · e1b9713](https://github.com/truemeat001/AnimationResearch/tree/e1b971363ad04b84a2b352607fda3f7e9efaa432) | 复算版本内容及索引 | 265 条线性提交索引，167 个直接对象和 331 个前缀增量，共 498 个内容版本均通过 Git blob SHA-1 校验 |
| [archive/recovery-20261211-pending · c3f8257](https://github.com/truemeat001/AnimationResearch/tree/c3f82570a2dff3752dad8c3540f8059128a5472a) | 逐路径比较 blob ID | 所有 432 个文件在研发分支都有相同路径和内容。引用重叠记录时只计一次 |
| [development/skycourier-animation-research · 8f98dc0](https://github.com/truemeat001/AnimationResearch/tree/8f98dc06afa7844850ead721388188a828900b48) | 比较文件树并抽查实验 | 984 个文件，比恢复分支多 552 个。以下实验主要来自该分支 |

复算时，先核对直接对象的原始字节，再按 [增量表](https://github.com/truemeat001/AnimationResearch/blob/e1b971363ad04b84a2b352607fda3f7e9efaa432/history-deltas-v1.json) 从同路径的基准文件取指定长度的前缀，按 Git blob 编码重新计算摘要。沿提交索引顺序更新路径，得到的 [末态清单](https://github.com/truemeat001/AnimationResearch/blob/e1b971363ad04b84a2b352607fda3f7e9efaa432/source-inventory-127.json) 共 127 个文件、9,813,476 字节，均与恢复、研发两分支同路径内容一致。

这说明归档内部自洽，所列内容能够恢复。未在原上游仓库逐提交验证完整树、提交身份或所有历史文件模式。完整性也不代表每个实验结论正确。

### 先核对样本口径

[研究范围](https://github.com/truemeat001/AnimationResearch/blob/8f98dc06afa7844850ead721388188a828900b48/docs/animation-research/CURRENT-SCOPE.md)在 2026 年 12 月 11 日调整过。早期记录包含转身，后续主要看固定正面 13 项与固定侧面 11 项。正面包含中性姿势和额外压力测试。侧面的 165 个原姿势按持续时间展开为 1,128 个时刻。姿势数、时刻数、左右手事件数、像素累计量各自回答不同问题。

同一动作可以共享节拍和目标。按[分视角绑定规范](https://github.com/truemeat001/AnimationResearch/blob/8f98dc06afa7844850ead721388188a828900b48/docs/animation-research/VIEW-SPECIFIC-RIG-POLICY.zh-CN.md)，不同朝向、不同侧的具体素材仍需各自校准挂点、网格、变形和前后关系。固定正面或侧面的结果不能直接证明 3/4 到侧身的过渡可用。

## 二、从旧数据复算三组与手臂直接相关的实验

### 1. H34 远手出现时，谁负责连接袖口

读取 [H34 逐动作结果](https://github.com/truemeat001/AnimationResearch/blob/8f98dc06afa7844850ead721388188a828900b48/docs/animation-research/evidence/research-20261211-1921/front-H34/front-fixed-view-forearm-split-depth-H34-actual-13-action-result.json) 中的 `possible_unjoined_tick_ids`。按「动作名、物理左手或右手、动作内时刻」组成唯一键，分别对每个候选去重。13 项共 1,250 个时刻，同一时刻两只手都可能记一次。复算结果如下。

| 候选 | 改动 | 掌部完全不可见的手次 | 疑似脱接手次 | 相对 C0 新增的疑似事件 |
| --- | --- | --- | --- | --- |
| C0 | 原始固定层序 | 227 | 515 | 0 |
| H1 | 只提前掌和腕部 | 33 | 549 | 41 |
| S0 | 拆分前臂，保留旧层序 | 227 | 515 | 0 |
| H3 | 腕部带动前臂末段，靠肘段另判，保护上臂 | 33 | 339 | 0 |
| H4 | 两段前臂各自按深度独立判定 | 33 | 402 | 5 |

H1 解决了 C0 的 7 个旧事件，同时引入 41 个新事件。只看总数增加 34 会漏掉这两类变化。H3 相比 H1 减少 210 个事件，相对 C0 和 H1 均无新增。S0 与 C0 的事件集合相同，说明单靠切开贴图不会带来这项改进。

**仍需看原速和原色。** [旧独立评审](https://github.com/truemeat001/AnimationResearch/blob/8f98dc06afa7844850ead721388188a828900b48/docs/animation-research/evidence/research-20261211-1921/front-H34/complete-H34-issue-review.md#L3-L23)使用可见手到同侧袖片或皮肤的距离筛查疑似脱接。跑步项 H1 的 31 个事件在 H3 中降到 0，行走项仍有 58 个，落地仍有 44 个。原报告还指出，H3 让更多先前推断的隐藏面进入画面。露出的材料是否正确，需要另看原画。这里复算的是事件表，未重新生成全部遮挡图。

### 2. 侧面上臂错色，有时起因在绑定

[旧侧面远臂对照](https://github.com/truemeat001/AnimationResearch/blob/c3f82570a2dff3752dad8c3540f8059128a5472a/docs/animation-research/evidence/recovery-20261211-1847/side-R-arm/whole12-source-review-scoped.md#L2-L18)覆盖含转身的 12 个动作、177 个原姿势、1,308 个时刻。复核了 [ABC 结果文件](https://github.com/truemeat001/AnimationResearch/blob/c3f82570a2dff3752dad8c3540f8059128a5472a/docs/animation-research/evidence/recovery-20261211-1847/side-R-arm/actual-side-R-skin-source-ABC-result.json) 的 SHA-256，并将各动作 1×、2× 统计重新汇总，与总表一致。

- A 把跨越肘部的整块皮肤都挂在肘上，前臂旋转时会把原属上臂的颜色带出去。
- B 将 330 个源像素按肘部分成 202 和 128，分别跟随肩和肘。1× 可见越界像素累计从 7,659 降到 0，袖子可见面积也从 6,268 降到 5,759。
- C 保持 B 的几何，把上臂皮肤放回同臂衣袖下面。可见越界仍为 0，袖子可见面积增至 7,302。跑步第 6 姿势三组远掌可见面积都为 0，不能据此说手掌已经修好。

1× 整人四邻域连通姿势从 143 降至 139，2× 三组均为 177。旧报告把新增的四个小岛追到围巾的对角采样。不能把这个整人指标直接译成四次断臂。另一个复核限制是，结果文件中控制范围外差异的独立字段只在跑步第 6 姿势出现，整套范围外零变化仍需完整图层证据。

### 3. 腕部方向修正的平均收益依赖取样

按 [四组合腕部结果](https://github.com/truemeat001/AnimationResearch/blob/c3f82570a2dff3752dad8c3540f8059128a5472a/docs/animation-research/evidence/research-20261211-1904/side-hand-factorial/actual-side-Cast-hand-coordinate-sign-ABCD-result.json#L12-L54)逐姿势数据复算，1× 只改腕部方向的 B 相对 A，手套可见区交并比增加 **0.0210**，对应第 2、4、6、8 姿势等权。九姿势全部等权时增加 0.0138，按实际 40 个时刻加权则增加 0.0111。组合改动 D 在四姿势上平均增加 0.0168，最差姿势仍下降约 0.0057。

因此应同时报告固定留出姿势、完整动作的时间加权结果和最差姿势。旧角色的局部坐标约定和改善比例都不能直接用作新角色参数。

## 三、复用脚本前要修正两处风险

**V53 校验脚本可能放过最先两次比较中的失败。** [重建程序第 132–145 行](https://github.com/truemeat001/AnimationResearch/blob/8f98dc06afa7844850ead721388188a828900b48/docs/animation-research/evidence/2026-12-12-v53-recovered-cpu-collar-bridge/reconstruct_original_cpu.py#L132-L145)每个时刻先后检查 1× 和 2×。若最先两次比较失配，程序打印失败后继续。末尾仅打印匹配数，缺少总数不等时的失败退出。风险针对首个时刻的两个倍率，并非任意位置最先遇到的两个错误。建议任何失配都记录后返回失败，另核对期望样本总数，拒绝空区间。保留首个时刻两个倍率故意失配的测试。

[历史日志](https://github.com/truemeat001/AnimationResearch/blob/8f98dc06afa7844850ead721388188a828900b48/docs/animation-research/evidence/2026-12-12-v53-recovered-cpu-collar-bridge/full2055-original-cpu.log)实际记为 4,110 / 4,110，与 2,055 个时刻乘两个倍率吻合。代码风险不足以推翻这条日志，本次也未重建全部历史运行环境。

**两套像素归属编号需要转换。** [V53 的初始化及覆盖写入](https://github.com/truemeat001/AnimationResearch/blob/8f98dc06afa7844850ead721388188a828900b48/docs/animation-research/evidence/2026-12-12-v53-recovered-cpu-collar-bridge/reconstruct_original_cpu.py#L90-L127)用 `-1` 表示尚无图层覆盖的背景，随后写入图层编号。[可见部件比较工具](https://github.com/truemeat001/AnimationResearch/blob/8f98dc06afa7844850ead721388188a828900b48/tools/animation-research/diagnostics/visible-owner-events-quickstart.md#L20-L37)则约定 `-1` 是未知，`0` 是已知背景，正整数是同一物理部位。直接传数据会误删背景变化，还可能把编号为零的部位当背景。

转换时先用原始覆盖和已知性判断背景与未知，再依部位表把多个切片归到同一物理角色。若检查袖口内部顺序，额外保留切片编号。应同时报告未知量、有效覆盖和漏检事件。当前复跑了 [比较工具](https://github.com/truemeat001/AnimationResearch/blob/8f98dc06afa7844850ead721388188a828900b48/tools/animation-research/diagnostics/visible_owner_events.py) 的 9 项合成自测，均通过。自测不能替代真实数据的转码验证。

## 四、旧报告给出的适用边界

**V60 解决的是同臂局部材料次序。** [旧侧面评审](https://github.com/truemeat001/AnimationResearch/blob/8f98dc06afa7844850ead721388188a828900b48/tools/animation-research/reports/2026-12-12/SkyCourier-V60-independent-all11-far-wrist-QA.md#L3-L15)记录，按原时钟累计，疑似缺源区域的曝光量在 1× 从 4,878 降至 285，在 2× 从 19,299 降至 960，单位为像素乘时刻。跑步全部 20 个原姿势的画面没有变化。遇到膝盖挡住前臂时，还要检查跨部位的空间关系。

**局部顺序不一定能写成全局顺序。** [V62](https://github.com/truemeat001/AnimationResearch/blob/8f98dc06afa7844850ead721388188a828900b48/tools/animation-research/reports/2026-12-12/SkyCourier-side-V62-isolated-native-held-Z-CPU-equivalence.zh-CN.md)针对冻结的持帧姿势做了引擎属性读取和 CPU 合成。[V63 的合成反例](https://github.com/truemeat001/AnimationResearch/blob/8f98dc06afa7844850ead721388188a828900b48/tools/animation-research/reports/2026-12-12/SkyCourier-side-V63-synthetic-alpha-order-identifiability-controls.zh-CN.md)说明，多个位置的局部先后要求可以互相矛盾。因此应先检查完整重叠区域，再决定拆片、换姿势还是改层。连续插值、状态切换和目标设备的实际画面都需要另测。

**V64 的零条接缝样本不能算通过。** [四组合技术复核](https://github.com/truemeat001/AnimationResearch/blob/8f98dc06afa7844850ead721388188a828900b48/tools/animation-research/reports/2026-12-12/SkyCourier-V64-far-palm-source-factorial-independent-technical-QA.md#L3-L7)区分了只改顺序、只改 58 个掌片源像素和两者一起改。44 个同手掌接缝统计单元都没有可测邻边。[视觉报告](https://github.com/truemeat001/AnimationResearch/blob/8f98dc06afa7844850ead721388188a828900b48/tools/animation-research/reports/2026-12-12/SkyCourier-side-V64-far-palm-order-factorial-all11-actual.zh-CN.md#L3-L16)记录局部细节增加，同时行走腕缘变突兀，因此保留只改层序的对照。不能把未观察到的隐藏面补色称作原画还原。

## 五、新角色怎么用

1. 固定同一时刻、画面比例、素材和底色，先做完全不改动作的重绘对照。保留原帧号和动作内时刻。
2. 分别看裸分件、绑定后未遮挡的整臂、最终合成的可见部位。第一层看有没有足够的肩根和袖口，第二层看挂点是否一起走，第三层看手套到底被谁隔断。
3. 每轮只改变一件事。先改肩点或摆臂，再独立试腕部层序，最后调色。把一只手整个藏掉也可能降低疑似事件，因此同时查整手消失时长。
4. 对同一材质比较关灯、原色、开灯三个状态。再看远袖与近袖的亮面及暗部是否保持同一色系，检查换图时有无突然变色。
5. 用实际尺寸和放大图复核最差帧、前后帧、循环接缝与状态交界。将旧角色的距离阈值、颜色和图层顺序留在原试验里，为新角色重新定义和验证。

原始材料的可恢复性、程序校验、局部画面改善、最终角色表演和游戏运行效果是五项独立结论。以上复核不构成对整个历史工程的重新渲染或成品认证。制作步骤见 [骨骼动画方法手册](spine-methods.md)。
