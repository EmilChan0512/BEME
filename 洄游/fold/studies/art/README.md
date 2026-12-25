# 折阵 · 断桥　群青星仪

[打开独立试玩版](../../../折阵·断桥-美术试作.html)　·　[布防](shots/watch.png)　·　[天穹星落](shots/nova.png)　·　[密集波](shots/swarm.png)　·　[竖屏白夜](shots/winter.png)

直接用浏览器打开单文件，默认进入第 31 场「英雄演武」，选择大法师星纱。点「试打」从头开始，拖动英雄或点「移动」再选驻点。英雄自己决定何时出手。点「跳至天穹星落」会运行到技能释放并暂停，右上角可以继续、逐帧或收起调参面板。要复现密集波截图，先将敌群改为「密集」，跳至出手后收起面板。

## 受击反馈

[同一波战斗的逐帧对照](shots/impact.webp) 左侧为上一版，右侧为本版。两边均取自默认星纱演武的第 100 到 318 帧，每隔两个模拟帧抓取一次，按 1 倍速回放。动图单独存放，试玩版不加载它。

- `impacts.js` 根据实际扣血、来袭方向和怪物质量驱动受压、后仰、弹起、回落与击碎。当前血量和损失量短暂显示在怪物头顶。持续灼烧、流血以及轻微挤撞不会反复打断动作。
- 视觉位移作用于模型、阴影、光束端点和点选坐标。寻路、碰撞、击退、伤害和技能时序仍由原模拟决定。星落的冲击波绘在桥面，天裁的下劈在吟唱末段开始。
- 点「试打」可观察整套动作。想检查某一次命中，先选「起手」再点「跳至天穹星落」，用右上角的四分之一倍速继续，或用单帧键播放。

## 视觉设计

天使传授星仪的刻度和翼形，人类把这套图案铸进桥墩、钟梁、弩机和法杖。桥面用偏冷的灰石托住人物，黄铜与青瓷标出工事，敌群以朱红和炭黑区分。星纱举杖时，空中的翼盘和地上的法阵分开转动。金圈标出下一颗星的实际落点和爆炸半径，紫圈表示整片星雨的范围。超大半径下只限制空中装饰的尺寸。

- `orrery.js` 和 `orrery.css` 负责悬桥、远景、灯光、投影与界面。静态桥体按镜头和塔位缓存，点选与模型共用投影。
- `order.js`、`foundry.js`、`enemies.js` 分别绘制七位英雄、含折墙在内的七类工事和七种主演武敌人。模型由游戏几何系统实时绘制。英雄的施法、工事的瞄准和敌人的受力动作读取原战斗状态。
- `sky.js`、`invocations.js` 和 `sigils.js` 负责法术、攻击反馈与 21 个自动技能图标。没有新增英雄施法按钮。
- [画稿与生成提示词](画稿.md) 记录内置 imagegen 生成的[远景](vespers.webp)和[七人肖像原稿](order.webp)。游戏内嵌远景和[头像缩略图](medallions.webp)，可离线使用。

本次范围为物理实验室的 31 个场景，重点是英雄演武。普通靶场、守桥本篇、远征仍沿用原版美术。部分基础靶、飞行锯片和花舱小花、非英雄法阵与分支特效保留原绘制逻辑。没有增加音频。手机验收使用 Chrome 触控、视口和像素比模拟，未覆盖真实手机硬件与 Safari。

## 重建

在本目录使用 Node.js 运行。构建只依赖项目文件和 Node.js 内置模块。

```powershell
node build.cjs
node build.cjs --check
```

构建器只读取 `../../bridge.cjs` 的脚本顺序和上游源码。它在内存中接入美术，检查替换位置和脚本语法，只写入 `../../../折阵·断桥-美术试作.html`。重新生成时需保留对应版本的 `fold/src` 和本目录。试作版使用 `fold.art.orrery.v1.` 开头的存档键，与原版独立。显式的 `#heroes/frost`、`#physics/relay` 等原有链接仍可用。

## 离线验收

使用项目的 `../../test/browser.cjs`、Playwright 和本机 Chrome，在临时浏览器环境中运行。若项目环境已能加载 Playwright，可以省去设置 NODE_PATH 的一行。

```powershell
$env:NODE_PATH = Join-Path $HOME '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'
node audit.cjs
# 受击检查另需 sharp，使用它对比暂停前后的实机像素
node impact-play.cjs
foreach ($test in 'heroes-play','hero-cues','physics-play','lab-pause-play','lab-control-play','inspect-play','branches-play') {
  node suite.cjs $test
  if ($LASTEXITCODE -ne 0) { throw $test }
}
node suite.cjs hero-cues 390 844
```

本轮通过七组交互测试，含 31 个场景、14 个分支和桌面、竖屏各 42 个技能时刻。`suite.cjs` 在内存中指向试作版及其存档键，保留原测试断言。`audit.cjs` 在两个独立浏览器环境中比较原版与试作版。七位英雄各五种敌群加其余 30 个场景，共 65 组逐秒采样与完整结算一致。另检查 11 种尺寸、120 只压力波、暂停帧、单步、移动、场景切换、存档键和禁用 WebGL 后的二维绘制。

重新截图默认写入临时目录。可用 `ART_SHOTS` 指定其他输出位置。以下命令使用真实的选人、敌群切换与事件定位控件。

```powershell
node look.cjs 1440 900 watch cue:nova nova
node look.cjs 1550 990 wave:swarm cue:nova tap:labToggle swarm
$env:ART_DPR = '2'
node look.cjs 390 844 hero:frost cue:winter winter
```
