# 折阵 · 第七日

## 断桥试守

[直接玩《折阵 · 断桥》](../折阵·断桥.html)　[十种美术方案归档](../十种战场/索引.md)

六张独立试守地图，共 29 波，沿用极简模型、接锯手和原版音效。点加号建塔，点横栏筑墙，拖动弥可到上下层驻守。布防时右下角可以设置收桥条件。战中按 B 手动收桥，空格暂停，X 倍速。

- [高架矿场](../折阵·断桥.html#mine) 有 3 波。上层重甲撞矿后离场，守住矿站能多拿 3 个零件。
- [回收谷](../折阵·断桥.html#valley) 有 3 波。来敌绕坡折返，井边击杀可以换零件。
- [悬仓](../折阵·断桥.html#cargo) 有 5 波。守住货箱，下波多 1 个零件。战中点箱子或按 C，货箱会沿索落下，震退并拦住地面来敌。收桥也会放货。第一只抵达悬仓的敌人会抢走尚未放下的箱子，空仓后敌人沿索滑向浮核。布防时可拆仓换 3 个零件，余下各波永久断桥，不再补货，浮翼也会从缺口俯冲。

### 大地图

| 关卡 | 波次 | 空塔位 / 墙位 | 地形与收入 | 实机 |
| --- | --- | --- | --- | --- |
| [双闸峡](../折阵·断桥.html#delta) | 5 | 19 / 8 | 两路高架分守两矿，每波只能收一座桥。每座矿站多给 2 个零件，失守后会开放一条通往浮核的近路。 | [两翼分守](../折阵·断桥-双闸峡.png) |
| [回环堰](../折阵·断桥.html#coil) | 6 | 21 / 9 | 一条长桥有两个落点。保留长路换输出时间，或选 ② 把重甲引到回收井旁。 | [铁冕绕城](../折阵·断桥-回环堰.png) |
| [天梯井](../折阵·断桥.html#spire) | 7 | 23 / 10 | 四路三层。每波能收两座桥，预约 ① 和 ② 使重甲连续坠落，选 ③ 可直落地面。每两次坠落、每四次砸杀各换 1 个零件，合计每波最多 4 个。 | [连坠砸杀](../折阵·断桥-天梯井.png) |

三张大图每波基础收入 6 个零件。布防时点桥面编号或按数字键预约，蓝线显示落地后的去向，首只重甲抵达时自动触发。再点取消，预约跨波保留。战中可以手动点编号或按数字键立即收桥，B 收起推荐的桥。放大后点小地图切换视野，F 恢复全景。

[第五波放货](../折阵·断桥-悬仓.png)　[收桥后重甲砸落](../折阵·断桥-重坠.png)

左上角换图或重开当前地图。每波可重试，刷新或切换地图后回到该图最近一次布防。各图使用独立的本地存档 `fold.bridge.checkpoint.v1.<地图名>`，兼容原单槽存档，与七日战役分开。

大地图的路线、塔位、落点与波次在 `src/bridge/terrain.js`，战斗模拟在 `rules.js`，战场绘制在 `draw.js` 与 `field-draw.js`，输入和存档在 `play.js`。从本目录运行以下命令。

```powershell
node bridge.cjs
node bridge.cjs --check
node test/bridge.cjs
node test/cargo.cjs
node test/fields.cjs
node test/bridge-play.cjs
node test/cargo-play.cjs
node test/fields-play.cjs
```

## 七日战役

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
- `models.js` 与 `pilot.js` 定义共用的模型部件与关节。极简走 `geometry.js` 的网格渲染，紫夜走 `cloud.js` 的高斯点云渲染。图鉴与战场共享模型。音效和音乐由 Web Audio 实时合成。
- `input.js` 区分角色拖动、折墙瞄准与地图平移。布防拖动只改变预览，合法松手后写入一次驻守及撤销记录。战斗拖动连续更新移动目标，回放沿用已有的指令记录。
- `test/run.cjs` 默认只跑规则，`--ui` 只跑浏览器，`--all` 两者都跑。可追加待验收的解压版 HTML 路径。主要浏览器用例支持设置 `FOLD_BROWSER=msedge`，固定姿势截图单独使用 Chrome。
- `test/sweep.cjs` 使用固定布防策略检查整局收支、持续时间与存档往返。通过率受策略偏好影响，不能当作真人胜率。
- `test/endurance.cjs` 通过真实输入驱动游戏。用 `FOLD_MODE=journey`、`FOLD_RATE=1`、`FOLD_ORIGIN=arc`、`FOLD_SEED=8` 可重跑长局。设置 `FOLD_PHONE=1` 可模拟竖屏触控。
- `test/preview.cjs` 录制横屏实机剪辑，设置 `FOLD_PHONE=1` 录制竖屏残局。用 `FFMPEG` 指定编码器路径，`QA_OUTPUT` 指定已存在的输出目录，默认使用系统临时目录。

## 皮肤与演示

`src/skins.js` 注册皮肤，`geometry.js` 解析模型材质，`world.js` 读取标记颜色。新皮肤在注册表中定义名称、五阶色板、战场标记色和可选的绘制函数，在独立 CSS 中以 `data-skin` 限定样式并加入 `build.cjs`。标题快捷切换与设置列表从注册表生成。皮肤随用户偏好保存，切换后清空模型缩略图缓存。战局和回放不包含皮肤数据。

紫夜通过 `cloud: true` 启用 `src/cloud.js`。在部件局部坐标中沿圆滑轮廓采样，随关节变换投影各向异性高斯核，按深度从远到近合成。优先使用 WebGL 实例化，无实例化扩展时展开顶点。图鉴与无 WebGL 设备用 CPU 合成。点云由程序生成，无需照片、训练数据或联网加载。

`src/violet.css` 负责界面，`src/splats.js` 单独绘制背景星云、光环和战场光效。输入和文字使用独立分辨率，绘制不消耗战斗随机序列。切换皮肤时清空图鉴缓存和绘图缓冲区。

- `test/monsters.cjs` 验证等级、变异、破盾、修复、闪跃与回放。
- `test/skins.cjs` 和 `test/ecology.cjs` 覆盖切换、备份兼容、模型等级预览、暂停点选和「异种试守」。`test/gallery.cjs` 和 `test/depth.cjs` 明确使用原极简配色对比像素。
- `test/volume.cjs` 分别检查 WebGL 实例化、普通 WebGL 和 Canvas 下角色、建筑、敌人与浮核的实体及边缘像素。`test/pilotdrag.cjs` 验证鼠标和触屏换位、撤销、取消、暂停与回放。
- `FOLD_CLIP=cloud` 时运行 `node test/preview.cjs` 录制换肤、连续拖动、战斗跟随与末战近景。用 `CLIP_DRAFT=1` 仅生成关键帧。

## 四面布防验证

- `test/fronts.cjs` 覆盖四向出生、行军、折墙、击退、扩建、截击奖励与旧档。`test/siege.cjs` 和 `test/mortar.cjs` 检查远程攻防。
- `test/arsenal.cjs` 对比 7 种建筑各 4 种形态的实绘像素，并核对折墙移动预览与真实可建位置。
- `test/lineup.cjs` 从种子 2 用每波所得布置外墙，验证末战存档、录像与离线页面的战报一致。可设置 `BUILD_LIST=rings` 运行 `node test/strategy.cjs rush 12 arc` 复测其他种子。
- `test/lessons.cjs` 检查「四面合围」的专精、撤销和重置，并核对退出后原战局及备份。

纵深防御版长局以弥、种子 2 在 Chrome 中跑完 28 波，战斗计时 34 分 51 秒。解压版在 390 × 844 模拟触控下以弥、种子 4 跑完速战，战斗计时 4 分 57 秒。两次都采用 8× 和自动化点击，未计入选卡和布防时间。
