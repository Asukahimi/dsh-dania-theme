# 变更记录

## 0.4.0 — 2026-10-17

**升级保险 + 项目化**

- 新增 `scripts/install.mjs`：幂等安装/重装（同步包文件 + 必要时补 profile 配置，改前自动备份）
- 新增 `scripts/doctor.mjs`：三层体检（包本体 / profile 配置 / **宿主接口**），只读
- 新增 `scripts/new-theme.mjs`：参数化生成新角色主题包（已用测试包验证：零标识残留、能自行构建）
- 新增 `scripts/search_session.mjs`：按关键词搜会话日志原文（append-only 多 frame zstd，需逐 frame 解）
- 新增 `PROJECT.md` / `CHANGELOG.md` / `LICENSE`

**查 bug 修掉三处**

- `data-dania-mascot` 是死属性（设置了但 CSS 没人消费）→ 删
- `role('card')` / `role('menu')` 用在「菜单打开时隐藏贴纸」里，但实测这俩是**通用类名**
  （本机 `.card` 在 20+ 个包里有定义）→ 删该规则
- `artCss` 的返回值是模板字符串，而 CSS 注释里写了反引号 → 字符串被提前终止、
  整个表情层失效。**运行时才炸，`build.mjs` 发现不了，是 smoke 抓住的**

**#7 修复**

- 设置卡片色块改为从 `palette.js` 的 `PALETTES` 推导（`SWATCH_KEYS` 只列槽位名），
  并跟随宿主明暗；smoke 加了"色块不能为空"的断言

**测试加固**

- 假 React 改为展开嵌套数组、丢弃 `null/undefined/false`，与真实 React 行为对齐
- mock 补 `document.body.hasAttribute`、`window.addEventListener`

## 0.3.0 — 2026-10-17

**按原图纸补齐**（图纸来自会话 `session-360205c3`）

- `ctx.slots.register` 进 `settings.general.item`：设置卡片（四档配色 + 壁纸/表情开关 + 表情画廊）
- controller：`enabled / mode / wallpaper / stickers` + localStorage，
  含坏记录、新版本记录、无 localStorage 三种降级
- 表情挂上 **6 个** UI 位置：新会话按钮 / 主页欢迎区 / 添加文件悬停 / 正负评价悬停 / 发送按钮
- `dsh.client.inject` 从 1 个服务补成 3 个（theme / ui-settings-general / locale）
- 素材：4 张 Q 版贴纸（雷蛇联动 GIF 拆帧 + 白边）

## 0.2.0 — 2026-10-17

- 吉祥物层：当前会话在跑时出现在左侧栏底部，跑完收起（`sessions.running` 驱动，
  跟随当前值而非边沿；不订阅瀑布远程事件）

## 0.1.0 — 2026-10-17

- 首个可装版本：70 个 `--dsw-alias-*` token 配色 + 全窗口壁纸 + 暗角
- `body::before` + `z-index:-1` + 清空画布背景的方案在真实 DOM 上验证通过
