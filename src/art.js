/**
 * 表情挂载层：把贴纸挂到界面**本来就有的元素**上——新会话按钮、主页欢迎区、
 * 添加文件入口、评价按钮。不新占任何界面空间（这是照搬 dsh-vesna-theme 的思路）。
 *
 * 选择器用 CSS-module role 匹配：只认类名里 `_role名` 这一段，不碰构建哈希，
 * 所以宿主升级重算哈希也不会失效。本机源码里这些 role 都核实过还在：
 *   sidebarCol / fishHitbox / composerSeat  → AppFrame.module.css / HeroShell.module.css
 *   aria-label「添加文件或调用指令」「有问题的回答」→ ui-conversation / ui-message-feedback 的 locales
 *
 * 贴纸是 4 张独立 WebP（不是雪碧图），所以用 contain 而不是 300%/200% 取格。
 */
function role(name) {
  return `:is([class$="_${name}"],[class*="_${name} "])`;
}

/**
 * @param stickerUrls - 4 个 blob URL，索引对应 make_stickers_ui.py 里的 PLAN：
 *   0 比耶 → 新会话按钮      1 吃甜点 → 主页欢迎区
 *   2 举道具 → 添加文件悬停  3 气鼓鼓 → 负面评价悬停
 */
export function artCss(stickerUrls) {
  const sticker = (i, size) =>
    `background-image:url("${stickerUrls[i]}");background-size:${size};` +
    'background-repeat:no-repeat;background-position:50% 28%;pointer-events:none';

  // 注意：vesna 用的是 `button${role('newSession')} ${role('newSessionContent')}`，
  // 但本机（0.1.7-rc.2）源码里**没有** newSessionContent 这个 role，所以直接挂按钮本体。
  const newBtn = `button${role('newSession')}`;
  const hello = role('fishHitbox');
  const addBtn = 'button[aria-label="添加文件或调用指令"]';
  const dislike = 'button[aria-label="有问题的回答"]';
  const like = 'button[aria-label="好的回答"]';
  // 发送按钮只认 aria-label，不叠加 role('primary')——少一个没实测过的依赖。
  const send = 'button:is([aria-label^="发送"],[aria-label^="Send"])';

  return `
/* 新会话：原生图标换成贴纸头像（圆形裁切，聚焦脸） */
html[data-dania-stickers] ${newBtn}{gap:8px;justify-content:flex-start;width:100%}
html[data-dania-stickers] ${newBtn}::before{
  content:"";width:36px;height:36px;flex:none;border-radius:50%;
  ${sticker(2, '185%')};
  background-color:var(--dsw-specific-menu);
  box-shadow:0 0 0 1px var(--dsw-alias-border-l2);
}
html[data-dania-stickers] ${newBtn}>svg{display:none}
html[data-dania-stickers] ${newBtn}{height:48px}
html[data-dania-stickers] ${role('collapsed')} ${newBtn}{width:42px;height:42px}
html[data-dania-stickers] ${role('collapsed')} ${newBtn}::before{width:36px;height:36px}

/* 主页欢迎区：Q 版「吃甜点」。
   试过放 84px 的 CG 头像（对比图见 work/avatar-final-compare.png），用户看过实际效果后仍选 Q 版；
   CG 素材保留在 assets/sticker-4.webp，只是不挂 UI。 */
html[data-dania-stickers] ${hello}{width:84px;height:84px;position:relative}
html[data-dania-stickers] ${hello} svg{display:none}
html[data-dania-stickers] ${hello}::before{content:"";position:absolute;inset:0;border-radius:50%;${sticker(1, 'contain')}}

/* 添加文件：悬停/键盘聚焦时从按钮上浮起一个贴纸 */
html[data-dania-stickers] ${addBtn}{position:relative;width:32px;height:32px}
html[data-dania-stickers] ${addBtn}::before{
  content:"";position:absolute;left:-16px;bottom:calc(100% + 8px);
  width:64px;height:64px;opacity:0;visibility:hidden;${sticker(2, 'contain')};
}
html[data-dania-stickers] ${addBtn}:not([aria-expanded="true"]):is(:hover,:focus-visible)::before{opacity:1;visibility:visible}
/* 这里原本还有一条「菜单开着时隐藏贴纸」，用的是 role('card') + role('menu')。
   实测本机 .card 在 20+ 个包里都有定义（附件卡/代码卡/审批卡/设置卡…）、.menu 也有近 10 处，
   所以那是**通用类名**，不是 DSH 特定 role，选择器会扫到一大片无关元素。
   而贴纸本来就只在按钮悬停时出现，菜单打开时鼠标通常不在按钮上，删掉它没有实际损失。 */

/* 评价按钮：负面用「气鼓鼓」，正面复用「比耶」（4 张素材里最正面的一张） */
html[data-dania-stickers] ${dislike}{position:relative;width:28px;height:28px}
html[data-dania-stickers] ${dislike}::before{
  content:"";position:absolute;left:-18px;bottom:calc(100% + 8px);
  width:64px;height:64px;opacity:0;visibility:hidden;${sticker(3, 'contain')};
}
html[data-dania-stickers] ${dislike}:is(:hover,:focus-visible)::before{opacity:1;visibility:visible}

html[data-dania-stickers] ${like}{position:relative;width:28px;height:28px}
html[data-dania-stickers] ${like}::before{
  content:"";position:absolute;left:-18px;bottom:calc(100% + 8px);
  width:64px;height:64px;opacity:0;visibility:hidden;${sticker(0, 'contain')};
}
html[data-dania-stickers] ${like}:is(:hover,:focus-visible)::before{opacity:1;visibility:visible}

/* 发送按钮：藏掉原生图标，用「举道具」占满（像把东西递出去）。
   刻意**不改按钮尺寸**——改尺寸要赌宿主内部结构，换头像只赌一层。 */
html[data-dania-stickers] ${send}{position:relative}
html[data-dania-stickers] ${send}>svg{visibility:hidden}
html[data-dania-stickers] ${send}::before{
  content:"";position:absolute;inset:0;border-radius:50%;
  ${sticker(2, 'contain')};
}
html[data-dania-stickers] ${send}:disabled{opacity:.6}

/* 降低动态效果偏好：只保留出现/消失，不做位移 */
@media (prefers-reduced-motion: no-preference) {
  html[data-dania-stickers] ${addBtn}::before,
  html[data-dania-stickers] ${dislike}::before{transition:opacity .18s ease}
}

@media (max-width:600px){
  html[data-dania-stickers] ${hello}{width:64px;height:64px}
}
`;
}
