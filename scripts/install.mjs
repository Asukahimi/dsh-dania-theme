/**
 * 把主题插件安装（或重装）进 DSH Desktop 的 profile —— **升级后的保险之一**。
 *
 * 背景：插件本体在 `<DSH_HOME>/profiles/node_modules/<包名>`，配置写在该 profile 的
 * `package.json`（`dependencies` + `dsh.profile.bundles`）。这两处都在**用户数据区**，
 * 官方升级 DSH 程序本身不会动它们 —— 但升级过程中如果发生 profile 依赖重建、
 * 或配置被重置/迁移，插件就会"掉"，表现为界面回到原生配色、设置里没有卡片。
 *
 * 这个脚本**幂等**：掉了跑一遍就回来；没掉跑一遍什么都不改。比翻记录手抄命令可靠。
 *
 * 用法：
 *   node scripts/install.mjs                          # 默认 DSH_HOME = E:\DSH\home
 *   node scripts/install.mjs --dsh-home D:\dsh\home --profile desktop
 *   node scripts/install.mjs --dry-run                # 只报告会做什么，不写盘
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const argv = process.argv.slice(2);
const opt = (name, def) => {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : def;
};
const flag = (name) => argv.includes('--' + name);

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const home = path.resolve(opt('dsh-home', process.env.DSH_HOME || 'E:\\DSH\\home'));
const profile = opt('profile', 'desktop');
const dryRun = flag('dry-run');

const pkgName = JSON.parse(fs.readFileSync(path.join(src, 'package.json'), 'utf8')).name;
const dst = path.join(home, 'profiles', 'node_modules', pkgName);
const profileJson = path.join(home, 'profiles', profile, 'package.json');

const log = [];
const say = (s) => { console.log(s); log.push(s); };
const fail = (s) => { console.error('✗ ' + s); process.exitCode = 1; };

say(`源包   : ${src}`);
say(`目标   : ${dst}`);
say(`profile: ${profileJson}${dryRun ? '   [dry-run]' : ''}\n`);

// 1) DSH_HOME 得是个真的 DSH 安装
const profilesDir = path.join(home, 'profiles');
if (!fs.existsSync(profilesDir)) {
  fail(`找不到 ${profilesDir} —— DSH_HOME 不对？用 --dsh-home 指定。`);
  process.exit(1);
}
if (!fs.existsSync(profileJson)) {
  fail(`找不到 profile 的 package.json: ${profileJson} —— profile 名不对？用 --profile 指定。`);
  process.exit(1);
}

// 2) 复制包本体（排除中间产物）
const SKIP = new Set(['work', 'node_modules', '.git']);
let copied = 0;
function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const a = path.join(from, entry.name);
    const b = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(a, b);
    else {
      const same = fs.existsSync(b) && fs.statSync(b).size === fs.statSync(a).size;
      if (!same) {
        if (!dryRun) fs.copyFileSync(a, b);
        copied++;
      }
    }
  }
}
copyDir(src, dst);
say(`包文件: ${copied === 0 ? '已是最新，无需复制' : `复制/更新了 ${copied} 个文件`}`);

// 3) 修 profile 配置（dependencies + bundles）
const before = JSON.parse(fs.readFileSync(profileJson, 'utf8'));
const after = JSON.parse(JSON.stringify(before));
after.dependencies = after.dependencies || {};
const depOk = after.dependencies[pkgName] !== undefined;
if (!depOk) after.dependencies[pkgName] = '*';

after.dsh = after.dsh || {};
after.dsh.profile = after.dsh.profile || {};
const bundles = Array.isArray(after.dsh.profile.bundles) ? after.dsh.profile.bundles : [];
const bundleOk = bundles.includes(pkgName);
if (!bundleOk) bundles.push(pkgName);
after.dsh.profile.bundles = bundles;

say(`dependencies.${pkgName}: ${depOk ? '已在' : '已补上'}`);
say(`dsh.profile.bundles    : ${bundleOk ? '已在' : '已补上'}`);

if (!depOk || !bundleOk) {
  if (!dryRun) {
    // 改之前先备份，任何时候都能退回
    const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
    const bak = profileJson + '.bak-' + stamp;
    fs.copyFileSync(profileJson, bak);
    fs.writeFileSync(profileJson, JSON.stringify(after, null, 2) + '\n', 'utf8');
    say(`配置已写入（备份: ${path.basename(bak)}）`);
  } else {
    say('（dry-run：配置未写入）');
  }
} else {
  say('配置无需改动');
}

say('\n完成。' + (dryRun ? '' : '若界面没变化，重启一次 DSH。'));
