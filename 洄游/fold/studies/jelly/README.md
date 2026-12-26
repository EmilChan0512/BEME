# 折阵 · 果冻 3D

[星环渡](../../../折阵·星环渡-果冻3D.html) · [英雄实验室](../../../折阵·断桥-果冻3D.html#heroes/mage) · [远征](../../../折阵·断桥-果冻3D.html#run) · [37.9 秒实机预览](../../../折阵·星环渡-果冻3D-实机预览.mp4)

保留原来的关卡、法师、工事和敌人。草甸石路按原有路线铺设。正交俯视相机、圆润网格、高光、柔影、景深和草叶微风共同构成这套画风。角色会呼吸、眨眼和摆动衣带，施法时朝向当前目标。七套草地配色在实验室的「地图」中切换。

- 首次打开玩家版会进入可跳过的实机演示。可直接打开 [第一关](../../../折阵·星环渡-果冻3D.html#first) 或 [奖励演武](../../../折阵·星环渡-果冻3D.html#rewards)。
- 完整场景需要 WebGL 2。无 WebGL 2 时保留新面板和图像，模型回落到宿主的 WebGL 1 或 Canvas 2D 绘制。游戏读取系统的减少动画偏好。
- 两个文件均可单独复制和离线运行。存档使用浏览器本机存储，分别以 `fold.jelly.crossing.v1.` 和 `fold.jelly.bridge.v1.` 开头。Git 同步代码和资源，浏览器存档不会自动跨设备同步。

![草甸与星环石路](shots/first.png)

[标题](shots/home.png) · [实验室](shots/lab.png) · [竖屏](shots/mobile.png) · [奖励](shots/rewards.png)

## 修改画风

从 [主题清单](theme.cjs) 和 [表现层接口](../../presentation/README.md) 开始。目录内没有游戏规则副本。

| 修改目标 | 对应文件 |
| --- | --- |
| 英雄、武器、敌人与工事 | heroes.js、enemies.js、fort.js |
| 网格、实例批次和材质 | clay.js、kit.js |
| 关卡、花草、树林、配色 | paths.js、meadow.js、gardens.js |
| 镜头、灯光、阴影与后期 | lighting.js、finish.js |
| 角色调度、投射物和技能 | scene.js |
| 标题、头像、图鉴与卡牌 | figures.js、mark.svg、atlas.cjs、models.webp |
| 通用交互、玩家 HUD、面板、实验室 | ui.css、play.css、panels.css、desk.css |

## 构建与测试

在 `洄游/fold` 工作。已有图集和 Three.js 一起入库，重建离线文件仅需要 Node.js。浏览器测试和图集烘焙还需要 Playwright 和本机 Chrome，沿用项目 `test/browser.cjs` 环境。

```sh
node studies/jelly/build.cjs
node studies/jelly/build.cjs --check
node presentation/test.cjs
node studies/jelly/test/facing.cjs
node studies/jelly/test/gallery.cjs
node studies/jelly/test/regression.cjs --full
```

`gallery.cjs` 遍历英雄、地图和配色。`facing.cjs` 读取实际提交的身体、眼睛和法杖矩阵。`regression.cjs` 把既有浏览器测试指向本版文件和存档空间，默认检查首关和 65 场演武对照，`--full` 同时检查多图、实验室、远征和图鉴。

修改模型后运行 `node studies/jelly/test/bake.cjs`，再构建。奖励模型在 `test/relics.js`。旧远征两幅解锁画像在 `test/archive.js`，可单独传 `--archive` 重烘。这两幅画像只打包到实验室。

录制同一套实机操作时，把环境变量 `FOLD_CAPTURE` 设为玩家版 HTML 路径，运行 `node story/capture.cjs`。Windows 或 Linux 使用 PATH 中的 FFmpeg，也可用 `FOLD_FFMPEG` 指定程序路径。预览的声音来自原游戏的音效总线。`QA_OUTPUT` 可指定现有的临时输出父目录。

Three.js r160 随附 [MIT 许可](vendor/LICENSE)，构建时内联到离线页面。
