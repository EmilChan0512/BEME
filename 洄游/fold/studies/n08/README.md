# DEMO N-08

[DEMO N-08](../../../DEMO-N08.html) 与 [DEMO N-08 LAB](../../../DEMO-N08-LAB.html) 都是单文件离线入口。用 Chrome 或 Edge 直接打开即可。两份文件可以各自单独复制。进度存在当前浏览器的本地存储，移动文件或更换浏览器后可能需要重新开始。

## 操作

- 初次进入会自动播放战斗演示。点右下角跳过，或按 Esc 回到标题。在标题画中按住女祭司掌心的太阳拖动，金色轨迹会跟随指针。
- 进入第一关，点击桥面移动法师。点选双弩或抛石台后点击空位换防，也可以直接拖动。点迎战开波。星落就绪后点按自动瞄准，或按住拖向桥面指定目标。
- 数字键 1 至 3 选择单位或强化牌。空格迎战或施法，X 切换速度，F 复位镜头，Esc 取消或暂停。鼠标滚轮可以缩放战场。
- 奖励演武可以单独试牌。LAB 默认打开英雄演武，可调参数、换英雄、试打、暂停和单帧播放。选「身姿」看人物特写。退出实验室可进入试炼地图、远征或图鉴。

## 制作与验证

主题以 n08 注册。存档前缀分别为 `fold.n08.crossing.v1.` 与 `fold.n08.bridge.v1.`。宿主仍控制关卡、数值、技能、音效、存档、命中判定和操作。表现层用 Canvas 2D 投影绘制石桥、塔位、世界光效和分层油画角色。美术采用内置 ImageGen 创作，[原画提示词](art/prompts.md)与九张 WebP 图版放在 art 目录。[实际截图](preview/)来自本地 HTML 运行画面。

在本目录执行 `node build.cjs` 重新打包，执行 `node build.cjs --check` 比对离线文件。打包只需要 Node.js 和仓库公共宿主。可选的 `art/pack.cjs` 用于从同名原始 PNG 重新打包图版，依赖 sharp。

QA 在独立无头 Chrome 中使用 Playwright，测试截图临时写到 qa 目录。若当前 Node 环境没有 Playwright，可用下列 PowerShell 设置运行时路径。

```powershell
$env:NODE_PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules"
node build.cjs --check
node qa/play.cjs
node qa/input.cjs
node qa/campaign.cjs
node qa/scenes.cjs
node qa/perf.cjs
```

- play.cjs 比对宿主脚本、离线资源与存档隔离，检查实际界面操作并更新 preview 中的主截图。
- input.cjs 覆盖触摸模拟、键盘、拖动施法与减少动态效果。
- campaign.cjs 通过界面完成三波战斗。抽牌使用宿主随机数，每次结果会有差异。
- scenes.cjs 进入远征和图鉴，检查隐藏关卡的布防画面，并用宿主时钟抽样运行 31 个实验场景及 7 个英雄。
- perf.cjs 统计开场运镜期间的浏览器帧回调数量。
