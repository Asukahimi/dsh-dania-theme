# DSH 自定义主题 · 项目

> 仓库：<https://github.com/Asukahimi/dsh-dania-theme>（public，代码 MIT，素材不入库）

给 DeepSeek Harness Desktop 做**可换角色**的界面主题。已交付第一个角色：**达妮娅**。

> 这是**项目总览**；`README.md` 是**这个包的技术文档**（结构、机制、决策、已知风险）。
> 接手先读这里，弄清"要做什么、做到哪、掉了怎么恢复"。

---

## 总目标

来自 2026-10-16 会话（`session-360205c3`）的原话：

> "不，不装3，但我的想法是**模仿他的工程，做不同角色的自定义主题**"

所以目标不是"做完达妮娅"，而是**一套能反复换角色的方案**。

## 现状

| 阶段 | 状态 |
|---|---|
| 达妮娅主题（配色 / 壁纸 / 吉祥物 / 设置卡片 / 表情挂载） | ✅ 已装，真实界面验证通过（用户回"其他都通过"） |
| 参数化生成器（换角色只改三处） | ✅ `scripts/new-theme.mjs`，已用测试包验证（零标识残留、能自行构建） |
| **升级保险**（重装 + 体检） | ✅ `scripts/install.mjs` / `scripts/doctor.mjs` |
| 第二个角色 | ⬜ 待定角色与素材 |
| 开源 | ⬜ 需先把 `assets/` 换成可分发素材 |

## 关键机制（整个插件只干四件事）

1. **换配色** → `ctx.theme.overrideTokens(id, tokens)` 覆盖 `--dsw-alias-*`
2. **铺壁纸 / 挂表情** → 注入 `<style>` + 根属性开关，图走 **Blob URL**（大图塞不进 CSS 变量）
3. **设置卡片** → `ctx.slots.register` 进 `settings.general.item`
4. **记住选择** → localStorage

---

## ⚠️ 升级保险

**风险从哪来**：插件本体在 `<DSH_HOME>/profiles/node_modules/<包名>`、配置写在该 profile 的
`package.json`（`dependencies` + `dsh.profile.bundles`）。这两处都在**用户数据区**，
官方升级 DSH 程序本身不会动它们 —— 但升级过程中如果发生 **profile 依赖重建** 或
**配置重置/迁移**，插件就会"掉"，症状是**界面回到原生配色、设置里没有那张卡片**。

> 归档会话当初评估过另外两条路 —— 直接改 `app.asar` 里的前端 dist、或往 `frontend-static`
> 塞文件 —— 都因为"**升级会覆盖**"被否掉了，所以最终选了 client plugin 这条
> "不碰程序文件"的路。原始判断记录在 `work/search-升级.md`。

### 掉了，一键恢复

```sh
node scripts/install.mjs
```

**幂等**：掉了补回来，没掉什么都不改。它会同步包文件、必要时补 profile 配置
（改前自动备份成 `package.json.bak-<时间戳>`）。

### 怀疑哪里断了，先体检

```sh
node scripts/doctor.mjs
```

它分**三层**查，并且能区分"症状相同但原因不同"的情况：

| 层 | 查什么 | 断了怎么办 |
|---|---|---|
| 1 | 包本体在不在、和源包一致不 | 跑 `install.mjs` |
| 2 | profile 的 `dependencies` / `bundles` 在不在 | 跑 `install.mjs` |
| 3 | **DSH 有没有改宿主接口**（插槽名 / CSS-module role / aria-label 文案 / 明暗根属性） | 改选择器（这层 install 修不了） |

第 3 层是**升级最容易断、也最难自己发现**的地方：接口一改，插件照样加载成功，
但那几个位置静默失效（不报错、不崩）。`doctor.mjs` 只读不写。

**建议**：每次升级完 DSH 先跑一次 `doctor.mjs`，比肉眼发现"怎么变回原样了"早得多。

### 其他恢复手段

- **回滚到未安装**：删掉 `profiles/node_modules/<包名>`，从 profile 的 `package.json`
  两处移除，重启。早期版本的手工备份在 `E:\DSH\home\profiles\desktop\`
  （`package.json.bak-20261017-041808` / `cordis.patch.yml.bak-20261017-041808`）。
- **源码永远在工作区**：`<工作区>/dsh-dania-theme`。安装副本丢了不要紧，
  `install.mjs` 会从源包重新铺一遍。

---

## 目录

| 路径 | 是什么 |
|---|---|
| `PROJECT.md` | 本文件（项目总览、保险、恢复） |
| `README.md` | 这个包的技术文档（结构、机制、决策链、已知风险） |
| `CHANGELOG.md` | 变更记录 |
| `LICENSE` | MIT（代码），**素材不在授权范围内** |
| `src/` | 源码：`palette.js` / `controller.js` / `art.js` / `client.js` / `theme.css` / `card.css` |
| `assets/` | 素材：壁纸 / 吉祥物动画 / 表情贴纸 |
| `scripts/` | 构建、冒烟、安装、体检、换角色、素材生成 |
| `work/` | 中间产物（对比图、会话提取件）——**不进安装副本** |

### scripts 一览

| 脚本 | 用途 |
|---|---|
| `build.mjs` | 构建 → `lib/client.js` |
| `smoke.mjs` | 无浏览器冒烟测试（shape test，证明接线不证明好看） |
| `install.mjs` | **装/重装到 profile（幂等）** |
| `doctor.mjs` | **三层体检（升级后跑）** |
| `new-theme.mjs` | **换角色：参数化生成新主题包** |
| `make_stickers_ui.py` | GIF → 带白边的 UI 贴纸 |
| `make_mascot.py` | GIF → 吉祥物动画 WebP |

> 任务过程中用过的一次性工具（探测 GIF 结构、解会话日志、裁 CG 头像）放在 `work/tools/`，
> 而 `work/` 不进仓库 —— 它们跟"使用者 clone 下来要做什么"无关。

---

## 版权

- **代码**：MIT（见 `LICENSE`）
- **素材**：**不在 MIT 范围内**。壁纸与表情取自《鸣潮》官方美术（库洛游戏），
  **仅限本机自用**，公开分发会吃 DMCA。
- 要开源：代码照发，`assets/` 必须换成自己的素材 —— `dsh-vesna-theme` 就是这么划的界线。
