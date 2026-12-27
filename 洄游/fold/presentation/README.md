# 《折阵》表现层

玩家版和实验室各有一个宿主。宿主负责地图、数值、命中、输入、出牌、音效、存档和帧时钟。主题负责样式、图像、模型、光影和动作。每个入口在构建时选定一套主题，生成一个不依赖网络的 HTML。

## DEMO K-27 / N-08

[主画面对照](preview/DEMO-AB-HOME.jpg) · [战斗同帧对照](preview/DEMO-AB-BATTLE.jpg) · [两版离线试玩包](../../DEMO-AB-offline.zip)

| 版本 | 试玩 | 实验室 | 从 `洄游/fold` 构建 |
| --- | --- | --- | --- |
| K-27 | [拖动或拆开卫星，战斗中按 V 查看雷达](../../DEMO-K27.html) | [K-27 LAB](../../DEMO-K27-LAB.html) | `node studies/k27/build.cjs` |
| N-08 | [按住人物手中的星仪，向外拖出星光](../../DEMO-N08.html) | [N-08 LAB](../../DEMO-N08-LAB.html) | `node studies/n08/build.cjs` |

四个 HTML 可以独立离线打开。两版各自保存进度。首次进入时可跳过战斗演示，直接查看主画面。K-27 的三维效果需要 WebGL 2，设备不支持时自动使用二维示意图。

把 [DEMO-AB.html](../../DEMO-AB.html) 和 [DEMO-AB.mp4](../../DEMO-AB.mp4) 放在同一目录即可回看同步实机录像。左右拖动比较同一帧，按 1 到 4 切换视图。暂停后点片段名可定位到施法、选牌和结算等关键帧。录像采用相同的塔位、技能时机和抽牌种子，剪去了部分等待时间。播放器不读写游戏存档。

## 只换面板

在 `fold/studies/mint/` 放两个文件。下面的例子保留宿主模型、插图和操作，给两个入口换按钮样式。

**build.cjs**

```js
const {build}=require('../../presentation/build.cjs')
build({
 id:'mint',dir:__dirname,tag:'薄荷',
 css:{common:['buttons.css']}
})
```

**buttons.css**

```css
#battle button:enabled, #lab button:enabled {
  border-radius: 18px;
  box-shadow: 0 3px 0 #0f5c4d55;
}
```

在 `洄游/fold` 下运行 `node studies/mint/build.cjs`。默认生成 `../折阵·星环渡-薄荷.html` 和 `../折阵·断桥-薄荷.html`。运行时不加载其他主题。换装限于当前输出文件，不在局内切换。

## 主题清单

入口参考 [theme.cjs](../studies/jelly/theme.cjs)。除了 id、dir 与 tag，其余资源按需添加。

| 字段 | 用途 |
| --- | --- |
| `id` | 稳定的英文标识，用于 `fold.<id>.crossing.v1.*` 和 `fold.<id>.bridge.v1.*`。同一个主题后续换模型时保持此值 |
| `tag` / `name` / `color` | 唯一文件名后缀、窗口标题后缀和浏览器主题色 |
| `files` / `titles` | 按 `crossing` 与 `bridge` 指定完整 HTML 文件名和标题。暂停页、选关和远征面板沿用对应标题。实验室导出的参数使用文件名加场景 ID。省略时保持旧版命名 |
| `baseCSS` | 默认加载宿主布局。自带全套样式时可设为 false |
| `css` | `common`、`crossing`、`bridge` 三组文件路径，按顺序叠加在宿主样式之后 |
| `styles` / `assets` | 同三组的内联图集样式，以及传给视图的可序列化数据 |
| `illustrations` | 设为 false 时略过原插图，适合已自带全部图像的主题 |
| `scripts` | UI 模块列表。定义 `createUI()`，返回任意组合的 `mount`、`face`、`reward`、`figure`、`palette` 和 `realms` |
| `scene` | 场景模块列表。在独立作用域定义 `openScene(canvas)`，返回场景对象或在不支持时返回 null |
| `vendor` / `license` | 本地依赖与许可文本，仅对应主题打包 |

`createUI()` 可读 `entry`、`links`、`assets`。头像和奖励函数只接收内容 ID，返回 HTML 或 null 交给宿主。图鉴函数接收目标 canvas 和 ID，返回布尔值表示是否已接管。DOM 中的点击、拖动、触摸、键盘及无障碍标签仍由宿主管理。

## 3D 场景边界

[宿主适配器](runtime.js) 保留命中投影和 2D 标记。场景返回 `context` 与 `frame(snapshot)`。可选项包括 `home`、`scale`、`pad`、`hand`、`camera`、`effects`、`floorAlpha`、`nova` 和 `idleMs`。先检测图形能力，再创建独占上下文。未启用场景时走宿主原绘制流程。

- [frame.js](frame.js) 构造只读快照。地形随关卡缓存，动态字段按帧复制。模型只拿到位置、朝向、技能进度、受击位移、射弹位置等绘制数据。目标、塔主、冷却表和存档引用留在宿主。
- 地图以 x、y 为平面，z 为高度。快照的 `view` 提供中心、比例、偏转角、俯视斜率和屏幕尺寸。果冻版映射到 Three.js 的 `(x,z,-y)`。法杖用 `hand()` 返回世界坐标，宿主投影光束起点。
- 新增渲染所需数据时只在适配器投影必要字段。主题不调用战斗、调参、输入和存档 API。只读快照用于防止误改，主题与宿主运行在同一页面，加载的是可信本地脚本。
- 旧版美术试作和首关仍共用原来的装配流程。新主题从各自的 `page()` 获取宿主脚本，构建器只填 HTML 模板槽。添加主题不需要给战斗源码打补丁。

## 验证

在 `洄游/fold` 下运行下列测试。将文件名换成 `../DEMO-K27-LAB.html` 即可对另一版执行相同的建造、触控与远征操作。

```sh
node test/bridge-play.cjs ../DEMO-N08-LAB.html
node test/voyage-play.cjs ../DEMO-N08-LAB.html
```

`node presentation/test.cjs` 在临时目录生成 CSS 主题和测试渲染器，验证宿主脚本一致、无 Three.js 依赖、深层写入被阻止、游戏对象保持可写、两入口能推进战斗、存档互不覆盖。需要可供 Node 加载的 Playwright 和本地 Chrome。
