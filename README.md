# DSH Dania Theme · 达妮娅主题

> ⚠️ **已废弃 / DEPRECATED**
>
> 本仓库不再维护，继任者是 [dsh-nier-theme](https://github.com/Asukahimi/dsh-nier-theme)。
> 代码保留可用，但不再跟随 DSH 新版本继续适配。

给 **DeepSeek Harness Desktop** 的角色主题插件：明暗配色 + 全窗口壁纸 + 按钮表情 + 设置卡片。

**中文** | [**English**](#english)

> 仓库：<https://github.com/Asukahimi/dsh-dania-theme>
>
> 这是一个**可换角色的模板**。仓库里这份是"达妮娅"实例，用
> `node scripts/new-theme.mjs --slug <名字> --name <显示名>` 可以派生出别的角色主题。

---

## 中文

### 它做什么

四件事，全部走 DSH 的官方扩展点，**不改程序文件、不碰模型与聊天数据**：

1. **换配色** —— 覆盖 70 个 `--dsw-alias-*` 语义 token（侧栏、气泡、按钮、代码块、菜单…）
2. **铺壁纸** —— 全窗口一张图，压暗 + 轻微模糊 + 暗角收边，保证正文可读
3. **挂表情** —— 6 张角色贴纸嵌进界面**本来就有的**元素，不额外占地方
4. **给开关** —— 设置页「通用」多一张卡片，可切四档配色、单独开关壁纸与表情

### 表情挂在哪

| 位置 | 出现时机 |
|---|---|
| 侧栏「新会话」按钮 | 常驻（圆头像） |
| 主页欢迎区 | 常驻（空会话时可见） |
| 「添加文件」按钮 | 悬停 / 键盘聚焦时浮起 |
| 「好的回答」按钮 | 悬停时浮起 |
| 「有问题的回答」按钮 | 悬停时浮起 |
| 发送按钮 | 常驻（替代原图标） |

另有一头**动画吉祥物**：当前会话正在跑时出现在左侧栏底部，跑完自动收起。

### 前置要求

- **DSH Desktop** —— 在 `0.1.7-rc.2` 上开发并实测
- **Node.js** —— 用于构建（开发时用 v24）
- **你自己的素材** —— 见下，**本仓库不含任何美术素材**

### ⚠️ 素材要自备

仓库里**没有** `assets/`，`lib/`（构建产物）也被排除 —— 因为构建会把素材以 base64
内嵌进 `lib/client.js`，等同于把图本身提交上去。clone 之后你需要准备：

| 文件 | 尺寸 | 要求 |
|---|---|---|
| `assets/wallpaper.webp` | 1920×1080 | 全窗口壁纸。**色调建议与界面基底同源**，否则参数只能在"清楚"和"干净"之间换，换不出色调 |
| `assets/mascot.webp` | 384×384 | **动画** WebP，透明底，循环。思考时出现在左下角 |
| `assets/sticker-0.webp` | 384×384 | 静态 WebP，**透明底**。「好的回答」悬停浮层 |
| `assets/sticker-1.webp` | 384×384 | 同上。主页欢迎区 |
| `assets/sticker-2.webp` | 384×384 | 同上。新会话按钮 / 添加文件悬停 / 发送按钮 |
| `assets/sticker-3.webp` | 384×384 | 同上。「有问题的回答」悬停浮层 |
| `assets/sticker-4.webp` | 300×300 | **可选**第 5 张：不挂任何 UI 位置，只出现在设置卡片的画廊里。不存在时构建会跳过它，画廊也不显示 |

索引与位置的对应写在 `src/art.js` 顶部；想换位置或复用贴纸，改那里的 `sticker(<索引>, ...)`。

**从动图做贴纸**：`scripts/make_stickers_ui.py`（取中间帧 → 白边 → 静态 WebP）。
**白边很重要**：贴纸会贴在按钮和半透明侧栏上，没有描边的图边缘会糊进背景。
脚本顶部的 `SRC` 改成你自己的目录。

**从动图做吉祥物**：`scripts/make_mascot.py`，用法 `python make_mascot.py <边长> <质量>`。

素材规格与版权说明另见 [`assets/README.md`](assets/README.md)。

### 安装

```sh
# 1. 准备好 assets/（见上），然后构建
node scripts/build.mjs          # → lib/client.js

# 2. 装进 DSH 的 profile（幂等，可反复跑；改配置前会自动备份）
node scripts/install.mjs

#    DSH_HOME 不在默认位置时：
#    node scripts/install.mjs --dsh-home D:\dsh\home --profile desktop

# 3. 重启 DSH
```

想先看看会做什么：`node scripts/install.mjs --dry-run`。

### 使用

重启后打开 **设置 → 通用**，会多出一张主题卡片：

- **主题配色**：默认配色 / 粉樱浅色 / 星夜深色 / 跟随系统
  （选「默认配色」等于临时撤下主题，随时切回来）
- **全窗口壁纸**：单独开关
- **日常按钮表情**：单独开关（关掉后吉祥物也会一起收起）
- 底部画廊展示全部贴纸

选择记在本机 `localStorage`，下次打开自动沿用。

### 卸载

**临时**：卡片里点「默认配色」，配色与壁纸立刻撤下，原生明暗偏好保留。

**彻底**：删掉 `$DSH_HOME/profiles/node_modules/dsh-dania-theme`，
再从 `$DSH_HOME/profiles/desktop/package.json` 移除两处 —— `dependencies` 里的包名、
`dsh.profile.bundles` 里的包名 —— 然后重启。

### DSH 升级之后

插件装在 `<DSH_HOME>/profiles/`（**用户数据区**），官方升级程序本身不会动它。
但升级过程中若发生 **profile 依赖重建**或**配置重置**，插件会"掉" ——
症状是**界面回到原生配色、设置里没有卡片**。

```sh
node scripts/doctor.mjs     # 先体检：一次看清是哪一环断了（只读，不改任何东西）
node scripts/install.mjs    # 掉了就跑它，幂等
```

`doctor.mjs` 分三层查，并区分"症状相同但原因不同"的情况：

1. 包本体在不在、与源包是否一致
2. profile 配置（`dependencies` / `bundles`）在不在
3. **DSH 有没有改宿主接口**（插槽名 / CSS-module role / aria-label 文案 / 明暗根属性）

第 3 层最隐蔽：接口一改，插件照样加载成功、不报错、不崩，但那几处**静默失效**。
这种情况 `install` 修不了，得按 [`docs/TECHNICAL.md`](docs/TECHNICAL.md) 改选择器。

**建议每次升级完 DSH 先跑一次 `doctor.mjs`。**

### 派生自己的角色主题

```sh
node scripts/new-theme.mjs --slug vesna --name 薇斯纳
```

会在上一级目录生成一个完整的新主题包，把包名、挂载 id、`localStorage` key、
locale 命名空间、`data-*` 根属性、CSS 类前缀、吉祥物节点 id **全部换掉**，
两个主题包不会互相打架。之后只需动三处：`assets/` 的图、
`src/palette.js` 的配色、`src/client.js` 的 `dictionaries` 文案。

### 版权

- **代码**：MIT，见 [LICENSE](LICENSE)
- **美术素材**：**不在授权范围内**，且**本仓库不含任何素材**。
  你自备的素材请自行确认权利 —— 游戏 / 动画 / 商业插画里的角色形象，
  自己用没问题，**公开分发会收到 DMCA**。
- 参考 [dsh-vesna-theme](https://github.com/Mahiru0427/dsh-vesna-theme)：
  同样的划分方式（代码 MIT，图自备）。

---

<a id="english"></a>

## English

A character theme plugin for **DeepSeek Harness Desktop**: light/dark palette,
full-window wallpaper, chibi button stickers, and a settings card.

It is a **reusable template** — this repo is the "Dania" instance. Derive your own
character with `node scripts/new-theme.mjs --slug <slug> --name <Display Name>`.

### What it does

Four things, all through DSH's official extension points — **no patching of program
files, no touching of models or chat data**:

1. **Recolor** — overrides 70 `--dsw-alias-*` semantic tokens (sidebar, bubbles, buttons, code blocks, menus…)
2. **Wallpaper** — one image across the whole window, dimmed and slightly blurred with a corner falloff so body text stays readable
3. **Stickers** — six character stickers mounted onto UI elements that **already exist**, taking up no extra space
4. **Switches** — one extra card under Settings → General: four palette modes plus separate wallpaper and sticker toggles

### Where the stickers go

| Position | When it shows |
|---|---|
| Sidebar "New session" button | Always (round avatar) |
| Home hero area | Always (empty-session screen) |
| "Add file" button | On hover / keyboard focus |
| "Good response" button | On hover |
| "Bad response" button | On hover |
| Send button | Always (replaces the native icon) |

There is also an **animated mascot**: while the current session is running she appears
at the bottom of the sidebar and tucks away when the turn ends.

### Requirements

- **DSH Desktop** — developed and verified against `0.1.7-rc.2`
- **Node.js** — for building (v24 during development)
- **Your own artwork** — see below; **this repo ships no art assets**

### ⚠️ Bring your own artwork

The repo contains **no** `assets/`, and `lib/` (the build output) is excluded too,
because the build inlines artwork as base64 into `lib/client.js` — committing it would
be committing the images. After cloning, prepare:

| File | Size | Notes |
|---|---|---|
| `assets/wallpaper.webp` | 1920×1080 | Full-window wallpaper. **Keep its hue family close to the UI base colour**, otherwise no amount of tweaking yields a coherent look |
| `assets/mascot.webp` | 384×384 | **Animated** WebP, transparent, looping. Shows bottom-left while thinking |
| `assets/sticker-0.webp` | 384×384 | Static WebP, transparent. "Good response" hover |
| `assets/sticker-1.webp` | 384×384 | Same. Home hero area |
| `assets/sticker-2.webp` | 384×384 | Same. New session / Add file hover / Send |
| `assets/sticker-3.webp` | 384×384 | Same. "Bad response" hover |
| `assets/sticker-4.webp` | 300×300 | **Optional** fifth sticker. Not mounted anywhere — it only appears in the settings gallery. If absent, the build skips it and the gallery hides it |

How indices map to positions is documented at the top of `src/art.js`; to remount or
reuse a sticker, change the index in its `sticker(<n>, ...)` call.

**Making stickers from animation**: `scripts/make_stickers_ui.py` (mid frame → white
outline → static WebP). **The outline matters** — stickers sit on buttons and a
semi-transparent sidebar, and images without a stroke bleed into the background.
Point its `SRC` constant at your own folder.

**Making the mascot**: `scripts/make_mascot.py`, used as `python make_mascot.py <side> <quality>`.

Asset specs and licensing are also covered in [`assets/README.md`](assets/README.md).

### Install

```sh
# 1. Prepare assets/ (see above), then build
node scripts/build.mjs          # -> lib/client.js

# 2. Install into the DSH profile (idempotent; backs up its config before editing)
node scripts/install.mjs

#    If DSH_HOME is elsewhere:
#    node scripts/install.mjs --dsh-home D:\dsh\home --profile desktop

# 3. Restart DSH
```

Preview without writing anything: `node scripts/install.mjs --dry-run`.

### Usage

After restarting, open **Settings → General**. A theme card appears with:

- **Palette**: Default colours / Sakura light / Starry dark / Follow system
  (choosing "Default colours" temporarily removes the theme; switch back any time)
- **Wallpaper**: separate toggle
- **Button stickers**: separate toggle (turning this off also hides the mascot)
- A gallery at the bottom showing every sticker

Selections are stored locally in `localStorage` and restored on next launch.

### Uninstall

**Temporary**: click "Default colours" in the card — palette and wallpaper are removed
immediately while your native light/dark preference is preserved.

**Permanent**: delete `$DSH_HOME/profiles/node_modules/dsh-dania-theme`, then remove the
package name from both places in `$DSH_HOME/profiles/desktop/package.json`
(`dependencies` and `dsh.profile.bundles`), and restart.

### After a DSH upgrade

The plugin lives under `<DSH_HOME>/profiles/` (the **user data area**), so upgrading DSH
itself does not touch it. But if an upgrade rebuilds profile dependencies or resets the
config, the plugin can drop out — the symptom is **the UI reverting to its native colours
and the settings card disappearing**.

```sh
node scripts/doctor.mjs     # diagnose first: shows which layer broke (read-only)
node scripts/install.mjs    # reinstall if something dropped (idempotent)
```

`doctor.mjs` checks three layers and distinguishes causes that look identical from outside:

1. Is the package present, and does it match the source?
2. Is the profile config (`dependencies` / `bundles`) intact?
3. **Did DSH change its host interfaces?** (slot names, CSS-module roles, aria-label strings, the dark-theme root attribute)

Layer 3 is the sneaky one: when an interface changes, the plugin still loads fine, throws
nothing, and simply **goes silently dead** in those spots. `install` cannot fix that —
see [`docs/TECHNICAL.md`](docs/TECHNICAL.md) for the selectors involved.

**Worth doing: run `doctor.mjs` right after every DSH upgrade.**

### Deriving your own character theme

```sh
node scripts/new-theme.mjs --slug vesna --name Vesna
```

Generates a complete new theme package in the parent directory, replacing the package
name, mount id, `localStorage` key, locale namespace, `data-*` root attributes, CSS class
prefix and mascot node id — so two theme packages never collide. Afterwards you only
touch three things: the art in `assets/`, the palette in `src/palette.js`, and the copy
in `src/client.js` (`dictionaries`).

### License

- **Code**: MIT, see [LICENSE](LICENSE)
- **Artwork**: **not covered**, and **this repo ships none**. Make sure you have the rights
  to whatever you supply — character art from games, anime or commercial illustration is
  fine for personal use, but **redistributing it will get you a DMCA**.
- Reference: [dsh-vesna-theme](https://github.com/Mahiru0427/dsh-vesna-theme) draws the same
  line (MIT code, bring your own art).
