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
- `src/campaign.js` 管理布防、跨波和存档。战斗使用开战前的快照。调整持久字段时同时检查 `storage.js` 的备份读取。
- `src/combat.js` 用 60 Hz 固定步长推进。录像保存初态和操作指令，试守在独立的模拟状态上执行。
- `geometry.js` 提供 WebGL 和 Canvas 光栅化，`models.js` 与 `pilot.js` 生成网格，图鉴与战场共享模型。音效和音乐由 Web Audio 实时合成。
- `test/run.cjs` 默认只跑规则，`--ui` 只跑浏览器，`--all` 两者都跑。可追加待验收的解压版 HTML 路径。主要浏览器用例支持设置 `FOLD_BROWSER=msedge`，固定姿势截图单独使用 Chrome。
- `test/sweep.cjs` 使用固定布防策略检查整局收支、持续时间与存档往返。通过率受策略偏好影响，不能当作真人胜率。
- `test/endurance.cjs` 通过真实输入驱动游戏。用 `FOLD_MODE=journey`、`FOLD_RATE=1`、`FOLD_ORIGIN=arc`、`FOLD_SEED=8` 可重跑长局。设置 `FOLD_PHONE=1` 可模拟竖屏触控。
- `test/preview.cjs` 录制横屏实机剪辑，设置 `FOLD_PHONE=1` 录制竖屏残局。用 `FFMPEG` 指定编码器路径，`QA_OUTPUT` 指定已存在的输出目录，默认使用系统临时目录。

本轮在 Windows 上完成两场 1× 长局。岑的种子 2 用时 32 分 36 秒，弥的种子 8 用时 32 分 48 秒。解压版在 390 × 844 模拟触控下以弥的种子 4 完成速战，战斗用时 4 分 24 秒。时长均为战斗计时，未计入选卡和布防。
