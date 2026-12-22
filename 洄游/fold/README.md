# 折阵 · 第七日

[本地游戏](../折阵·第七日.html)　[玩家说明](../折阵·第七日-说明.md)

玩家只需 HTML。开发时在本目录用 Node.js 22 执行以下命令。浏览器测试另需 Playwright 和本机 Chrome，录制另需 FFmpeg。

```powershell
node build.cjs
node build.cjs --check
node test/run.cjs
node test/run.cjs --all
node test/sweep.cjs 20
```

- `src/content.js` 定义阵容、建筑、敌群和改装。修改后运行构建，避免直接编辑发布文件。
- `src/monsters.js` 生成异种和领头变异，`monsterStats` 同时用于出生、图鉴与敌情。等级沿用原有生命和速度曲线，长局日内波次、险境和引敌倍率各结算一次。
- `src/campaign.js` 管理布防、跨波和存档。新局的 `arena` 为 `true`，没有该字段的旧存档使用原单面地图。`deployFronts` 为每组来敌确定入口，预警、侦察与回放共用同一批队伍。战斗使用开战前的快照。调整持久字段时同时检查 `storage.js` 的备份读取。
- `src/combat.js` 用 60 Hz 固定步长推进。录像保存初态和操作指令，试守在独立的模拟状态上执行。
- `geometry.js` 提供 WebGL 和 Canvas 光栅化，`models.js` 与 `pilot.js` 生成网格，图鉴与战场共享模型。音效和音乐由 Web Audio 实时合成。
- `test/run.cjs` 默认只跑规则，`--ui` 只跑浏览器，`--all` 两者都跑。可追加待验收的解压版 HTML 路径。主要浏览器用例支持设置 `FOLD_BROWSER=msedge`，固定姿势截图单独使用 Chrome。
- `test/sweep.cjs` 使用固定布防策略检查整局收支、持续时间与存档往返。通过率受策略偏好影响，不能当作真人胜率。
- `test/endurance.cjs` 通过真实输入驱动游戏。用 `FOLD_MODE=journey`、`FOLD_RATE=1`、`FOLD_ORIGIN=arc`、`FOLD_SEED=8` 可重跑长局。设置 `FOLD_PHONE=1` 可模拟竖屏触控。
- `test/preview.cjs` 录制横屏实机剪辑，设置 `FOLD_PHONE=1` 录制竖屏残局。用 `FFMPEG` 指定编码器路径，`QA_OUTPUT` 指定已存在的输出目录，默认使用系统临时目录。

## 皮肤与演示

`src/skins.js` 注册皮肤，`geometry.js` 解析模型材质，`world.js` 读取标记颜色。新皮肤在注册表中定义名称、五阶色板、战场标记色和可选的绘制函数，在独立 CSS 中以 `data-skin` 限定样式并加入 `build.cjs`。标题快捷切换与设置列表从注册表生成。皮肤随用户偏好保存，切换后清空模型缩略图缓存。战局和回放不包含皮肤数据。

紫夜使用 `src/violet.css` 和 `src/splats.js`。背景缓存星云和光环，动态画布沿投影坐标叠加旋转、拉伸的二维高斯核。模型和光效分辨率独立于输入和文字，绘制使用独立随机序列。所有资源随 HTML 离线加载，无需训练数据。

- `test/monsters.cjs` 验证等级、变异、破盾、修复、闪跃与回放。
- `test/skins.cjs` 和 `test/ecology.cjs` 覆盖切换、备份兼容、模型等级预览、暂停点选和「异种试守」。`test/gallery.cjs` 和 `test/depth.cjs` 明确使用原极简配色对比像素。
- `FOLD_CLIP=violet` 时运行 `node test/preview.cjs` 录制双皮肤、异种试守和末战片段。

## 四面布防验证

- `test/fronts.cjs` 覆盖四向出生、行军、折墙、击退、扩建、截击奖励与旧档。`test/siege.cjs` 和 `test/mortar.cjs` 检查远程攻防。
- `test/arsenal.cjs` 对比 7 种建筑各 4 种形态的实绘像素，并核对折墙移动预览与真实可建位置。
- `test/lineup.cjs` 从种子 2 用每波所得布置外墙，验证末战存档、录像与离线页面的战报一致。可设置 `BUILD_LIST=rings` 运行 `node test/strategy.cjs rush 12 arc` 复测其他种子。
- `test/lessons.cjs` 检查「四面合围」的专精、撤销和重置，并核对退出后原战局及备份。

纵深防御版长局以弥、种子 2 在 Chrome 中跑完 28 波，战斗计时 34 分 51 秒。解压版在 390 × 844 模拟触控下以弥、种子 4 跑完速战，战斗计时 4 分 57 秒。两次都采用 8× 和自动化点击，未计入选卡和布防时间。
