import { PALETTES, OVERRIDES, ART_OVERRIDES } from './palette.js';
import { createController, STORAGE_KEY, SOURCE_ID } from './controller.js';
import { artCss } from './art.js';

/** 需要的宿主服务：配色 / 插槽 / 语言包。 */
export const inject = ['theme', 'slots', 'locale'];

/** 根属性：每一层一个开关，CSS 全靠它们切。 */
const ART_ATTR = 'data-dania-art';
const STICKERS_ATTR = 'data-dania-stickers';
const THINKING_ATTR = 'data-dania-thinking';

/** 服务晚于 apply() 就绪时的重试间隔。 */
const SERVICE_RETRY_MS = 120;

/**
 * 设置卡片上那排色块要展示哪几个槽位。
 *
 * 这里只列**槽位名**，颜色在渲染时从 `PALETTES[当前明暗]` 取 —— 换配色、
 * 或做第二个角色时改 `palette.js` 就行，色块会自动跟上，不用再动这个文件。
 */
const SWATCH_KEYS = ['base', 'accent', 'text', 'pink'];

export const dictionaries = {
  zh: {
    title: '达妮娅主题',
    description: '深蓝紫星空打底、粉色点缀。壁纸与表情取自《鸣潮》达妮娅官方美术，仅供本机自用。',
    palette: '主题配色',
    default: '默认配色',
    light: '粉樱浅色',
    dark: '星夜深色',
    system: '跟随系统',
    wallpaper: '全窗口壁纸',
    stickers: '日常按钮表情',
    artNote: '表情挂在新会话、主页欢迎区、添加文件入口和评价按钮上；功能文字与事件保持原样。',
    activeDefault: '已恢复默认配色',
    activeLight: '当前为浅色',
    activeDark: '当前为深色',
    activeSystem: '跟随系统',
    saved: '选择已保存',
    unavailable: '当前选择仅在本次打开期间生效，无法保存到本机。',
    newer: '已有较新版本的设置，本版不会覆盖；当前切换仅临时生效。',
    invalid: '保存的设置无法识别，已恢复默认；重新选择即可保存。',
    s0: '比耶',
    s1: '吃甜点',
    s2: '举道具',
    s3: '气鼓鼓',
    s4: 'CG 头像',
    swBase: '底色',
    swAccent: '主色',
    swText: '文字',
    swPink: '点缀',
  },
  en: {
    title: 'Dania theme',
    description: 'Indigo-violet ground with pink accents. Artwork from Wuthering Waves official material, for local use only.',
    palette: 'Palette',
    default: 'Default colors',
    light: 'Sakura light',
    dark: 'Starry dark',
    system: 'Follow system',
    wallpaper: 'Full-window wallpaper',
    stickers: 'Chibi button stickers',
    artNote: 'Stickers sit on New session, the hero area, the attach button and the feedback button. Labels and events are untouched.',
    activeDefault: 'Default colors restored',
    activeLight: 'Light appearance',
    activeDark: 'Dark appearance',
    activeSystem: 'Following the system',
    saved: 'Selection saved',
    unavailable: 'This selection lasts for this window only. Local saving is unavailable.',
    newer: 'Newer settings were found and will be preserved. Changes are temporary.',
    invalid: 'Saved settings were not recognized. Choose an appearance to save again.',
    s0: 'Peace',
    s1: 'Snack',
    s2: 'Tool',
    s3: 'Pout',
    s4: 'CG portrait',
    swBase: 'Ground',
    swAccent: 'Accent',
    swText: 'Text',
    swPink: 'Highlight',
  },
};

/** data URI → blob URL。大图不能塞进 CSS 自定义属性，必须走 blob。 */
function toBlobUrl(dataUri) {
  const bytes = Uint8Array.from(atob(dataUri.split(',')[1]), (ch) => ch.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }));
}

/**
 * 设置页「通用」分区里那张卡片。
 * React 由宿主模块表提供（build 时 `require('react')`），不额外打包一份。
 */
export function makeCard(React, assets) {
  const h = React.createElement;
  return function DaniaCard({ controller, t }) {
    const state = React.useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
    const sticker = (i) => h('span', {
      key: 's' + i,
      className: 'dania-sticker',
      'aria-hidden': true,
      style: { backgroundImage: 'url("' + assets.individual[i] + '")' },
    });
    const modeSticker = { default: 3, light: 1, dark: 1, system: 1 };
    const activeKey = state.enabled
      ? 'active' + state.mode.charAt(0).toUpperCase() + state.mode.slice(1)
      : 'activeDefault';
    // 色块取当前明暗那一套。宿主切明暗会走 theme/change → 快照更新 → 这里重渲染。
    const scheme = (typeof document !== 'undefined' && document.body &&
      document.body.hasAttribute('data-ds-dark-theme')) ? 'dark' : 'light';
    const colors = PALETTES[scheme];

    return h('section', { className: 'dania-theme-card', 'aria-label': t('title') },
      state.enabled && state.wallpaper
        ? h('div', { className: 'dania-wallpaper-preview', 'aria-hidden': true },
            h('img', { src: assets.wallpaper, alt: '', decoding: 'async' }))
        : null,
      h('div', { className: 'dania-theme-heading' },
        state.enabled && state.stickers
          ? sticker(1)
          : h('span', { className: 'dania-theme-mark', 'aria-hidden': true }, '✦'),
        h('h3', null, t('title'))),
      h('p', { className: 'dania-theme-description' }, t('description')),
      h('div', { className: 'dania-theme-options', role: 'group', 'aria-label': t('palette') },
        ['default', 'light', 'dark', 'system'].map((m) => h('button', {
          key: m,
          type: 'button',
          'aria-pressed': state.mode === m,
          onClick: () => controller.choose(m),
        }, state.enabled && state.stickers ? sticker(modeSticker[m]) : null, t(m)))),
      h('div', { className: 'dania-theme-swatches', 'aria-label': t('palette') },
        SWATCH_KEYS.map((key) => h('span', {
          key,
          className: 'dania-theme-swatch',
          style: { background: colors[key] },
          title: t('sw' + key),
          'aria-label': t('sw' + key),
          role: 'img',
        }))),
      h('div', { className: 'dania-decoration-options' },
        ['wallpaper', 'stickers'].map((name) => h('label', { key: name },
          h('input', {
            type: 'checkbox',
            checked: state[name],
            disabled: !state.enabled,
            onChange: (event) => controller.setDecoration(name, event.target.checked),
          }),
          t(name)))),
      h('p', { className: 'dania-theme-description' }, t('artNote')),
      state.enabled && state.stickers
        ? h('div', { className: 'dania-sticker-gallery', 'aria-label': t('stickers') },
            // 按实际打包进来的张数渲染：第 5 张是可选的，没有就不画
            Array.from({ length: assets.individual.length }, (_, i) => i).map((i) =>
              h('div', { key: i, title: t('s' + i) },
                sticker(i), h('span', null, t('s' + i)))))
        : null,
      h('p', { className: 'dania-theme-status', role: 'status', 'aria-live': 'polite' },
        t(activeKey), ' · ', t(state.storageState)),
    );
  };
}

/**
 * 浏览器半边。七个 effect，全部随插件 fiber 一起销毁。
 *
 * 分层：controller（状态 + 持久化）→ 根属性 → 各自一段 CSS。
 * 配色走官方 token 接口；壁纸 / 表情 / 吉祥物走注入样式 + 属性开关。
 *
 * @param ctx - 客户端根 context。
 * @param React - 宿主模块表里的 React（设置卡片要用）。
 * @param css - 构建时内联的 theme.css（含 __WALLPAPER__ 占位符）。
 * @param assets - 构建时内联的图：wallpaper / mascot / individual[4]。
 */
export function applyClient(ctx, React, css, assets) {
  let controller;

  // 1) 状态机：配色覆盖 + 三个开关 + localStorage
  ctx.effect(() => {
    let storage;
    try { storage = window.localStorage; } catch (e) { storage = undefined; }
    controller = createController(ctx.theme, storage, OVERRIDES, ART_OVERRIDES);
    return () => controller.dispose();
  });

  // 2) 宿主切了明暗 → 重发快照
  ctx.on('theme/change', () => controller.syncTheme());

  // 3) 别的窗口改了同一份记录
  ctx.effect(() => {
    const onStorage = (event) => {
      if (event && (event.key === STORAGE_KEY || event.key === null)) controller.syncStorage();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  });

  // 4) 静态样式：壁纸、暗角、吉祥物的摆放
  ctx.effect(() => {
    const url = toBlobUrl(assets.wallpaper);
    const style = document.createElement('style');
    style.dataset.plugin = SOURCE_ID;
    style.textContent = css.replace(/__WALLPAPER__/g, url);
    document.head.appendChild(style);
    return () => {
      style.remove();
      URL.revokeObjectURL(url);
    };
  });

  // 5) 表情挂载样式：4 张独立贴纸各一个 blob URL
  ctx.effect(() => {
    const urls = assets.individual.map(toBlobUrl);
    const style = document.createElement('style');
    style.dataset.plugin = SOURCE_ID + '-art';
    style.textContent = artCss(urls);
    document.head.appendChild(style);
    return () => {
      style.remove();
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  });

  // 6) 状态 → 根属性。CSS 层只看属性、不看 JS，这里保持唯一写入口。
  ctx.effect(() => {
    const root = document.documentElement;
    const prevArt = root.getAttribute(ART_ATTR);
    const prevStickers = root.getAttribute(STICKERS_ATTR);
    const sync = () => {
      const s = controller.getSnapshot();
      if (s.enabled && s.wallpaper) root.setAttribute(ART_ATTR, '');
      else root.removeAttribute(ART_ATTR);
      if (s.enabled && s.stickers) root.setAttribute(STICKERS_ATTR, '');
      else root.removeAttribute(STICKERS_ATTR);
    };
    sync();
    const off = controller.subscribe(sync);
    return () => {
      off();
      if (prevArt === null) root.removeAttribute(ART_ATTR); else root.setAttribute(ART_ATTR, prevArt);
      if (prevStickers === null) root.removeAttribute(STICKERS_ATTR); else root.setAttribute(STICKERS_ATTR, prevStickers);
    };
  });

  /*
   * 7) 吉祥物层：当前会话在跑的时候她才出现，其余时间完全不在场。
   *
   * 三个决定，都有理由：
   * 1. 用真实 DOM 节点，不用第三个伪元素——`body::before`/`::after` 已被壁纸和暗角占满。
   * 2. **跟随 running 的当前值，不做边沿检测**：这层表达的是"现在在跑"，
   *    切进一个正在跑的会话就该显示。（dsh-task-toast 用边沿是因为它要"播报一次"。）
   * 3. 只看快照，**不订阅瀑布远程事件**：那条路在 DSH Desktop 上一个事件都收不到，
   *    而且订阅瀑布必须 `return next()`，写错会把 agent 卡在"永远等你授权"。
   */
  ctx.effect(() => {
    const url = toBlobUrl(assets.mascot);

    const node = document.createElement('div');
    node.id = 'dania-mascot';
    node.setAttribute('aria-hidden', 'true');
    node.style.backgroundImage = 'url("' + url + '")';
    document.body.appendChild(node);
    // 不再设 data-dania-mascot：那个属性当初是"这一层挂上了"的标记，
    // 但 CSS 里没人消费它（吉祥物靠 #dania-mascot 和 data-dania-thinking 就够），是死属性。

    let disposed = false;
    let retryTimer = null;
    let unsubList = null;
    let unsubSession = null;
    let watchedId = null;
    let lastRunning = null;
    let thinking = false;

    const sessionsOf = () => {
      try { return ctx.get('sessions'); } catch (e) { return undefined; }
    };

    // 权威的 running 位。读不到时返回 null —— null 是"还没就绪"，不是 false。
    const runningOf = (face) => {
      try {
        const snap = face.getSnapshot();
        if (snap === null || typeof snap !== 'object') return null;
        return typeof snap.running === 'boolean' ? snap.running : null;
      } catch (e) { return null; }
    };

    // 显隐同时受"在跑"和"表情开关"两个条件约束。
    const paint = () => {
      let on = false;
      try {
        const s = controller.getSnapshot();
        on = thinking && s.enabled && s.stickers;
      } catch (e) { on = false; }
      if (on) document.documentElement.setAttribute(THINKING_ATTR, '');
      else document.documentElement.removeAttribute(THINKING_ATTR);
    };

    const detachSession = () => {
      if (typeof unsubSession === 'function') {
        try { unsubSession(); } catch (e) { /* 忽略 */ }
      }
      unsubSession = null;
      watchedId = null;
      lastRunning = null;
    };

    function bind() {
      if (disposed) return;
      if (retryTimer !== null) { clearTimeout(retryTimer); retryTimer = null; }

      const sessions = sessionsOf();
      if (sessions === undefined || sessions === null) {
        // web boot 并发挂载所有插件行，服务晚到是正常的：重试，不要放弃。
        retryTimer = setTimeout(bind, SERVICE_RETRY_MS);
        return;
      }

      if (unsubList === null && sessions.list && typeof sessions.list.subscribe === 'function') {
        try {
          const u = sessions.list.subscribe(bind);
          unsubList = typeof u === 'function' ? u : null;
        } catch (e) { unsubList = null; }
      }

      let id;
      try {
        const snap = sessions.list.getSnapshot();
        id = (snap === null || typeof snap !== 'object') ? undefined : snap.current;
      } catch (e) { return; }

      if (id === undefined || id === null) { detachSession(); thinking = false; paint(); return; }
      if (id === watchedId && unsubSession !== null) return;

      detachSession();
      let face = null;
      try {
        const binding = sessions.binding(id);
        if (binding !== undefined && binding !== null) face = binding.session;
      } catch (e) { face = null; }
      if (face === null || typeof face.subscribe !== 'function' || typeof face.getSnapshot !== 'function') {
        retryTimer = setTimeout(bind, SERVICE_RETRY_MS);
        return;
      }

      watchedId = id;
      // 首个可读值直接当状态用（不是基线）：切进一个已经在跑的会话，她就该出现。
      lastRunning = runningOf(face);
      thinking = lastRunning === true;
      paint();

      let u = null;
      try {
        u = face.subscribe(() => {
          const next = runningOf(face);
          if (next === null || next === lastRunning) return;
          lastRunning = next;
          thinking = next;
          paint();
        });
      } catch (e) { u = null; }
      unsubSession = typeof u === 'function' ? u : null;
      if (unsubSession === null) watchedId = null;
    }

    bind();
    const offController = controller.subscribe(paint);

    return () => {
      disposed = true;
      if (retryTimer !== null) { clearTimeout(retryTimer); retryTimer = null; }
      offController();
      detachSession();
      if (typeof unsubList === 'function') {
        try { unsubList(); } catch (e) { /* 忽略 */ }
      }
      unsubList = null;
      node.remove();
      URL.revokeObjectURL(url);
      document.documentElement.removeAttribute(THINKING_ATTR);
    };
  });

  // 8) 语言包 + 设置卡片
  ctx.effect(() => ctx.locale.register('settings.dania', dictionaries));
  ctx.slots.inject('settings.general.item', () => ctx.slots.register({
    name: 'settings.general.item',
    id: 'dania-theme',
    order: 13,
    locale: 'settings.dania',
    inject: () => ({ controller }),
  }, makeCard(React, assets)));
}

export { OVERRIDES };
