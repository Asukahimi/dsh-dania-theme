export const STORAGE_KEY = 'dsh-dania-theme.preference.v1';
export const SOURCE_ID = 'dsh-dania-theme';

/** 配色档位；`default` 表示撤下主题配色、回到宿主原样。 */
export const MODES = ['default', 'light', 'dark', 'system'];

/**
 * 主题状态机：配色档位 + 壁纸 / 表情两个开关，落盘在本机 localStorage。
 *
 * 边界处理照抄 dsh-vesna-theme 的 controller（那边有 13 项逻辑测试盯着这几条）：
 * - 记录损坏 → 当"未启用"处理，并标记 invalid
 * - 记录版本比本版新 → 标记 newer 且**只读**，不覆盖别人写的设置
 * - localStorage 被禁掉 → 标记 unavailable，本次会话照样能用（只是不保存）
 *
 * 相对 vesna 的改动：去掉 material（液态玻璃），多了 mode 字段（它把档位交给宿主的 getTheme）。
 */
export function createController(theme, storage, overrides, artOverrides = overrides) {
  const listeners = new Set();
  let disposed = false;
  let release;
  let snapshot;
  let enabled = true;
  let mode = 'default';
  let wallpaper = true;
  let stickers = true;
  let storageState = 'saved';
  let readOnly = false;

  function read() {
    try {
      if (!storage) { storageState = 'unavailable'; return; }
      const raw = storage.getItem(STORAGE_KEY);
      if (raw === null) return;
      let data;
      try { data = JSON.parse(raw); }
      catch (e) { storageState = 'invalid'; enabled = false; return; }
      if (data === null || typeof data !== 'object' || data.version !== 1) {
        storageState = 'newer'; readOnly = true; enabled = false; return;
      }
      if (typeof data.enabled !== 'boolean') { storageState = 'invalid'; enabled = false; return; }
      enabled = data.enabled;
      mode = MODES.includes(data.mode) ? data.mode : (enabled ? 'system' : 'default');
      wallpaper = typeof data.wallpaper === 'boolean' ? data.wallpaper : true;
      stickers = typeof data.stickers === 'boolean' ? data.stickers : true;
    } catch (e) { storageState = 'unavailable'; }
  }

  function persist() {
    if (readOnly) return;
    try {
      if (!storage) throw new Error('storage unavailable');
      storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, enabled, mode, wallpaper, stickers }));
      storageState = 'saved';
    } catch (e) { storageState = 'unavailable'; }
  }

  function publish() {
    if (disposed) return;
    snapshot = Object.freeze({ enabled, mode, wallpaper, stickers, storageState });
    for (const listener of listeners) listener();
  }

  function reconcile() {
    if (release) { const old = release; release = undefined; old(); }
    if (enabled) release = theme.overrideTokens(SOURCE_ID, wallpaper ? artOverrides : overrides);
    publish();
  }

  read();
  reconcile();

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },

    /** 宿主自己切了明暗，重发一次快照让卡片跟上。 */
    syncTheme() { publish(); },

    /** 别的窗口改了同一条记录（storage 事件）：先重置成本地默认，再重读。 */
    syncStorage() {
      if (disposed) return;
      enabled = true; mode = 'default'; wallpaper = true; stickers = true;
      readOnly = false; storageState = 'saved';
      read(); reconcile();
    },

    choose(next) {
      if (disposed) return;
      if (!MODES.includes(next)) throw new Error('未知的配色模式');
      // 明暗偏好交给宿主自己持久化；宿主没这个接口时只切开关，不报错。
      if (next !== 'default' && typeof theme.setTheme === 'function') {
        try { theme.setTheme(next); } catch (e) { /* 宿主不支持就算了 */ }
      }
      mode = next;
      enabled = next !== 'default';
      persist(); reconcile();
    },

    setDecoration(name, value) {
      if (disposed) return;
      if (!['wallpaper', 'stickers'].includes(name) || typeof value !== 'boolean') {
        throw new Error('未知的装饰开关');
      }
      if (name === 'wallpaper') wallpaper = value;
      else stickers = value;
      persist(); reconcile();
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      if (release) { release(); release = undefined; }
      listeners.clear();
    },
  };
}
