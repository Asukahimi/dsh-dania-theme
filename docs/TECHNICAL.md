# dsh-dania-theme

《鸣潮》达妮娅主题 —— DeepSeek Harness 的明暗配色 + 全窗口壁纸插件。

> **给接手的会话**：这份 README 的主要读者是你。原作者（上一个会话）没有跨会话记忆，
> 所以这里记的不只是"这是什么"，还有"为什么这么做"和"哪里还没验证"。
> 先读 `## 当前状态` 和 `## 未验证`，能省掉一整轮摸索。

---

## 当前状态

| 项 | 状态 |
|---|---|
| 配色方案 | ✅ 已定稿（70 个 token，见 `src/palette.js`） |
| 壁纸 | ✅ 已选定并处理完（`assets/wallpaper.webp`，337KB） |
| 构建 | ✅ `node scripts/build.mjs` → `lib/client.js` 458KB |
| 冒烟测试 | ✅ `node scripts/smoke.mjs` → OK, tokens: 70, effects: 2 |
| **装进 DSH** | ✅ 已装 2026-10-17 04:18（包 + profile 配置，静态解析已验） |
| **重启生效** | ✅ 2026-10-17 04:19 重启，**一次通过** |
| **真实 DOM 验证** | ✅ **全通**——配色 + 壁纸都出来了，`body::before` + `z-index:-1` 方案成立 |
| **吉祥物层** | ✅ 已加 2026-10-17 + 已同步 profile（878KB / 3 个 effect）；**刷新页面即生效**，待用户目视确认位置 |
| **设置卡片 + 开关** | ✅ 已按原图纸补齐 2026-10-17：`slots.register` 进设置页 + 3 个开关 + localStorage（1101KB / 7 个 effect） |
| **表情挂载层** | ✅ 4 张贴纸挂上 **6 个** UI 位置（新会话 / 欢迎区 / 添加文件 / 正负评价 / 发送） |

**已装完并验证通过。** 下一步候选：微调参数 / 补第 5、6 张表情 / 做第二个角色。

> **2026-10-17 补记**：这个包最早是"另起炉灶"写的（只有配色 + 壁纸 + 吉祥物）。
> 后来从 DSH 会话日志里挖出了**原任务的图纸**（会话 `session-360205c3`，
> 见 `## 原图纸` 一节），才把设置卡片、开关、持久化、表情挂载这四块补上。

---

## 这是什么

一个 DSH client 插件。它做两件事：

1. **覆盖 70 个 `--dsw-alias-*` 主题 token** → 换掉界面的颜色体系
2. **铺一张全窗口壁纸** → 用 `body::before` + 一个暗角层

它**不**做的事：不注册插槽、不写 React 组件、不碰模型请求、不动任何文件。
bundle 里连 `require` 都不会调（冒烟测试把这个当断言守着）。

---

## 决策链（为什么是现在这样）

### 为什么选达妮娅

用户想做「不同角色的 DSH 自定义主题」。候选：

- **厄洛菲涅**（用户自己的角色）——**出局**：素材还在产，只有一张敲定的立绘
- **达妮娅**（《鸣潮》）——**选中**：`C:\Users\LUNAYS\Pictures\达妮娅-官方图\`
  收集了 98 个文件 / 259MB 官方美术

### 为什么选这张壁纸

试了四张，过程值得记：

| 图 | 结果 |
|---|---|
| `12_达妮娅PV手稿-2.png` | ❌ **翻车**。数据上最优（亮度 58.7、饱和 4.9、留白最多），但它是一张**分镜稿**，画面是草稿线。用户原话："你怎么选了一张草图一样的" |
| `01_达妮娅-壁纸-横.jpg`（舞台） | ❌ 色调冲突。暖红幕布 vs 界面深蓝紫基底，叠起来左侧栏发脏；降饱和后画面又没劲了 |
| `18_若是下次还能继续的话-男漂.jpg`（星空） | ✅ 可用（色调同源、人物偏左） |
| **`03_ダーニャ壁紙横.jpg`（二周年）** | ✅✅ **选中**。深蓝紫底 + 紫粉光带，跟界面基底完全同源 |

**两条教训，别忘：**

1. **别用指标代替眼睛。** 我按"亮度/饱和/留白"排序选图，把"没画完"的低饱和当成了优点。
   指标能筛掉不可能，**选不出好**。
2. **壁纸色调必须跟界面基底同源。** 不同源的话，参数只能在"清楚"和"干净"之间换，
   **换不出色调**——那不是调参问题，是图选错了源。

### 壁纸的处理

- 原图 3840×2160，**不裁切**（裁了会丢画面）
- 左上角「鸣潮 2 ANNIVERSARY」logo → **反正会被侧栏盖住**
- 右下角 KURO GAMES 版权字 → **用右下角暗角压掉**（`body::after` 的 linear-gradient）
- 缩到 1920×1080，WebP q86

---

## 结构

```
dsh-dania-theme/
  package.json          dsh.bundle.patch + dsh.client 声明
  cordis.patch.yml      3 行；宿主安装时读它自动把插件挂上 loader 树
  src/palette.js        配色 + 70 个 token 映射        ← 核心，改配色只动这里
  src/client.js         apply：两个 effect（token 层 / 壁纸层）
  src/theme.css         壁纸、暗角、透明画布
  scripts/build.mjs     剥 import/export → 内嵌壁纸 → 包成 lazy factory
  scripts/smoke.mjs     无浏览器冒烟测试
  lib/client.js         产物（458KB，壁纸 base64 占绝大部分）
  lib/index.js          node 侧空壳（本包只贡献浏览器表现）
  assets/wallpaper.webp 337KB
  assets/mascot.webp    294KB  思考中显示的吉祥物动画（384px 动画 WebP，透明底）
```

### 关键机制（下次别再摸一遍）

1. **`dsh.bundle.patch`** —— 插件**自带**一个 `cordis.patch.yml`，
   内容就是 `- insert: [{id, name}]`。宿主安装时读它挂载。
   **不需要手改 profile 的配置**——我当初在这上面绕了一大圈，还差点去手写 bundle 塞 node_modules。
2. **`ctx.theme.overrideTokens(sourceId, tokens)`** —— 官方接口。
   tokens 的形状是 `{ '--dsw-alias-x': { light, dark } }`，**两个模式都必须给**，
   否则用户切到另一档就糊了。
3. **大图不能走 CSS 变量** —— 必须 `URL.createObjectURL(new Blob(...))` 换成 blob URL 再塞进样式表。
   （`src/client.js` 里有注释标了原因。）
4. **构建就是正则剥语法** —— 源码是朴素 ES module，`build.mjs` 把 `import`/`export` 剥掉、
   拼进一个闭包、外层套 `window.__ModuleLoader__.load({id, factory})`。
   零 npm 依赖，React 都不需要。
5. **`ctx.get('sessions')` → `binding(id).session.getSnapshot().running`** ——
   "当前会话在跑"的权威信号（吉祥物层用它）。
   **不要订阅瀑布远程事件**（`ctx.remote.$on('approval/request')`）：在 DSH Desktop
   这台机器上一个都收不到，而且订阅瀑布必须 `return next()`，写错会把 agent 卡在
   "永远等你授权"。这条是 `dsh-task-toast` 的实测结论，照它走。

### 三条设计决定

1. **壁纸当氛围，不当展示** —— 压暗 + 轻模糊 + 暗角收边。想看清角色就得加亮，
   一加亮正文就受压；界面每天要看几小时，干净优先。
2. **代码块半透明** —— `rgba(13,12,32,.68)`。不透明会在壁纸上"抠"出一个黑补丁；
   全透明又会让代码糊进画面。68% 是两者的平衡点。
3. **正文不加底** —— 试过给助手消息垫一层 `rgba(20,19,40,.42)`，结果消息变成一块块色卡，
   界面全碎。**宁可压壁纸。**
   （附带结论：浮层——菜单、弹窗——**必须保持不透明**，否则底下正文会透进菜单。）

### 吉祥物层（2026-10-17 加）

当前会话在跑的时候，达妮娅出现在**左侧栏底部**；跑完就收起。她是指示器，不是装饰——
其余时间完全不在场，界面保持干净。

素材来自 `达妮娅-官方图\06-品牌联动官方美术\1[2-5]_*.gif`（4 个雷蛇联动表情，
各是一段连续动画、真透明底、1080²）。拆好的素材放在
`Pictures\达妮娅-主题素材\表情-雷蛇联动\`（动画 WebP + 代表帧 PNG）。
打进 bundle 的是 12 号（举道具），384px / 294KB。

**四个决定，每个都有理由：**

| 决定 | 为什么 |
|---|---|
| 用真实 DOM 节点，不用第三个伪元素 | `body::before` / `::after` 已被壁纸和暗角占满，没有落点 |
| 位置在**左下角**，不是右下角 | 2560×1440 截屏放大实测：正文消息流一直顶到屏幕右边缘，右下角会盖住消息末尾；左侧栏会话列表下面是**整片空白壁纸**，没有任何 UI 元素 |
| 表达状态用 `running` 的**当前值**，不做边沿检测 | 这一层说的是"现在在跑"，切进一个正在跑的会话就该显示。`dsh-task-toast` 用边沿是因为它要**播报一次**，语义不同 |
| 只看快照，不订阅瀑布 | 见上面关键机制第 5 条 |

**信号链**（照 `dsh-task-toast` 的写法，它在本机实测可用）：

```
ctx.get('sessions')
  → sessions.list.getSnapshot().current      当前会话 id
  → sessions.binding(id).session             SessionFace
  → face.getSnapshot().running               boolean
  → face.subscribe(fn)                       变化通知，返回退订函数
```

服务可能晚于 `apply()` 就绪（web boot 并发挂载所有插件行），所以不声明 `inject`，
而是 `ctx.get` + 120ms 重试；首个可读值直接当状态用。

**调位置/尺寸**：`src/theme.css` 里 `#dania-mascot` 的 `left` / `bottom` / `width`，
改完 `node scripts/build.mjs` 再同步一次即可。换表情就改 `scripts/make_mascot.py`
里的 `SRC` 文件名（或直接跑 `python scripts/make_mascot.py <边长> <质量>`）。

---

## 参数

| 变量 | 深色 | 浅色 | 说明 |
|---|---|---|---|
| 壁纸 opacity | .66 | .80 | |
| 壁纸 blur | 3px | 3px | |
| 壁纸 brightness | .88 | .95 | |
| 面板遮罩 | .40 | .70 | |
| 暗角 | rgba(23,22,43,.92) | rgba(247,244,250,.95) | `body::after` |
| 代码块 | rgba(13,12,32,.68) | rgba(238,232,245,.74) | |

配色主体：底 `#17162B`（深蓝紫） / accent `#E8A0B8`（粉） / 文字 `#F2EFF8`。
浅色是**同一批色相提亮**，accent 压深到 `#B94E72` 保证白底对比度。

---

## 构建与验证

```sh
node scripts/build.mjs     # → lib/client.js
node scripts/smoke.mjs     # 无浏览器，验证 load/factory/apply/token 数量
```

`smoke.mjs` 是 **shape test 不是渲染测试**：它证明接线正确，不证明好看。

---

## 安装（未验证，两种候选）

> 用户当前的 DSH 是**桌面端**，跑 `profiles\desktop`，宿主在 `app.asar` 内。
> `dsh plugin --profile desktop` 那条 CLI 路**官方文档明确说不要用于 Desktop**。

**方案 A —— 丢进 profile 的 node_modules**
1. 复制整个 `dsh-dania-theme` 到 `E:\DSH\home\profiles\node_modules\`
2. 在 `E:\DSH\home\profiles\desktop\package.json` 的 `dsh.profile.bundles` 数组里追加 `dsh-dania-theme`
3. 重启 Desktop

**方案 B —— 走应用内插件页**
把包发到 npm，或者用本地 tarball，从 Desktop 的「插件 → 添加插件」装。

**装之前必须**：备份 `E:\DSH\home\profiles\desktop\package.json` 和 `cordis.patch.yml`。
（那个目录里已经有一个 `cordis.patch.yml.bak-20260923-074837`，说明改这个文件有先例。）

---

## 已执行的操作（2026-10-17 04:18）

```
# 备份
E:\DSH\home\profiles\desktop\package.json.bak-20261017-041808
E:\DSH\home\profiles\desktop\cordis.patch.yml.bak-20261017-041808

# 包
工作区\dsh-dania-theme  →  E:\DSH\home\profiles\node_modules\dsh-dania-theme

# 配置（profiles\desktop\package.json）
  dependencies            +  "dsh-dania-theme": "*"
  dsh.profile.bundles     +  "dsh-dania-theme"
```

重启前的静态检查全过：从 `profiles\desktop` 按包名 import 拿到 `['apply']`；`lib/index.js` 可导入；`lib/client.js` 语法 OK；包清单里 `dsh.bundle.patch` 和 `dsh.client.platform: web` 都在。

### 回滚（两条命令 + 重启）

```powershell
$p="E:\DSH\home\profiles\desktop"
Copy-Item "$p\package.json.bak-20261017-041808" "$p\package.json" -Force
Remove-Item "E:\DSH\home\profiles\node_modules\dsh-dania-theme" -Recurse -Force
```

### 重启后验证清单

1. **配色变了**（侧栏变深蓝紫、按钮变粉）→ token 层生效
2. **壁纸铺上了** → 壁纸层生效（**最不确定的一项**）
3. **配色变了但没壁纸** → 壁纸层失效，见下
4. 切浅色 → 粉白调 + 淡壁纸
5. 打开设置或下拉菜单 → **必须不透明**。若正文透进菜单，说明 `--dsw-specific-menu` 没吃上

**壁纸层失效的改法**：说明 `body::before` + `z-index:-1` 被某层不透明容器挡住了。
找到那个容器（大概率在 `ui-layout`），针对它的 **CSS-module 角色**下样式——
vesna 就是这么做的，它 README 写「Target the CSS-module role observed in both installed layout versions,
without coupling to its changing hash or changing native panel geometry」
（`npm pack dsh-vesna-theme` 或直接拿 tarball 看它的 `src/art.js`）。

---

## 未验证 / 已知风险

| # | 项 | 风险 | 怎么验 |
|---|---|---|---|
| 1 | ~~壁纸层能否生效~~ | ✅ **已验证通过**（2026-10-17）：`body::before` + `z-index:-1` + 清空画布背景，在真实 DOM 上成立。**不需要**去啃 `ui-layout` 的容器 | — |
| 2 | 装法本身 | 中。方案 A/B 都没试过 | 先备份，再试 |
| 3 | 浅色模式观感 | 低。深色房间配浅色界面本来就有张力，浅色档壁纸吃了 70% 遮罩 | 装上去切浅色看 |
| 4 | 文件被前端重建覆盖 | **不影响**。本包不在 `dist/` 里，前端重建碰不到它 | — |
| 5 | **发送按钮的假设** | 中。实现是 `>svg{visibility:hidden}` + `::before` 铺满贴纸，**假设按钮内部只有 svg**。若本机是文字按钮，贴纸会盖住文字（vesna 的做法是改尺寸再补 `::after` 文字，更稳但更赌结构） | 看发送按钮 |
| 6 | 悬停位（添加文件 / 正负评价） | 低—中。靠 `aria-label` 精确匹配，**文案已在本机字典里核实存在**，但 DOM 结构（属性是否挂在按钮本体上）没实测 | 悬停看 |
| 7 | ~~`SWATCHES` 硬编码~~ | ✅ **已修**：色块改为从 `palette.js` 的 `PALETTES` 推导（`SWATCH_KEYS` 只列槽位名），并跟随宿主明暗（`theme/change` → 快照更新 → 重渲染时重读 `data-ds-dark-theme`）。smoke 里加了断言钉住"色块不能是空的" | — |
| 8 | 吉祥物遮挡 | 低。她在侧栏底部占 150px；会话列表长时会短暂盖住最后 1–2 条。只在"思考中"出现，且 `pointer-events: none` 不拦点击 | 会话多时看 |
| 9 | `role('collapsed')` 的泛用性 | 低。目前 `.collapsed` 只有 `SidebarRoot.module.css` 有，但它同样是通用词，将来别处加同名类就会误伤 | — |

**2026-10-17 查 bug 时修掉的三处**（前两处是历史遗留，第三处是修第二处时手滑引入、被 smoke 当场抓住）：

1. `data-dania-mascot` 是**死属性**——设了但 CSS 没人消费，已删（连同 `MASCOT_ATTR` 常量）
2. `role('card')` / `role('menu')` 用在「菜单打开时隐藏贴纸」那条规则里，但实测这两个是**通用类名**
   （本机 `.card` 在 20+ 个包里有定义、`.menu` 近 10 处），会扫到一大片无关元素 —— 该规则已删
3. **`artCss` 的返回值是模板字符串，而我在它的 CSS 注释里写了反引号** → 模板字符串被提前终止，
   后面的文字全被当 JS 求值，`artCss` 直接抛错、整个表情层失效。
   **教训：往模板字符串里写注释时别用反引号。**

---

## 版权

**壁纸是 KURO GAMES 的官方美术**（《鸣潮》达妮娅二周年 KV）。

- **自己用没问题**
- **不要打包发出去**——公开分发是侵权，会吃 DMCA
- 若将来要开源：**代码走 MIT，素材必须自备**（仓库只放 `src/` + `build.mjs` + 说明，
  `assets/` 空着让使用者自己放）。vesna 就是这么处理的——它 README 明写
  「MIT 仅适用于本插件代码，不包含角色名称与角色图像的权利」

token 映射表（`src/palette.js` 里那个 `tokens()` 函数）**照抄自 `dsh-vesna-theme`**（MIT），
映射的是 DSH 官方 token 契约本身，不是它的美术资产。

---

## 做第二个角色（参数化）

骨架已经抽成模板，不用再手抄一遍：

```sh
node scripts/new-theme.mjs --slug vesna --name 薇斯纳
```

在上一级目录生成 `dsh-vesna-theme`，把三处标识全量换掉：

| 原名 | 换成 | 覆盖范围 |
|---|---|---|
| `dania` | `<slug>` | 包名、挂载 id、localStorage key、locale 命名空间、`data-*` 根属性、CSS 类前缀、吉祥物节点 id |
| `Dania` | `<Slug>` | 同上的首字母大写形式 |
| `达妮娅` | `<显示名>` | 主题名、描述、表情名 |

**已验证**（`--slug testchar` 实测）：生成的包**自己**就能 `build.mjs` + `smoke.mjs` 全过
（tokens 70 / effects 7），且 `dania` / `达妮娅` **零残留**。所以新角色只需动三处：
`assets/` 的图、`src/palette.js` 的配色、`src/client.js` 的 `dictionaries` 文案。

⚠️ 脚本会把本包的 `assets/` 复制成**占位图**，只为让新包立刻能跑。那些是库洛的官方美术，
**本地自用没问题，发布或开源前必须全部换掉**——dsh-vesna-theme 就是这么处理的：
代码走 MIT，图自备。

---

## 原图纸（来自会话 session-360205c3）

这个包最早是"另起炉灶"写的，只有配色 + 壁纸 + 吉祥物。2026-10-17 从 DSH 会话日志里
挖出了**原任务的图纸**，才把设置卡片、开关、持久化和表情挂载补上。图纸本身值得留着。

原任务（2026-10-16）摸透了 `dsh-vesna-theme` 的骨架，结论是**插件只干四件事**：

1. **换配色** → `ctx.theme.overrideTokens(id, tokens)` 覆盖 `--dsw-alias-*`
2. **铺壁纸 / 挂表情** → 注入 `<style>`，图走 **Blob URL**（大图塞不进 CSS 变量）
3. **设置卡片** → `slots.register` 进 `settings.general.item`，给开关
4. **记住选择** → localStorage

**做一个新角色只动四处**：`palette.js`（色板）、`assets/`（壁纸 1 张 + **表情 6 张**）、
`package.json` + `cordis.patch.yml`（包名与挂载 id）、`client.js` 的 dictionaries。
**不用动**的是那些难写的部分——`art.js` 的挂载实现、`controller.js` 的持久化、`card.css`、`build.mjs`。

原任务还留了一条**选角的成本杠杆**（原话）：

> 做主题的角色，成本杠杆在"**6 张表情能不能保持一致**"：形象越简单 → 靠提示词就能一致 →
> 不用训 LoRA；形象越复杂 → 必须训 LoRA 才能让 6 张长得像同一个人。这决定了项目是几天还是几周。

**那个任务是怎么断的**（值得记一笔）：它扫达妮娅素材时只用了 `.png/.jpg/.jpeg/.webp`，
**漏了 `.gif`**；被指出后，思维链里反复写"好。发。写。"，**连续 5 轮输出为空**，任务死在那里。
这条教训已经进了工作区 `AGENTS.md`（"思考链里不要出现『执行。好。Now。Calling。』这类无信息的动作填充"）。

### 怎么再读那份会话记录

DSH 会话日志是 **append-only 多 frame zstd**。`zlib.zstdDecompressSync` 只吃第一个 frame，
会只解出 243 字节的会话头就停——必须**按 magic 逐 frame 解**：

```js
const pos = [];
for (let i = 0; i + 4 <= buf.length; i++)
  if (buf[i] === 0x28 && buf[i+1] === 0xb5 && buf[i+2] === 0x2f && buf[i+3] === 0xfd) pos.push(i);
const text = pos.map((p) => zlib.zstdDecompressSync(buf.subarray(p)).toString('utf8')).join('');
```

那个会话是 1017 个 frame / 6.18MB / 1968 条记录。现成脚本：`scripts/extract_full.mjs`
（改里面的 `F` 常量换会话）。投影缓存 `E:\DSH\home\storages\session_projcache\sessions\<id>.json`
更好读，但**里面的 response 是截断的**，要原文还得解 frame。

### 对照图纸，这次补齐了什么

| 图纸项 | 状态 |
|---|---|
| 配色覆盖 | ✅ 70 个 token（超出图纸的 20 色） |
| 壁纸 + Blob URL | ✅ |
| 设置卡片 `settings.general.item` | ✅ `id: dania-theme`、order 13、中英双语 |
| 开关 + localStorage | ✅ `enabled / mode / wallpaper / stickers`，含坏记录、新版本记录、无存储三种降级 |
| 表情挂 UI | ✅ **6 个位置**：新会话按钮 / 主页欢迎区 / 添加文件悬停 / 正面评价悬停 / 负面评价悬停 / 发送按钮 |
| 素材张数 | **5 张**：UI 上一律用 4 张 Q 版贴纸；第 5 张是从 3.3 CG 裁的精绘头像，**仅存档、不挂 UI**（36px 下糊成一团紫，84px 虽好看但用户看过对比后仍选 Q 版） |
| `dsh.client.inject` | ✅ 三个服务（theme / ui-settings-general / locale），照 vesna 的写法 |

**表情素材现状**：`sticker-0..3` 来自 `1[2-5]_*.gif`（雷蛇联动），已加白边转静态贴纸
（`scripts/make_stickers_ui.py`，35–40KB/张）；`sticker-4` 是从
`达妮娅-官方图\04-版本KV与官方活动美术\03_3.3CG-3.jpeg` 裁出的精绘头像
（`scripts/make_avatar_sticker.py`，23KB）。

**裁 CG 头像踩的坑**（别再走一遍）：我靠肉眼估"脸在裁切框里的位置"，连续四轮都偏，
而且两次估算互相矛盾。真正管用的是两步——先在原画上叠**带原图坐标的网格**
（`scripts/grid_probe.py`），再在**裁切结果上叠 25%/50%/75% 参考线**反推偏移量。
最后测出脸中心 ≈ (1620, 275)，裁 `(1470,125)-(1770,425)`。
**别再用肉眼在圆里估位置了。**

**选择器为什么这么写**：`src/art.js` 用 `[class$="_role名"]` 匹配 CSS-module 类名，
只认 `_role名` 那段、不碰构建哈希，所以宿主升级重算哈希也不会失效。
本机（0.1.7-rc.2）核实过的 role：`newSession`（SidebarRoot.module.css）、`fishHitbox`
（HeroShell.module.css）、`collapsed`；`aria-label` 走中文字典
（`添加文件或调用指令` / `有问题的回答` / `好的回答`）。
**注意**：vesna 用的 `newSessionContent` 在本机**不存在**，所以这里直接挂按钮本体。
