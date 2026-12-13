# DopenD Editions · Exponential

将 11 个分区、222 条产品更新放进一张可滚动的三维关系图。这个交互原型参考了 [Shopify Editions Fall ’26 · Expo Mode](https://www.shopify.com/editions/fall2026?expo-mode)，保留原站的英文内容与外部链接。DopenD 是独立的设计研究项目，与 Shopify 没有隶属关系。

![DopenD 三维全景](docs/overview.jpg)

## 在本地运行

使用 Node.js 24 和 npm。在终端执行以下命令。

```sh
git clone https://github.com/eli-verse/DopenD.git
cd DopenD
npm ci
npm run dev -- --host 127.0.0.1 --port 4173 --strictPort
```

| 入口 | 体验 |
| --- | --- |
| [交互首页](http://127.0.0.1:4173/) | 桌面端的平面关系图展开为立体空间。滚轮向前，点选关系图或左侧目录跳转。 |
| [自动导览](http://127.0.0.1:4173/?tour) | 用约 25 秒浏览全部分区。滚动、触摸或点选即可接管镜头，刷新重播。 |
| [平面阅读](http://127.0.0.1:4173/?flat) | 从平面模式开始。手机默认使用单列布局，右上角菜单可切换到 Expo Mode。 |
| [商品分区](http://127.0.0.1:4173/#merchandising) | 直接进入 Merchandising，点开商品卡片，使用左右方向键切换。 |

按 `/`、`⌘ K` 或 `Ctrl K` 搜索，按 `Enter` 跳转。按 `Esc` 关闭弹窗或退出空间视角。系统开启减少动态效果时，默认关闭自动导览与镜头动画。

![Merchandising 分区](docs/merchandising.jpg)

## 修改网站

使用 React、TypeScript 和 Vite 构建。CSS 3D 渲染可交互的 HTML 卡片，Canvas 绘制底图、节点、连线与线框物体。两者使用同一组相机参数。部分卡片用 Rive 和 WebM 播放动画。

| 需要修改的内容 | 文件 |
| --- | --- |
| 品牌、分区和卡片数据 | `src/catalog.ts`、`src/edition.json` |
| 页头、搜索、卡片详情与动画 | `src/App.tsx`、`src/Contents.tsx`、`src/Feature.tsx` |
| 相机、滚动、自动导览时间点 | `src/projection.ts`、`src/scene.ts` |
| 关系图、场景底图与物体 | `src/map.ts`、`src/space.ts` |
| 样式和响应式布局 | `src/styles.css` |
| 页面素材与来源 | `public/media/`、[来源清单](asset-sources.json) |

## 构建与检查

```sh
npx tsc --noEmit
npm run build
npm run test:sites
npm run preview -- --host 127.0.0.1 --port 4173
```

生产构建在 `dist/client` 生成静态页面，资源路径以站点根目录为基准。`dist/server` 包含托管时使用的 Worker 入口。仓库中的托管配置保留空绑定，未关联任何个人站点。预览前请先关闭占用 4173 端口的开发服务器，或指定其他端口。

## 内容与权利

页面为前端体验演示，未连接 Shopify 商店后台。部分装饰动画使用静态预览，结尾提供返回全景的入口。Shopify.com、免费试用和帮助文档链接通往原网站。

产品文案、商标、字体、图片和动画的权利归各自权利人所有。仓库公开可见不会授予第三方素材的再分发或商业使用许可。对外使用前，请核实相关授权或替换为自有内容。
