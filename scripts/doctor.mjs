/**
 * 体检 —— **升级 DSH 之后跑它**，一次看清主题插件的哪一环断了。
 *
 * 升级后可能断在三层，症状都一样（界面回到原生配色、设置里没卡片）：
 *   1. 包本体不见了           → 跑 scripts/install.mjs
 *   2. profile 配置被重置      → 跑 scripts/install.mjs
 *   3. DSH 改了宿主接口        → 插件装上了也静默失效，得改选择器/插槽名
 * 前两层这个脚本能确认并修复；第三层它能**指出来**（这才是最费时间的那种）。
 *
 * 只读，不修改任何东西。
 *
 * 用法：
 *   node scripts/doctor.mjs
 *   node scripts/doctor.mjs --dsh-home D:\dsh\home --dsh-src D:\src\deepseek-harness
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const argv = process.argv.slice(2);
const opt = (name, def) => {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : def;
};

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const home = path.resolve(opt('dsh-home', process.env.DSH_HOME || 'E:\\DSH\\home'));
const profile = opt('profile', 'desktop');
const dshSrc = path.resolve(opt('dsh-src', 'E:\\dsh-src\\deepseek-harness'));

const pkgName = JSON.parse(fs.readFileSync(path.join(src, 'package.json'), 'utf8')).name;
const installed = path.join(home, 'profiles', 'node_modules', pkgName);
const profileJson = path.join(home, 'profiles', profile, 'package.json');

const results = [];
const add = (ok, label, note) => results.push({ ok, label, note: note || '' });

// ---- 1. 源包 --------------------------------------------------------------
const bundle = path.join(src, 'lib', 'client.js');
const bundleSize = fs.existsSync(bundle) ? fs.statSync(bundle).size : 0;
add(bundleSize > 0, '源包 lib/client.js 存在', bundleSize ? bundleSize + ' bytes' : '缺！先跑 node scripts/build.mjs');

const bundleText = bundleSize > 0 ? fs.readFileSync(bundle, 'utf8') : '';
for (const [label, needle] of [
  ['bundle 从模块表取 React', "require('react')"],
  ['bundle 注册设置卡片', 'settings.general.item'],
  ['bundle 含表情挂载属性', 'data-dania-stickers'],
]) {
  add(bundleText.includes(needle), label, '');
}

const assetsDir = path.join(src, 'assets');
const assetFiles = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir).filter((f) => f.endsWith('.webp')) : [];
add(assetFiles.length >= 6, '源包 assets 完整', assetFiles.length + ' 个 webp');

// ---- 2. 安装副本 ----------------------------------------------------------
add(fs.existsSync(installed), '包已装进 profiles/node_modules', fs.existsSync(installed) ? '' : '掉了 → 跑 scripts/install.mjs');
if (fs.existsSync(installed)) {
  const ib = path.join(installed, 'lib', 'client.js');
  const isize = fs.existsSync(ib) ? fs.statSync(ib).size : 0;
  add(isize === bundleSize, '安装副本与源包一致', isize === bundleSize ? '' : `不一致（副本 ${isize} / 源包 ${bundleSize}）→ 跑 scripts/install.mjs`);
}

// ---- 3. profile 配置 ------------------------------------------------------
if (fs.existsSync(profileJson)) {
  const cfg = JSON.parse(fs.readFileSync(profileJson, 'utf8'));
  const dep = cfg.dependencies && cfg.dependencies[pkgName] !== undefined;
  const bundles = (cfg.dsh && cfg.dsh.profile && cfg.dsh.profile.bundles) || [];
  add(dep, `profile dependencies 含 ${pkgName}`, dep ? '' : '掉了 → 跑 scripts/install.mjs');
  add(bundles.includes(pkgName), 'profile bundles 含该插件', bundles.includes(pkgName) ? '' : '掉了 → 跑 scripts/install.mjs');
} else {
  add(false, 'profile package.json 存在', profileJson + ' 找不到');
}

// ---- 4. 宿主接口（DSH 升级最可能改的就是这一层）------------------------------
const NEEDLES = [
  ['settings.general.item', '设置卡片插槽'],
  ['newSession', '新会话按钮 role'],
  ['fishHitbox', '主页欢迎区 role'],
  ['添加文件或调用指令', '添加文件按钮文案'],
  ['有问题的回答', '负面评价按钮文案'],
  ['好的回答', '正面评价按钮文案'],
  ['data-ds-dark-theme', '明暗根属性'],
];

function scanHost(root) {
  const found = new Map(NEEDLES.map(([n]) => [n, 0]));
  const exts = new Set(['.css', '.ts', '.tsx', '.json']);
  const walk = (dir) => {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (e.name === 'node_modules' || e.name === 'dist' || e.name.startsWith('.')) continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      if (!exts.has(path.extname(e.name))) continue;
      try { if (fs.statSync(p).size > 1024 * 1024) continue; } catch { continue; }
      let text;
      try { text = fs.readFileSync(p, 'utf8'); } catch { continue; }
      for (const [n] of NEEDLES) if (text.includes(n)) found.set(n, found.get(n) + 1);
    }
  };
  walk(path.join(root, 'packages', 'client'));
  return found;
}

const clientRoot = path.join(dshSrc, 'packages', 'client');
if (fs.existsSync(clientRoot)) {
  const found = scanHost(dshSrc);
  for (const [needle, label] of NEEDLES) {
    const n = found.get(needle);
    add(n > 0, `宿主还有「${label}」`, n > 0 ? n + ' 处' : '**找不到了 —— DSH 可能改了接口，对应功能会静默失效**');
  }
} else {
  add(false, '能读到 DSH 源码（用于查接口）', clientRoot + ' 不存在；跳过宿主接口检查（用 --dsh-src 指定）');
}

// ---- 报告 ------------------------------------------------------------------
console.log('DSH 主题插件体检\n');
console.log('  源包   : ' + src);
console.log('  DSH_HOME: ' + home + '   profile: ' + profile);
console.log('  DSH 源码: ' + (fs.existsSync(clientRoot) ? dshSrc : '（读不到）') + '\n');

let bad = 0;
let warn = 0;
for (const r of results) {
  if (r.ok) { console.log('  ✓ ' + r.label + (r.note ? '   ' + r.note : '')); continue; }
  if (r.note.includes('静默失效')) { console.log('  ⚠ ' + r.label + '   ' + r.note); warn++; }
  else { console.log('  ✗ ' + r.label + '   ' + r.note); bad++; }
}

console.log('');
if (bad === 0 && warn === 0) console.log('全绿：插件在位，宿主接口也还在。');
else if (bad === 0) console.log('可用，但有 ' + warn + ' 处宿主接口警告 —— 那几项功能会静默失效，需要改选择器。');
else console.log('有 ' + bad + ' 处断了：先跑 `node scripts/install.mjs`，多数情况这一条就够。');

process.exitCode = bad > 0 ? 1 : 0;
