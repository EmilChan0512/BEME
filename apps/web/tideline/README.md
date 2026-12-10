# 罗德岛通讯频道 · 本地 Web 模块

界面按提供的通讯频道截图校准。桌面显示两列卡片，窄屏按阅读顺序叠成一列。三条模拟帖子使用项目内的原创占位插画，频道图标、头像、浮标和测绘线框也是项目素材。

## 本地运行

在仓库根目录执行以下命令。安装方式与现有 GitHub Actions 前端构建一致，使用 npm 官方 registry。

```sh
npm install --package-lock=false --registry=https://registry.npmjs.org
npm run dev:web
```

打开 [http://localhost:5173/tideline/](http://localhost:5173/tideline/)，也可以从 BEME 首页点「潮汐站通讯」进入。桌面支持滚轮、拖动卡片的图像区，以及聚焦内容区后用方向键或翻页键滚动。手机使用原生触摸滚动。返回按钮指向 BEME 首页。

滚动时频道导航固定在左上角。背景的测绘图缓慢浮动，随指针和滚动产生视差。启用系统的「减少动态效果」后，背景保持静止。

左下角的筛选器可以切换「全部」和「我的赞」。点击卡片的「点赞」即可加入「我的赞」，再次点击可以取消。点赞记录保存在当前浏览器中。

```sh
npm run build -w @beme/web
npm run preview -w @beme/web
```

默认预览地址为 [http://localhost:4173/BEME/tideline/](http://localhost:4173/BEME/tideline/)。构建产物位于 `apps/web/dist/tideline/index.html`，资源路径使用现有的 `/BEME/` 站点前缀。

## 组件与数据

| 文件（相对于 `apps/web`） | 职责 |
| --- | --- |
| `tideline/index.html` 和 `src/tideline/main.tsx` | 独立 Vite 入口和 React 挂载 |
| `src/tideline/TidelineApp.tsx` | 全屏外壳、滚动区、通讯栏目和双列布局 |
| `src/tideline/ChannelHeader.tsx` | 频道名称、返回链接和声波标识 |
| `src/tideline/PostCard.tsx` | 图帖、文字通告、作者头像与卡片页脚 |
| `src/tideline/FeedFilter.tsx` 和 `src/tideline/usePostLikes.ts` | 通讯筛选与浏览器本地点赞 |
| `src/tideline/posts.ts` | 本地模拟数据和帖子类型 |
| `src/tideline/useDragScroll.ts` | 桌面鼠标拖动滚动 |
| `src/tideline/useStageMotion.ts` | 将指针和滚动位置传给背景图层 |
| `src/tideline/tokens.css` 与各组件的 `*.module.css` | 青绿强调色、灰底、圆角、间距、字体与响应式样式 |
| `src/tideline/assets/` | 本地 WebP 插画和静态 SVG 测绘背景 |

照片和通告插画由内置 ImageGen 生成，保存为项目内的 WebP。

<details>
<summary>查看三张插画的生成提示词</summary>

**workbench.webp**

> Create a single original portrait 4:5 editorial concept illustration for the main photo card of a fictional oceanographic field station's internal communication channel. Full-bleed artwork only, no UI. A beautifully organized analog tool kit on a compact teal-grey buoy workbench at golden morning light. Overhead oblique view. A small curious rust orange and cream coastal songbird stands on the top edge of an open sand-yellow metal toolkit in the upper right quadrant, near a black and ochre woven cable, sea-glass green reels, a brass compass and cuttings of salt-tolerant wildflowers. Along the bottom half include a folded marine chart with fine abstract contours, a cyan hand tool, deep teal ceramic insulators and a coiled golden cord. Strong large shapes and detailed small objects, illustrated gouache and matte ink with painterly subtle grain, sharp professional editorial art, sunlit warm ivory and mustard with dark teal, blue-grey and burnt orange accents. Top left should be a subdued dark olive tinted corner for a small software overlay. Subjects are original. No existing IP, no branding, no letters, no typography, no graphic frames or split panels.

**workshop.webp**

> Single wide 3:2 full-bleed editorial concept art scene of a fictional offshore hydrographic field research station, for a web bulletin's photographic background. No UI. View looking along the workshop deck at floor level, retro-futurist industrial metal grating, large round porthole windows to the right, equipment racks along the left side, coiled hoses, subtle mustard hazard stripes, deep marine turquoise light reflecting off dark steel. Strong diagonal perspective, convincing industrial detail and soft early-morning bloom. Fairly subdued at the upper left, clear structure along the lower right. Painterly realism with matte grain, inked details, subtle atmospheric haze and rich petrol shadows. Quiet, utilitarian, human-scaled and realistic. Original worldbuilding, no people, no text, no logos, no graphic overlays, no interface.

**beacon.webp**

> Make a single full-bleed vertical 4:5 editorial gouache illustration for the second photograph in a fictional oceanographic outpost web archive. A towering white and coral striped marine beacon and its angular service gantry on a remote basalt island, viewed from a pitching research boat before dawn. Beacon glows pale amber across fog in the upper right. Cool powder blue vapor with deeper muted ocean teal, dark ink grey volcanic rock and salt spray in a low horizon. Use visible subtle matte grain, elegant widely spaced graphic shapes, inked precision and painterly atmosphere, original design, beautifully sparse composition. Keep upper left softly dark with deep slate-blue mist so an interface avatar overlay can remain readable. Image only, no frame, no UI, no labels or letters, no trademarks, no people.

</details>

## M0 验收清单

已使用 Chrome 的桌面视口和触控仿真检查开发入口与生产预览。仓库的 `npm run build` 和 `npm run type-check` 均通过。

以 1920 × 1198 的内容视口为基准，坐标从网页左上角起算。1538 × 961 视口按宽度等比校验。主图中的 38 像素系统窗口栏由操作系统提供。

| 元素 | 起点或位置 | 尺寸 |
| --- | --- | --- |
| 左上导航 | (28, 16) | 740 × 116 |
| 左列首卡 | (341, 184) | 宽 590 |
| 右列首卡 | (991, 184) | 590 × 612 |
| 右列第二张卡 | (991, 856) | 宽 590 |
| 左下展开面板 | 左边距 28，位于筛选入口上方 | 280 × 264 |

- [x] 前端开发服务可直接访问 `/tideline/`，BEME 首页链接与返回链接可用。
- [x] 1440 × 960 桌面视口显示全屏灰色测绘背景、白色导航胶囊和双列卡片。右列第二张卡紧接同列通告。
- [x] 滚动时左上角导航固定。测绘图随指针和滚动移动，开启减少动态效果后保持静止。
- [x] 照片卡和青绿通告卡具备类型、作者、图像、中文正文和点赞控件，图片加载正常。
- [x] 滚轮、鼠标按住图片拖动以及键盘翻页可浏览余下内容。
- [x] 左下角菜单可切换「全部」和「我的赞」。点赞、取消点赞、空状态和刷新后的点赞恢复均可用。
- [x] 390 × 844 手机视口显示按顺序排列的单列卡片。仿真触摸可滚动，页面无横向溢出。
- [x] 前端生产构建通过，`/BEME/tideline/` 可直接加载页面和全部本地资源。
