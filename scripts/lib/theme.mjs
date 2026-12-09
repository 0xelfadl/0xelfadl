// Shared colours, fonts and SVG helpers.
//
// GitHub serves README images with a strict Content-Security-Policy, so an SVG
// cannot reliably load web fonts or embedded images. To stay safe, the pixel
// font (VT323) is converted to plain <path> outlines at build time, and the
// avatar is drawn as pixel <rect>s. Body text uses system fonts, which always work.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const fontBuf = fs.readFileSync(path.join(here, '../../fonts/VT323.woff'));
const pixelFont = opentype.parse(fontBuf.buffer.slice(fontBuf.byteOffset, fontBuf.byteOffset + fontBuf.length));

export const C = {
  page: '#0d1117',
  card: '#161b22',
  border: '#30363d',
  text: '#e6edf3',
  body: '#c9d1d9',
  muted: '#8b949e',
  green: '#3fb950',
  greenBright: '#56d364',
  levels: {
    NONE: '#1c2129',
    FIRST_QUARTILE: '#0e4429',
    SECOND_QUARTILE: '#006d32',
    THIRD_QUARTILE: '#26a641',
    FOURTH_QUARTILE: '#39d353',
  },
};

export const FONT = {
  sans: "-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif",
  mono: "ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace",
};

export const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const truncate = (s = '', n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

/** Width in px of text set in the pixel font. */
export const pxWidth = (text, size) => pixelFont.getAdvanceWidth(String(text), size);

// opentype's own toPathData() can emit "NaN" for some coordinates, so serialise commands ourselves.
const n2 = (v) => {
  const s = (Math.round(v * 100) / 100).toFixed(2).replace(/\.?0+$/, '');
  return s === '-0' ? '0' : s;
};
function glyphPath(ch, x, y, size) {
  let d = '';
  for (const c of pixelFont.getPath(ch, x, y, size).commands) {
    if (c.type === 'M' || c.type === 'L') d += `${c.type}${n2(c.x)} ${n2(c.y)}`;
    else if (c.type === 'Q') d += `Q${n2(c.x1)} ${n2(c.y1)} ${n2(c.x)} ${n2(c.y)}`;
    else if (c.type === 'C') d += `C${n2(c.x1)} ${n2(c.y1)} ${n2(c.x2)} ${n2(c.y2)} ${n2(c.x)} ${n2(c.y)}`;
    else if (c.type === 'Z') d += 'Z';
  }
  return d;
}

/**
 * Pixel-font text as a single <path>. anchor: 'start' | 'middle' | 'end'.
 * Extra attributes (e.g. letter spacing) can be passed via opts.
 */
export function pxText(text, x, y, size, fill, { anchor = 'start', spacing = 0, attrs = '' } = {}) {
  const str = String(text);
  const w = pxWidth(str, size) + spacing * Math.max(0, str.length - 1);
  let cx = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  let d = '';
  for (const ch of str) {
    d += glyphPath(ch, cx, y, size);
    cx += pxWidth(ch, size) + spacing;
  }
  return `<path d="${d}" fill="${fill}" ${attrs}/>`;
}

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
export const heading = (label, x, y, size = 24) => pxText(`> ${label.toUpperCase()}`, x, y, size, C.green, { spacing: 1 });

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
