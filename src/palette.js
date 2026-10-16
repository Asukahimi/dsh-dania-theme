/**
 * Dania theme palette.
 *
 * Colours extracted from the Wuthering Waves 2nd-anniversary key art:
 * deep indigo-violet ground + pink accent + pearl highlights.
 *
 * Token names mirror the official `--dsw-alias-*` contract, so this file
 * ports the contract itself rather than overriding components one by one.
 * That is why it survives app updates: alias tokens are stable, hashed
 * CSS-module class names are not.
 */
export const PALETTES = Object.freeze({
  light: Object.freeze({
    base: '#F7F4FA', surface: '#FFFFFF', raised: '#EFEAF4', elevated: '#E6DFEE', sidebar: '#F1ECF6',
    text: '#241F3D', secondary: '#4E4768', tertiary: '#6E6688', muted: '#8A82A2',
    accent: '#B94E72', accentHover: '#A03F62', accentSoft: '#F3DCE4', onAccent: '#FFFFFF',
    border: 'rgba(36,31,61,.11)', hover: '#EDE6F4', code: 'rgba(238,232,245,.74)',
    pink: '#D98BA8', gold: '#C9A96A', lilac: '#B8A8D8',
  }),
  dark: Object.freeze({
    base: '#17162B', surface: '#1F1E38', raised: '#272647', elevated: '#302E52', sidebar: '#1B1A33',
    text: '#F2EFF8', secondary: '#C4BBD6', tertiary: '#9C93B8', muted: '#9E96B8',
    accent: '#E8A0B8', accentHover: '#F2B8CC', accentSoft: '#3A2F52', onAccent: '#201F3A',
    border: 'rgba(255,255,255,.11)', hover: '#2A2848', code: 'rgba(13,12,32,.68)',
    pink: '#E8A0B8', gold: '#D6BF90', lilac: '#CFC4E5',
  }),
});

/**
 * Fold one palette into the alias-token dictionary.
 * @param p - a palette record.
 * @returns frozen token-name → value map.
 */
function tokens(p) {
  const t = {};
  const assign = (value, ...names) => names.forEach((name) => { t['--dsw-alias-' + name] = value; });

  assign(p.base, 'bg-base');
  assign(p.surface, 'bg-layer-1', 'button-floating-fill');
  assign(p.raised, 'bg-layer-2', 'bg-document-preview', 'button-elevated-fill', 'button-info-fill', 'markdown-code-block-banner');
  assign(p.elevated, 'bg-layer-3', 'bg-overlay');
  assign(p.sidebar, 'bg-module-platform');

  assign(p.text, 'label-primary', 'label-primary-bluish', 'label-document-preview', 'menu-icon');
  assign(p.secondary, 'label-secondary', 'label-caption');
  assign(p.tertiary, 'label-tertiary');
  assign(p.muted, 'label-dimmed', 'label-primary-dimmed', 'markdown-placeholder');

  assign(p.accent, 'brand-primary', 'brand-primary-invert', 'brand-primary-new-colorprimary-new-color',
    'brand-text', 'button-primary-fill', 'button-contrast-fill', 'link', 'state-business-primary');
  assign(p.accentHover, 'button-primary-hover');
  assign(p.onAccent, 'label-primary-inverted', 'label-primary-foreground');

  assign(p.border, 'border-l1', 'border-l2', 'border-l2-darkmode-thin', 'border-l3', 'border-l4', 'button-ghost-active-border');
  assign(p.hover, 'interactive-bg-hover', 'interactive-bg-hover-solid', 'button-floating-hover',
    'button-info-hover', 'button-tool-bar-hover', 'button-ghost-active-hover');
  assign(p.accentSoft, 'interactive-bg-active', 'interactive-bg-hover-accent', 'bg-multi-select',
    'button-ghost-active-fill', 'button-primary-dimmed', 'markdown-citation', 'markdown-tag',
    'markdown-code-segment-selected');

  // Code surfaces carry their own translucent fill: in wallpaper mode they must
  // read as a recessed layer, not as an opaque patch punched into the artwork.
  assign(p.code, 'markdown-code-block', 'markdown-inline-code', 'markdown-code-segment-unselected');
  assign(p.raised, 'bg-skeleton', 'button-tool-bar-fill');

  assign(p.border, 'scrollbar-bg-l1', 'scrollbar-bg-l2');
  assign(p.tertiary, 'scrollbar-hover-l1', 'scrollbar-hover-l2');

  // Private names the stylesheet reads. Error / warning / success / diff tokens
  // keep the platform's meanings on purpose and are never remapped here.
  t['--dania-pink'] = p.pink;
  t['--dania-gold'] = p.gold;
  t['--dania-lilac'] = p.lilac;
  t['--dania-on-accent'] = p.onAccent;

  t['--dsw-specific-sidebar-fill'] = p.sidebar;
  t['--dsw-specific-input-major'] = p.surface;
  t['--dsw-specific-bubble'] = p.raised;
  t['--dsw-specific-menu'] = p.elevated;
  // Menus stay opaque; a translucent menu would let chat text bleed through.
  t['--dsw-menu-backdrop-filter'] = 'none';

  return Object.freeze(t);
}

export const TOKENS = Object.freeze({ light: tokens(PALETTES.light), dark: tokens(PALETTES.dark) });

/** `{ token: { light, dark } }` — the shape ThemeRuntime.overrideTokens expects. */
export const OVERRIDES = Object.freeze(Object.fromEntries(
  Object.keys(TOKENS.light).map((name) => [name, Object.freeze({ light: TOKENS.light[name], dark: TOKENS.dark[name] })]),
));

/**
 * Wallpaper mode. The page canvas turns transparent so the artwork shows
 * through; content cards keep their fills so text never sits on bare artwork.
 */
export const ART_OVERRIDES = Object.freeze({
  ...OVERRIDES,
  '--dsw-alias-bg-base': Object.freeze({ light: 'transparent', dark: 'transparent' }),
  '--dsw-specific-sidebar-fill': Object.freeze({ light: 'transparent', dark: 'transparent' }),
  '--dsw-specific-bubble': Object.freeze({ light: 'transparent', dark: 'transparent' }),
});
