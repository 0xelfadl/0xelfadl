// Shared colours, fonts and SVG helpers.
//
// GitHub serves README images with a strict Content-Security-Policy, so an SVG
// cannot reliably load web fonts or embedded images. To stay safe, the pixel
// font (Jersey 10) is converted to plain <path> outlines at build time, and the
// avatar is drawn as pixel <rect>s. Body text uses system fonts, which always work.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const loadFont = (file) => {
  const buf = fs.readFileSync(path.join(here, '../../fonts', file));
  return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));
};
const jersey = loadFont('Jersey10.woff');
const FONTS = { regular: jersey, bold: jersey }; // single weight; `bold` kept so you can drop in a bold font

// ------------------------------------------------------------------ themes
// "soft": low-contrast, warm-leaning dark palette that is easy on the eyes (default).
// "github": GitHub's own dark colours, higher contrast.

const THEMES = {
  soft: {
    card: '#1e1e2e', border: '#313244',
    text: '#cdd6f4', body: '#bac2de', muted: '#9399b2',
    green: '#a6e3a1', greenBright: '#b9ecb4',
    levels: { NONE: '#282a3a', FIRST_QUARTILE: '#344b3c', SECOND_QUARTILE: '#4b7556', THIRD_QUARTILE: '#73a87a', FOURTH_QUARTILE: '#a6e3a1' },
    soften: 0.22, // how much language / accent colours are blended toward the background
    identicons: [
      ['#89b4fa', '#283352'], ['#74c7ec', '#223b4a'], ['#f9e2af', '#4a4330'], ['#a6e3a1', '#2b4430'],
      ['#cba6f7', '#3a2f52'], ['#f38ba8', '#4a2a36'], ['#94e2d5', '#24433f'], ['#fab387', '#4c3527'],
    ],
    banner: {
      wall: '#262839', wallStripe: '#2b2d40', baseboard: '#34303f',
      floor: '#5b4637', floorAlt: '#544132', floorLine: '#47372b',
      wood: '#7a5c45', woodLight: '#8e6c52', woodDark: '#5f4736',
      sky: '#8ec5ec', skyLight: '#a8d3f0', frame: '#181825', sun: '#f9e2af', sunEdge: '#f2cd8c', cloud: '#eef3fb',
      cream: '#ede4cd', creamShade: '#dcd1b6', ink: '#2a2b3c', tick: '#b3a98f', pin: '#e0787a',
      metal: '#3a3d52', metalLight: '#4a4d63', screen: '#181825', led: '#a6e3a1',
      term: '#a6e3a1', termWhite: '#cdd6f4',
      cat: '#f2aa7e', catDark: '#d48b62', catLight: '#f7c3a2', catPink: '#f0a8a6', zzz: '#9399b2',
      leaf: '#9fd49a', leafDark: '#6c9e6f', pot: '#b07158', potRim: '#c4836a',
      lamp: '#f9e2af', lampDark: '#e2c792', mug: '#d9dcec', coffee: '#6b4d3c', steam: '#bac2de', tyre: '#181825',
    },
  },
  github: {
    card: '#161b22', border: '#30363d',
    text: '#e6edf3', body: '#c9d1d9', muted: '#8b949e',
    green: '#3fb950', greenBright: '#56d364',
    levels: { NONE: '#1c2129', FIRST_QUARTILE: '#0e4429', SECOND_QUARTILE: '#006d32', THIRD_QUARTILE: '#26a641', FOURTH_QUARTILE: '#39d353' },
    soften: 0,
    identicons: [
      ['#3f86d4', '#1b3150'], ['#5a9fe0', '#1d2f45'], ['#f2d24b', '#6a5f1f'], ['#3fb950', '#173a22'],
      ['#b083f0', '#2f2450'], ['#ff7b72', '#4a1f1f'], ['#39c5cf', '#123c40'],
    ],
    banner: {
      wall: '#1b1f2e', wallStripe: '#20253a', baseboard: '#2a2234',
      floor: '#4a3324', floorAlt: '#432e20', floorLine: '#36251a',
      wood: '#6b4a33', woodLight: '#82593c', woodDark: '#4e3524',
      sky: '#6ec1f7', skyLight: '#8fd0fa', frame: '#0e111b', sun: '#f8d74a', sunEdge: '#f1b93a', cloud: '#ffffff',
      cream: '#f3ead3', creamShade: '#ddd2b6', ink: '#1b1b1f', tick: '#b5ab92', pin: '#c0392b',
      metal: '#2b3142', metalLight: '#3b4259', screen: '#0a0e14', led: '#56d364',
      term: '#56d364', termWhite: '#e6edf3',
      cat: '#e8913a', catDark: '#c0702a', catLight: '#f4b066', catPink: '#f6a7a0', zzz: '#8b949e',
      leaf: '#3fb950', leafDark: '#2a7f37', pot: '#8a4b2f', potRim: '#a85d3b',
      lamp: '#f2c94c', lampDark: '#c9a136', mug: '#d9d4c7', coffee: '#5b3a29', steam: '#c9d1d9', tyre: '#111111',
    },
  },
};

/** Live theme objects. Other modules import these and read them at render time. */
export const C = {};
export const B = {};
export function setTheme(name = 'soft') {
  const t = THEMES[name];
  if (!t) throw new Error(`Unknown theme "${name}". Available: ${Object.keys(THEMES).join(', ')}`);
  Object.assign(C, t);
  Object.assign(B, t.banner);
}
setTheme('soft');

/** Blend a colour toward the card/wall background so bright GitHub language colours sit calmly. */
export function soften(hex, bg = C.card, amount = C.soften) {
  if (!hex || !amount) return hex;
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [a, b] = [p(hex), p(bg)];
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * amount).toString(16).padStart(2, '0')).join('');
}

export const FONT = {
  sans: "-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif",
  mono: "ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace",
};

export const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const truncate = (s = '', n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

// ------------------------------------------------------------------ pixel text

// Glyph-by-glyph (no OpenType feature processing) so every font works, and our own
// number formatting, because opentype's toPathData() can emit "NaN".
const n2 = (v) => {
  const s = (Math.round(v * 100) / 100).toFixed(2).replace(/\.?0+$/, '');
  return s === '-0' ? '0' : s;
};
const glyph = (font, ch) => font.charToGlyph(ch);
const advance = (font, ch, size) => (glyph(font, ch).advanceWidth * size) / font.unitsPerEm;

/** Width in px of text set in the pixel font. */
export function pxWidth(text, size, { bold = false, spacing = 0 } = {}) {
  const font = bold ? FONTS.bold : FONTS.regular;
  const str = String(text);
  return [...str].reduce((w, ch) => w + advance(font, ch, size), 0) + spacing * Math.max(0, str.length - 1);
}

/**
 * Pixel-font text as a single <path>. anchor: 'start' | 'middle' | 'end'.
 */
export function pxText(text, x, y, size, fill, { anchor = 'start', spacing = 0, bold = false, attrs = '' } = {}) {
  const font = bold ? FONTS.bold : FONTS.regular;
  const str = String(text);
  const w = pxWidth(str, size, { bold, spacing });
  let cx = Math.round(anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x);
  const by = Math.round(y);
  let d = '';
  for (const ch of str) {
    for (const c of glyph(font, ch).getPath(cx, by, size).commands) {
      if (c.type === 'M' || c.type === 'L') d += `${c.type}${n2(c.x)} ${n2(c.y)}`;
      else if (c.type === 'Q') d += `Q${n2(c.x1)} ${n2(c.y1)} ${n2(c.x)} ${n2(c.y)}`;
      else if (c.type === 'C') d += `C${n2(c.x1)} ${n2(c.y1)} ${n2(c.x2)} ${n2(c.y2)} ${n2(c.x)} ${n2(c.y)}`;
      else if (c.type === 'Z') d += 'Z';
    }
    cx += advance(font, ch, size) + spacing;
  }
  return `<path d="${d}" fill="${fill}" ${attrs}/>`;
}

// ------------------------------------------------------------------ layout helpers

/** Greedy word wrap by character count. */
export function wrap(text = '', maxChars, maxLines = Infinity) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    if (!line) line = w;
    else if ((line + ' ' + w).length <= maxChars) line += ' ' + w;
    else { lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = truncate(kept[maxLines - 1] + ' ' + lines[maxLines].split(' ')[0], maxChars).replace(/…?$/, '…');
    return kept;
  }
  return lines;
}

export function svg(width, height, body, title = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img"${title ? ` aria-label="${esc(title)}"` : ''}>
${title ? `<title>${esc(title)}</title>\n` : ''}${body}
</svg>
`;
}

export const cardFrame = (w, h) =>
  `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="12" fill="${C.card}" stroke="${C.border}"/>`;

/** Section heading like "> ABOUT" in the green pixel font. */
export const heading = (label, x, y, size = 28) => pxText(`> ${label.toUpperCase()}`, x, y, size, C.green, { spacing: 1 });

/** Small deterministic hash for identicons, cloud timing, etc. */
export function hash(str) {
  let h = 2166136261;
  for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Seeded PRNG (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fill a list of [x, y, w, h] cells with one colour, as a single path (smaller than many rects). */
export const cells = (list, fill, extra = '') =>
  list.length ? `<path fill="${fill}" ${extra} d="${list.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}z`).join('')}"/>` : '';
