/**
 * 参数化生成一个新的角色主题包 —— 「做不同角色」的执行入口。
 *
 * 用法：
 *   node scripts/new-theme.mjs --slug <slug> --name <显示名> [--dir <输出目录>]
 * 例：
 *   node scripts/new-theme.mjs --slug vesna --name 薇斯纳
 *     → 生成 ../dsh-vesna-theme
 *
 * 做法：把当前工程当模板复制一份，把三处标识全量替换成新角色：
 *   dania → <slug>      Dania → <Slug>      达妮娅 → <显示名>
 * 标识覆盖了包名、挂载 id、localStorage key、locale 命名空间、
 * data-* 根属性、CSS 类前缀、吉祥物节点 id —— 所以两个主题包不会互相打架。
 *
 * assets/ 是**从源包复制的占位图**，只为让新包立刻能 build；本地自用没问题，
 * 发布或开源前必须换成自己的素材（源包用的是《鸣潮》官方美术，无权分发）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const arg = (name, fallback) => {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};

const slug = arg('slug');
const name = arg('name');
if (!slug || !name) {
  console.error('用法: node scripts/new-theme.mjs --slug <slug> --name <显示名> [--dir <输出目录>]');
  process.exit(1);
}
if (!/^[a-z][a-z0-9-]*$/.test(slug)) {
  console.error('slug 只能用小写字母、数字、连字符，且以字母开头');
  process.exit(1);
}

const Title = slug.charAt(0).toUpperCase() + slug.slice(1);
const out = path.resolve(arg('dir', path.join(root, '..', 'dsh-' + slug + '-theme')));

if (fs.existsSync(out)) {
  console.error('输出目录已存在，先删掉或换一个 --dir: ' + out);
  process.exit(1);
}

// 骨架文件（不复制 README，那个按新角色重新生成）
const FILES = [
  'package.json',
  'cordis.patch.yml',
  'src/palette.js',
  'src/controller.js',
  'src/art.js',
  'src/client.js',
  'src/theme.css',
  'src/card.css',
  'scripts/build.mjs',
  'scripts/smoke.mjs',
];

const RULES = [
  [/dania/g, slug],
  [/Dania/g, Title],
  [/达妮娅/g, name],
];

let count = 0;
for (const rel of FILES) {
  const src = path.join(root, rel);
  if (!fs.existsSync(src)) { console.warn('跳过（源包没有）: ' + rel); continue; }
  const dst = path.join(out, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  let text = fs.readFileSync(src, 'utf8');
  for (const [re, to] of RULES) text = text.replace(re, to);
  fs.writeFileSync(dst, text);
  count++;
}

// 占位素材
const srcAssets = path.join(root, 'assets');
if (fs.existsSync(srcAssets)) {
  fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
  for (const f of fs.readdirSync(srcAssets)) {
    fs.copyFileSync(path.join(srcAssets, f), path.join(out, 'assets', f));
  }
}

fs.writeFileSync(path.join(out, 'README.md'), `# dsh-${slug}-theme

${name}主题 —— DSH 的明暗配色 + 全窗口壁纸 + 按钮表情 + 设置卡片。

> 由 \`dsh-dania-theme\` 的参数化脚本生成，机制照 \`dsh-vesna-theme\` 的骨架写：
> 配色走官方 \`ctx.theme.overrideTokens\`，壁纸/表情走注入样式 + 根属性开关，
> 设置卡片注册进 \`settings.general.item\`，选择存 localStorage。
>
> ⚠️ **assets/ 里现在是从源包复制来的占位图**（《鸣潮》官方美术，无权分发）。
> 本地自用可以，**发布或在开源仓库里出现之前必须全部换成自己的素材**。

## 要改的三处

| 改什么 | 在哪 |
|---|---|
| 素材：壁纸 1 张 + 吉祥物 1 张 + 表情 N 张 | \`assets/\`（\`wallpaper.webp\` / \`mascot.webp\` / \`sticker-0..N.webp\`） |
| 配色：色板与 70 个 token 映射 | \`src/palette.js\` |
| 文案：主题名、描述、表情名 | \`src/client.js\` 里的 \`dictionaries\` |

配色点位（设置卡片上那四个色块）在 \`src/client.js\` 的 \`SWATCHES\`。
表情挂载位置与索引对应关系在 \`src/art.js\` 顶部注释里。

## 构建与验证

\`\`\`sh
node scripts/build.mjs     # → lib/client.js
node scripts/smoke.mjs     # 无浏览器：token 数、effect 数、slots/locale 注册、开关与持久化
\`\`\`

smoke 是 shape test，不是渲染测试：证明接线对了，不证明好看。

## 安装（DSH Desktop）

1. 把整个包复制到 \`<DSH_HOME>/profiles/node_modules/dsh-${slug}-theme\`
2. 在 \`<DSH_HOME>/profiles/desktop/package.json\` 里：
   - \`dependencies\` 加 \`"dsh-${slug}-theme": "*"\`
   - \`dsh.profile.bundles\` 数组加 \`"dsh-${slug}-theme"\`
3. 备份上面那个 package.json **之后**再改
4. 重启 DSH（或重新加载 profile）

## 卸载 / 回滚

删掉 \`profiles/node_modules/dsh-${slug}-theme\`，从 package.json 的两处移除，重启。
`, 'utf8');

console.log(`生成 ${count} 个骨架文件 → ${out}`);
console.log('assets/ 已复制为占位图（发布前必须换掉）');
console.log('\n下一步：');
console.log('  1. 换 assets/ 的图');
console.log('  2. 改 src/palette.js 的配色');
console.log('  3. cd 新包 && node scripts/build.mjs && node scripts/smoke.mjs');
