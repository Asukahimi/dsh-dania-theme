/**
 * 构建产物的无浏览器冒烟测试。
 *
 * 覆盖四块：
 *   1. bundle 形状——lazy factory 注册成功、cordis 插件形状正确
 *   2. 模块表纪律——只取 React，别的名字一律拒绝（防止偷偷引入第二个 React 或别的插件的值）
 *   3. controller——三个开关真的驱动 overrideTokens 与根属性，并落盘 localStorage
 *   4. 接线——slots 卡片、locale 注册、吉祥物跟随 sessions.running、卸载不留残渣
 *
 * 它是 shape test，不是渲染测试：证明接线对了，不证明好看。
 */
import assert from 'node:assert/strict';

// ---- 假浏览器 --------------------------------------------------------------
let registered = null;
globalThis.window = { __ModuleLoader__: { load: (m) => { registered = m; } } };

const rootAttrs = new Set();
const bodyChildren = [];
const appended = [];
let blobSeq = 0;

const makeEl = () => ({
  id: '',
  style: {},
  dataset: {},
  _text: '',
  set textContent(v) { this._text = v; },
  get textContent() { return this._text; },
  setAttribute(k) { this[k] = true; },
  remove() {
    for (const list of [bodyChildren, appended]) {
      const i = list.indexOf(this);
      if (i >= 0) list.splice(i, 1);
    }
  },
});

globalThis.document = {
  createElement: makeEl,
  head: { appendChild: (el) => appended.push(el) },
  body: {
    appendChild: (el) => bodyChildren.push(el),
    // 设置卡片用它判断当前明暗（色块要跟着明暗走）；真实浏览器里 body 一定有这个方法
    hasAttribute: () => false,
  },
  documentElement: {
    setAttribute: (k) => rootAttrs.add(k),
    removeAttribute: (k) => rootAttrs.delete(k),
    getAttribute: (k) => (rootAttrs.has(k) ? '' : null),
  },
};

globalThis.URL.createObjectURL = () => 'blob:mock-' + (++blobSeq);
globalThis.URL.revokeObjectURL = () => {};

window.addEventListener = () => {};
window.removeEventListener = () => {};

const store = new Map();
window.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};

// 数着没清的定时器：插件卸载后不该留下任何服务重试。
const realSetTimeout = globalThis.setTimeout;
const realClearTimeout = globalThis.clearTimeout;
const pending = new Set();
globalThis.setTimeout = (fn, ms) => {
  const t = realSetTimeout(() => { pending.delete(t); fn(); }, ms);
  pending.add(t);
  return t;
};
globalThis.clearTimeout = (t) => { pending.delete(t); realClearTimeout(t); };

await import('../lib/client.js');

assert.ok(registered, 'bundle never called __ModuleLoader__.load');
assert.equal(registered.id, 'dsh-dania-theme', '模块 id 与包名不一致');

const FAKE_REACT = {
  // 尽量贴近真实 React：展开嵌套数组、丢掉 null / undefined / false
  createElement: (type, props, ...children) => ({
    type,
    props,
    children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false),
  }),
  useSyncExternalStore: (_sub, get) => get(),
};
const asked = [];
const api = registered.factory((name) => {
  asked.push(name);
  if (name === 'react') return FAKE_REACT;
  throw new Error('bundle requested an unexpected module: ' + name);
});

assert.deepEqual([...api.inject].sort(), ['locale', 'slots', 'theme'], 'inject 列表不对');
assert.equal(typeof api.apply, 'function', 'apply is not a function');

// ---- 假 sessions 服务 ------------------------------------------------------
function makeSessions() {
  const state = { running: false, subscriber: null };
  const face = {
    getSnapshot: () => ({ running: state.running }),
    subscribe(fn) { state.subscriber = fn; return () => { state.subscriber = null; }; },
  };
  return {
    state,
    service: {
      list: { getSnapshot: () => ({ current: 's1' }), subscribe: () => () => {} },
      binding: () => ({ session: face }),
    },
  };
}

/** 跑一轮 apply，拿到这一轮的 effects / controller / 注册记录。 */
function runOnce(sessionsService, withTheme) {
  const effects = [];
  const events = {};
  const injected = [];
  let slotReg = null;
  let localeReg = null;
  let tokens = null;
  let themeMode = null;
  const ctx = {
    effect(fn) { const d = fn(); effects.push(d); return () => d && d(); },
    on(name, fn) { events[name] = fn; },
    get: (name) => (name === 'sessions' ? sessionsService : undefined),
    theme: {
      overrideTokens(id, t) { tokens = { id, tokens: t }; return () => {}; },
      setTheme(m) { themeMode = m; },
    },
    slots: {
      inject(name, fn) { injected.push(name); fn(); },
      register(options, component) { slotReg = { options, component }; return () => {}; },
    },
    locale: { register(ns, dict) { localeReg = { ns, dict }; return () => {}; } },
  };
  api.apply(ctx);
  return {
    effects, events, injected, slotReg, localeReg, ctx,
    get tokens() { return tokens; },
    get themeMode() { return themeMode; },
    controller: slotReg.options.inject().controller,
    cleanup() { effects.forEach((d) => d && d()); },
  };
}

// ---- 第一轮：服务和会话都就绪 ------------------------------------------------
const first = runOnce(makeSessions().service);

assert.deepEqual(asked, ['react'], '除了 react 不该向模块表要任何东西');
assert.equal(first.effects.length, 7, `expected 7 disposal handles, got ${first.effects.length}`);

assert.ok(first.tokens, 'apply never called theme.overrideTokens');
assert.equal(first.tokens.id, 'dsh-dania-theme', 'override layer id changed');
const tokenCount = Object.keys(first.tokens.tokens).length;
assert.ok(tokenCount > 60, `token set looks too small: ${tokenCount}`);
assert.equal(first.tokens.tokens['--dsw-alias-bg-base'].dark, 'transparent', 'canvas not cleared for wallpaper mode');
assert.ok(first.tokens.tokens['--dsw-specific-menu'].dark, '菜单底色缺失 — 正文会透进菜单');

assert.equal(appended.length, 2, '样式表不是恰好两张');
assert.ok(appended[0].textContent.includes('blob:mock-'), '壁纸占位符没被替换');
assert.ok(appended[0].textContent.includes('linear-gradient'), '暗角缺失');
assert.ok(appended[0].textContent.includes('#dania-mascot'), '吉祥物样式没进样式表');
assert.ok(appended[0].textContent.includes('.dania-theme-card'), '设置卡片样式没进样式表');
assert.ok(appended[1].textContent.includes('data-dania-stickers'), '表情挂载样式没生成');
assert.ok(appended[1].textContent.includes('newSession'), '新会话位置缺失');
// 中文 aria-label 选择器：bundle 源码里是 \uXXXX 转义，但**运行时**必须还原成中文字符串，
// 否则这几个挂载点会静默失效（构建产物里肉眼搜中文是搜不到的，所以只能在这里钉住）
assert.ok(appended[1].textContent.includes('添加文件或调用指令'), '中文 aria-label 选择器丢了');
assert.ok(appended[1].textContent.includes('有问题的回答'), '负面评价选择器丢了');
assert.ok(appended[1].textContent.includes('好的回答'), '正面评价选择器丢了');
assert.ok(appended[1].textContent.includes('发送'), '发送按钮选择器丢了');
assert.ok(appended[1].textContent.includes('fishHitbox'), '欢迎区 role 丢了');

assert.ok(rootAttrs.has('data-dania-art'), '壁纸层开关没打开');
assert.ok(rootAttrs.has('data-dania-stickers'), '表情层开关没打开');
assert.ok(!rootAttrs.has('data-dania-thinking'), '空闲会话不该显示吉祥物');

assert.equal(bodyChildren.length, 1, '吉祥物节点没挂上');
assert.equal(bodyChildren[0].id, 'dania-mascot', '吉祥物节点 id 不对');
assert.ok(bodyChildren[0].style.backgroundImage.includes('blob:mock'), '吉祥物图片没挂上');

assert.deepEqual(first.injected, ['settings.general.item'], '插槽注入位置不对');
assert.ok(first.slotReg, 'ctx.slots.register 没被调用');
assert.equal(first.slotReg.options.id, 'dania-theme', '卡片 id 不对');
assert.equal(first.slotReg.options.locale, 'settings.dania', '卡片 locale 命名空间不对');
assert.equal(typeof first.slotReg.component, 'function', '卡片不是组件');
assert.ok(first.localeReg, 'ctx.locale.register 没被调用');
assert.equal(first.localeReg.ns, 'settings.dania', '语言包命名空间不对');
assert.ok(first.localeReg.dict.zh && first.localeReg.dict.en, '语言包缺语言');

// 卡片组件本身要能渲染出来（用假 React），否则等于注册了一个会炸的行
const tree = first.slotReg.component({ controller: first.controller, t: (k) => k });
assert.equal(tree.type, 'section', '卡片根节点不对');
assert.ok(JSON.stringify(tree).includes('dania-theme-card'), '卡片缺 class');

// 色块必须从 palette.js 推导（不能写死颜色），否则做第二个角色时会和配色对不上
const swatchRow = tree.children.find((c) => c && c.props && c.props.className === 'dania-theme-swatches');
assert.ok(swatchRow, '卡片里没有色块行');
assert.equal(swatchRow.children.length, 4, '色块数量不对');
for (const c of swatchRow.children) {
  const bg = c.props.style.background;
  assert.ok(typeof bg === 'string' && bg.length > 3, '色块背景是空的 —— 没从 PALETTES 取到值');
}
for (const k of ['swBase', 'swAccent', 'swText', 'swPink']) {
  assert.ok(first.localeReg.dict.zh[k] && first.localeReg.dict.en[k], '缺色块标签 ' + k);
}

// controller：开关真的驱动 root 属性与 token 层
const ctl = first.controller;
assert.equal(ctl.getSnapshot().enabled, true, '默认应当启用');
assert.equal(ctl.getSnapshot().mode, 'default', '默认档位应当是 default');

ctl.choose('dark');
assert.equal(first.themeMode, 'dark', 'choose 没调 theme.setTheme');
assert.equal(ctl.getSnapshot().mode, 'dark', '档位没更新');
assert.ok(rootAttrs.has('data-dania-art'), '切到深色后壁纸应当还在');

ctl.setDecoration('wallpaper', false);
assert.ok(!rootAttrs.has('data-dania-art'), '关掉壁纸后属性没撤');
assert.ok(rootAttrs.has('data-dania-stickers'), '关壁纸不该影响表情');

ctl.setDecoration('wallpaper', true);
assert.ok(rootAttrs.has('data-dania-art'), '开回壁纸后属性没恢复');

ctl.setDecoration('stickers', false);
assert.ok(!rootAttrs.has('data-dania-stickers'), '关掉表情后属性没撤');

ctl.choose('default');
assert.equal(ctl.getSnapshot().enabled, false, 'default 档应当等于撤下主题');
assert.ok(!rootAttrs.has('data-dania-art'), '撤下主题后壁纸属性必须清掉');

const saved = JSON.parse(store.get('dsh-dania-theme.preference.v1'));
assert.equal(saved.version, 1, '持久化版本不对');
assert.equal(saved.enabled, false, '持久化没跟上 enabled');
assert.equal(saved.stickers, false, '持久化没跟上 stickers');

// 会话开跑 → 吉祥物（表情开关这时是关的，所以不该出现）
const st = makeSessions();
first.effects.forEach((d) => d && d());          // 先卸掉这一轮，用干净的一轮测吉祥物
appended.length = 0; bodyChildren.length = 0; rootAttrs.clear(); store.clear();
const second = runOnce(st.service);
st.state.running = true;
st.state.subscriber();
assert.ok(rootAttrs.has('data-dania-thinking'), '会话在跑时吉祥物应当出现');
second.controller.setDecoration('stickers', false);
assert.ok(!rootAttrs.has('data-dania-thinking'), '关掉表情后吉祥物应当立刻收起');
second.controller.setDecoration('stickers', true);
assert.ok(rootAttrs.has('data-dania-thinking'), '开回表情后吉祥物应当回来');
st.state.running = false;
st.state.subscriber();
assert.ok(!rootAttrs.has('data-dania-thinking'), '回合结束后吉祥物该收起');

assert.equal(typeof second.events['theme/change'], 'function', '没订阅 theme/change');
second.events['theme/change']();

second.cleanup();
assert.equal(bodyChildren.length, 0, '卸载后吉祥物节点还在');
assert.equal(appended.length, 0, '卸载后样式表还在');
assert.equal(rootAttrs.size, 0, '卸载后还有根属性没清: ' + [...rootAttrs].join(','));
assert.equal(pending.size, 0, '卸载后还有没清掉的定时器');

// ---- 第二轮：坏记录 / 新版本记录 / 没有 localStorage / 服务晚到 -------------------
const SVC = makeSessions().service;

store.set('dsh-dania-theme.preference.v1', '{oops');
{
  const r = runOnce(SVC);
  assert.equal(r.controller.getSnapshot().enabled, false, '坏记录应当回落到未启用');
  assert.equal(r.controller.getSnapshot().storageState, 'invalid', '坏记录应当报 invalid');
  r.cleanup();
}

store.set('dsh-dania-theme.preference.v1', JSON.stringify({ version: 99, enabled: true }));
{
  const r = runOnce(SVC);
  assert.equal(r.controller.getSnapshot().storageState, 'newer', '新版本记录应当报 newer');
  r.controller.choose('dark');
  assert.equal(JSON.parse(store.get('dsh-dania-theme.preference.v1')).version, 99,
    '只读状态不该覆盖新版本记录');
  r.cleanup();
}
store.clear();

{
  const realLs = window.localStorage;
  delete window.localStorage;
  const r = runOnce(SVC);
  assert.equal(r.controller.getSnapshot().storageState, 'unavailable', '拿不到 localStorage 应当报 unavailable');
  r.controller.choose('dark');
  assert.equal(r.controller.getSnapshot().enabled, true, '没有 localStorage 时开关仍应可用');
  r.cleanup();
  window.localStorage = realLs;
}

{
  // sessions 服务晚于 apply() 就绪 → 安排重试，卸载必须清掉
  const r = runOnce(undefined);
  assert.ok(pending.size > 0, '服务不可用时应该安排重试');
  assert.ok(!rootAttrs.has('data-dania-thinking'), '服务不可用时不该显示吉祥物');
  r.cleanup();
  assert.equal(pending.size, 0, '卸载后重试定时器没清掉');
  assert.equal(bodyChildren.length, 0, '卸载后吉祥物节点还在');
}

console.log('OK  tokens: ' + tokenCount + '  effects: 7  slots/locale 注册、三个开关、持久化、'
  + '坏记录/新版本/无存储/服务晚到 均通过');
