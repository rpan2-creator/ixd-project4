# OFFSET — Car Modification Platform (IxD Project 4)

以真实改装案例为入口、以车辆和预算为上下文，帮助用户预览并规划下一步的改装决策平台。首个原型聚焦 **轮毂 / 轮胎**。

Next.js 15 (App Router) · Tailwind v4 · Framer Motion · Zustand（本地持久化）

## 页面（对应 PRD §6.1 / §8.3）

| 路由 | PRD | 内容 |
| --- | --- | --- |
| `/` | P1 Discover | 电影感 Hero、入口 A/B、风格横滚、案例流 + 筛选（车型/年份、类别、风格、预算、媒介）、案例比较托盘 |
| `/garage` | P2 Vehicle setup / My Garage | 年份/品牌/车型/Trim（NHTSA vPIC 补全）、照片上传（隐私说明 + 可删除）、已有改装、所在地 |
| `/cases/[id]` | P3 Case detail | 媒体/视频、前后对比、车辆配置、改装清单、费用来源、适配信息、数据完整度、套用方案 |
| `/studio` | P4 Build Studio | 目标/风格/预算/用途 → 轮毂款式/颜色/SKU/轮胎/高度、概念渲染、照片 AI 预览（等待/取消/重试/撤销/多版本）、案例对照、版本比较 |
| `/parts/[id]` | P5 Part & fitment | 规格 + 术语解释、匹配状态（数据规则）、匹配依据、信息缺口、待确认问题、购买链接 |
| `/budget` | P6 Budget & next step | 总价区间、明细（来源/地区/币种/日期）、购买入口、附近门店、询价清单导出 |
| `/shops` | Local shops | 地图/列表、服务类别、距离、营业、评分来源、联系与导航 |
| `/builds` | My Builds | 方案状态（想法/比较中/已购买/已安装）、收藏案例、分享 |
| `/compare`, `/share` | FR-05 / FR-10 | 案例并排比较；分享页（链接内编码，无需后端） |

全局：⌘K **AI 改装顾问**（AI-01/02）。

## API 接入（PRD §5.3）——在 Vercel → Settings → Environment Variables 中配置

| 变量 | 路由 | 说明 |
| --- | --- | --- |
| `ANTHROPIC_API_KEY`（可选 `ANTHROPIC_MODEL`） | `POST /api/advisor` | LLM 只负责把自然语言解析为筛选条件；案例检索与事实来自平台数据。未配置时使用演示规则引擎。 |
| `IMAGE_API_URL` + `IMAGE_API_KEY` | `POST /api/preview` | 图像编辑 / 生成。契约：`{ image, prompt } → { image }`。未配置时使用标注为“演示降级”的本地处理。 |
| `GOOGLE_PLACES_API_KEY` | `GET /api/shops` | Places Text Search (New)。未配置时返回演示门店。 |
| —（免费） | `GET /api/vehicle` | NHTSA vPIC：`?make=&year=` 车型补全、`?vin=` VIN 解码。 |
| — | `POST /api/fitment`, `GET /api/parts` | fitment 规则与商品数据插槽，替换 `src/lib/data.ts` 的精选样例即可。 |

## 数据说明

`src/lib/data.ts` 中的价格、fitment 范围、门店均为 **演示样例数据**，界面已标注来源、类型与日期。图片来自 Unsplash，仅作示意。适配状态由 `src/lib/logic.ts` 的数据规则判定，AI 只负责解释。

## 开发

```bash
npm install
npm run dev
```
