// The pixel-art room banner: name sign, window with drifting cloud, desk with a
// monitor scrolling your latest commits, a bookshelf (one book per language),
// a ticking clock and a sleeping cat.

import { C, FONT, esc, truncate, pxText, pxWidth, svg, cells } from './theme.mjs';

const W = 800, H = 400, FLOOR = 316;
const r = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;

const P = {
  wall: '#1b1f2e', wallStripe: '#20253a', baseboard: '#2a2234',
  floor: '#4a3324', floorAlt: '#432e20', floorLine: '#36251a',
  wood: '#6b4a33', woodLight: '#82593c', woodDark: '#4e3524',
  sky: '#6ec1f7', skyLight: '#8fd0fa', frame: '#0e111b', sun: '#f8d74a', sunEdge: '#f1b93a',
  cream: '#f3ead3', ink: '#1b1b1f',
  metal: '#2b3142', metalLight: '#3b4259', screen: '#0a0e14',
  term: '#56d364', termDim: '#3a9a4c', termWhite: '#e6edf3',
  cat: '#e8913a', catDark: '#c0702a', catLight: '#f4b066',
  leaf: '#3fb950', leafDark: '#2a7f37', pot: '#8a4b2f', potRim: '#a85d3b',
  lamp: '#f2c94c', lampDark: '#c9a136', mug: '#d9d4c7',
};

function wall() {
  let s = r(0, 0, W, FLOOR, P.wall);
  const stripes = [];
  for (let x = 20; x < W; x += 44) stripes.push([x, 0, 22, FLOOR]);
  s += cells(stripes, P.wallStripe);
  s += r(0, FLOOR - 8, W, 8, P.baseboard);
  return s;
}

function floor() {
  let s = r(0, FLOOR, W, H - FLOOR, P.floor);
  const rows = 4, rowH = (H - FLOOR) / rows;
  const alt = [], lines = [];
  for (let i = 0; i < rows; i++) {
    const y = FLOOR + i * rowH;
    lines.push([0, Math.round(y), W, 3]);
    const off = (i % 2) * 70;
    for (let x = -off; x < W; x += 140) {
      if (((x + off) / 140 + i) % 2 === 0) alt.push([Math.max(0, x), Math.round(y + 3), 140, Math.round(rowH - 3)]);
      lines.push([x + 140, Math.round(y), 3, Math.round(rowH)]);
    }
  }
  s += cells(alt, P.floorAlt) + cells(lines, P.floorLine);
  return s;
}

function windowPane() {
  const x = 32, y = 42, w = 188, h = 152, b = 8;
  const pw = (w - b * 3) / 2, ph = (h - b * 3) / 2;
  const panes = [[x + b, y + b], [x + b * 2 + pw, y + b], [x + b, y + b * 2 + ph], [x + b * 2 + pw, y + b * 2 + ph]];
  let s = r(x, y, w, h, P.frame);
  s += `<clipPath id="panes">${panes.map(([px, py]) => `<rect x="${px}" y="${py}" width="${pw}" height="${ph}"/>`).join('')}</clipPath>`;
  s += `<g clip-path="url(#panes)">`;
  s += r(x, y, w, h, P.sky);
  s += r(x, y + h - 50, w, 50, P.skyLight);
  // sun (blocky circle) in the top-right pane
  const sx = x + b * 2 + pw + 22, sy = y + b + 14;
  s += cells([[sx + 6, sy, 24, 4], [sx + 2, sy + 4, 32, 4], [sx, sy + 8, 36, 12], [sx + 2, sy + 20, 32, 4], [sx + 6, sy + 24, 24, 4]], P.sun);
  s += cells([[sx + 2, sy + 20, 32, 4], [sx + 6, sy + 24, 24, 4]], P.sunEdge);
  // a cloud drifting across the window
  const cloud = cells([[8, 0, 20, 6], [0, 6, 44, 8], [24, -4, 14, 4]], '#ffffff', 'opacity="0.95"');
  s += `<g>${cloud}<animateTransform attributeName="transform" type="translate" values="${x - 60} ${y + 92}; ${x + w + 10} ${y + 92}" dur="38s" repeatCount="indefinite"/></g>`;
  s += `<g>${cloud}<animateTransform attributeName="transform" type="translate" values="${x - 60} ${y + 30}; ${x + w + 10} ${y + 30}" dur="52s" begin="-30s" repeatCount="indefinite"/></g>`;
  s += `</g>`;
  // sill
  s += r(x - 10, y + h, w + 20, 10, P.wood) + r(x - 10, y + h, w + 20, 3, P.woodLight);
  return s;
}

function sign(name) {
  const size = 42;
  const tw = pxWidth(name, size) + (name.length - 1) * 2;
  const w = Math.max(200, tw + 40), h = 50, x = 400 - w / 2 + 10, y = 34;
  return r(x - 4, y - 4, w + 8, h + 8, P.ink) + r(x, y, w, h, P.cream) + r(x, y + h - 5, w, 5, '#ddd2b6') +
    pxText(name, x + w / 2, y + 37, size, P.ink, { anchor: 'middle', spacing: 2 });
}

function clock() {
  const cx = 704, cy = 70, R = 26;
  let s = `<circle cx="${cx}" cy="${cy}" r="${R + 4}" fill="${P.ink}"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="${P.cream}"/>`;
  for (let i = 0; i < 12; i += 3) {
    const a = (i / 12) * Math.PI * 2;
    s += r(Math.round(cx + Math.sin(a) * (R - 6)) - 2, Math.round(cy - Math.cos(a) * (R - 6)) - 2, 4, 4, '#b5ab92');
  }
  s += `<g>${r(cx - 2, cy - 13, 4, 15, P.ink)}<animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="720s" repeatCount="indefinite"/></g>`;
  s += `<g>${r(cx - 1.5, cy - 20, 3, 22, P.ink)}<animateTransform attributeName="transform" type="rotate" from="90 ${cx} ${cy}" to="450 ${cx} ${cy}" dur="60s" repeatCount="indefinite"/></g>`;
  s += r(cx - 3, cy - 3, 6, 6, '#c0392b');
  return s;
}

function shelves(languages) {
  const x = 610, w = 172;
  let s = '';
  const shelf = (y) => r(x, y, w, 9, P.wood) + r(x, y, w, 3, P.woodLight) + r(x + 12, y + 9, 6, 10, P.woodDark) + r(x + w - 18, y + 9, 6, 10, P.woodDark);
  const top = 168, bottom = 236;
  s += shelf(top) + shelf(bottom);
  // one book per language; taller book = bigger share of your code
  let bx = x + 10;
  languages.forEach((lang, i) => {
    const bw = 13 + (i % 3) * 2;
    const bh = Math.round(30 + Math.min(1, lang.share * 2.2) * 26);
    const color = lang.color || '#8b949e';
    s += `<g><title>${esc(lang.name)}</title>${r(bx, top - bh, bw, bh, color)}${r(bx, top - bh, bw, 3, '#ffffff', 'opacity="0.25"')}${r(bx + 2, top - bh + 10, bw - 4, 2, '#000000', 'opacity="0.25"')}${r(bx + 2, top - 14, bw - 4, 2, '#000000', 'opacity="0.25"')}${r(bx + bw - 3, top - bh, 3, bh, '#000000', 'opacity="0.2"')}</g>`;
    bx += bw + 3;
  });
  // a little succulent on the lower shelf
  const px = x + w - 46;
  s += r(px, bottom - 14, 22, 14, P.pot) + r(px - 2, bottom - 16, 26, 4, P.potRim);
  s += cells([[px + 8, bottom - 26, 6, 10], [px + 2, bottom - 22, 6, 6], [px + 14, bottom - 23, 6, 6]], P.leaf);
  return s;
}

function plant() {
  const x = 128, base = FLOOR + 8;
  let s = r(x, base - 40, 46, 40, P.pot) + r(x - 4, base - 46, 54, 8, P.potRim) + r(x + 38, base - 38, 8, 38, '#000000', 'opacity="0.15"');
  const stem = [[x + 20, base - 110, 6, 64]];
  const leaves = [[x + 26, base - 102, 22, 8], [x + 26, base - 74, 26, 8], [x - 2, base - 88, 22, 8], [x + 4, base - 62, 16, 8], [x + 16, base - 122, 14, 12]];
  const dark = [[x + 42, base - 98, 6, 4], [x + 46, base - 70, 6, 4], [x - 2, base - 84, 6, 4]];
  s += `<g>${cells(stem, P.leafDark)}${cells(leaves, P.leaf)}${cells(dark, P.leafDark)}<animateTransform attributeName="transform" type="rotate" values="0 ${x + 23} ${base - 46};1.5 ${x + 23} ${base - 46};0 ${x + 23} ${base - 46};-1 ${x + 23} ${base - 46};0 ${x + 23} ${base - 46}" dur="7s" repeatCount="indefinite"/></g>`;
  return s;
}

function desk() {
  const x = 244, y = 236, w = 332;
  return r(x, y, w, 14, P.wood) + r(x, y, w, 4, P.woodLight) + r(x, y + 14, w, 4, P.woodDark) +
    r(x + 14, y + 18, 12, FLOOR + 30 - y - 18, P.woodDark) + r(x + w - 26, y + 18, 12, FLOOR + 30 - y - 18, P.woodDark) +
    r(x + 26, y + 18, w - 52, 6, P.woodDark);
}

function chair() {
  const x = 418, y = 276;
  return r(x + 4, y - 40, 52, 34, P.metal) + r(x + 4, y - 40, 52, 4, P.metalLight) +
    r(x + 27, y - 6, 6, 6, P.metal) + r(x, y, 60, 10, P.metal) + r(x, y, 60, 3, P.metalLight) +
    r(x + 27, y + 10, 6, 30, P.metal) + r(x + 6, y + 40, 48, 5, P.metal) +
    r(x + 4, y + 45, 6, 5, '#111') + r(x + 27, y + 45, 6, 5, '#111') + r(x + 50, y + 45, 6, 5, '#111');
}

function lamp() {
  const x = 286;
  let s = `<polygon points="${x - 14},140 ${x + 22},140 ${x + 56},236 ${x - 46},236" fill="${P.lamp}" opacity="0.07"><animate attributeName="opacity" values="0.07;0.1;0.07;0.065;0.07" dur="4s" repeatCount="indefinite"/></polygon>`;
  s += r(x - 14, 220, 36, 16, P.metal) + r(x, 136, 6, 84, P.metalLight);
  s += r(x - 16, 118, 40, 22, P.lamp) + r(x - 16, 136, 40, 4, P.lampDark) + r(x - 10, 112, 28, 6, P.lamp);
  return s;
}

function monitor(commits, user) {
  const x = 300, y = 98, w = 220, h = 130;
  const sx = x + 8, sy = y + 8, sw = w - 16, sh = h - 18;
  let s = r(x + w / 2 - 10, y + h, 20, 10, P.metal) + r(x + w / 2 - 36, y + h + 8, 72, 4, P.metalLight);
  s += r(x, y, w, h, P.metal) + r(x, y, w, 3, P.metalLight) + r(x + w - 14, y + h - 8, 6, 3, P.term);
  s += r(sx, sy, sw, sh, P.screen);

  // terminal: "$ git log --oneline" followed by recent commits, scrolling one line at a time
  const lineH = 13, maxChars = 30;
  const lines = [{ t: '$ git log --oneline', c: P.termWhite }];
  for (const cm of commits) lines.push({ t: truncate(`${cm.repo}: ${cm.message}`, maxChars), c: P.term });
  if (commits.length === 0) lines.push({ t: `${user}: hello, world`, c: P.term });
  lines.push({ t: '$ _', c: P.termWhite });
  const block = (offset) => lines.map((l, i) =>
    `<text x="${sx + 6}" y="${offset + i * lineH}" fill="${l.c}">${esc(l.t)}</text>`).join('');
  const total = lines.length * lineH;
  const startY = sy + 14;
  const steps = lines.length;
  const values = Array.from({ length: steps + 1 }, (_, i) => `0 ${-i * lineH}`).join(';');
  s += `<clipPath id="screen"><rect x="${sx}" y="${sy + 2}" width="${sw}" height="${sh - 4}"/></clipPath>`;
  s += `<g clip-path="url(#screen)" font-family="${FONT.mono}" font-size="10"><g>${block(startY)}${block(startY + total)}` +
    `<animateTransform attributeName="transform" type="translate" calcMode="discrete" values="${values}" dur="${steps * 1.4}s" repeatCount="indefinite"/></g></g>`;
  // scanline sheen
  s += r(sx, sy, sw, sh, '#ffffff', 'opacity="0.03"');
  return s;
}

function mug() {
  const x = 520, y = 212;
  let s = r(x, y, 20, 24, P.mug) + r(x + 20, y + 5, 6, 4, P.mug) + r(x + 24, y + 5, 4, 12, P.mug) + r(x + 20, y + 15, 6, 3, P.mug) + r(x, y, 20, 4, '#5b3a29');
  // steam
  const steam = (dx, delay) => `<g opacity="0">${cells([[x + dx, y - 10, 3, 4], [x + dx + 3, y - 14, 3, 4], [x + dx, y - 18, 3, 4]], '#c9d1d9')}<animate attributeName="opacity" values="0;0.6;0" dur="3s" begin="${delay}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 2;0 -6" dur="3s" begin="${delay}s" repeatCount="indefinite"/></g>`;
  return s + steam(5, 0) + steam(11, 1.5);
}

function cat() {
  const x = 622, y = FLOOR - 30;
  let s = '';
  // tail (wags slowly)
  s += `<g>${cells([[x - 26, y + 18, 30, 7], [x - 32, y + 14, 8, 8]], P.cat)}${cells([[x - 32, y + 14, 6, 4]], P.catDark)}<animateTransform attributeName="transform" type="rotate" values="0 ${x} ${y + 21};-8 ${x} ${y + 21};0 ${x} ${y + 21}" dur="3.2s" repeatCount="indefinite"/></g>`;
  // body (breathes)
  s += `<g>${cells([[x, y + 4, 62, 26], [x + 4, y, 54, 4]], P.cat)}${cells([[x + 14, y + 2, 5, 12], [x + 28, y + 2, 5, 14], [x + 42, y + 2, 5, 12]], P.catDark)}${cells([[x + 4, y + 24, 54, 6]], P.catLight)}` +
    `<animateTransform attributeName="transform" type="translate" values="0 0;0 -1.5;0 0" dur="2.6s" repeatCount="indefinite"/></g>`;
  // head
  const hx = x + 54, hy = y - 4;
  s += cells([[hx, hy + 6, 30, 28], [hx + 2, hy, 7, 7], [hx + 21, hy, 7, 7]], P.cat);
  s += cells([[hx + 4, hy + 2, 3, 4], [hx + 23, hy + 2, 3, 4]], '#f6a7a0');
  s += cells([[hx + 5, hy + 16, 7, 2], [hx + 18, hy + 16, 7, 2], [hx + 13, hy + 22, 4, 3]], P.ink);
  s += cells([[hx + 2, hy + 28, 10, 6], [hx + 18, hy + 28, 10, 6]], P.catLight);
  // floating z's
  const z = (dx, size, delay) => `<g opacity="0">${pxText('z', hx + 30 + dx, hy - 6, size, '#8b949e')}` +
    `<animate attributeName="opacity" values="0;0.9;0" dur="4.5s" begin="${delay}s" repeatCount="indefinite"/>` +
    `<animateTransform attributeName="transform" type="translate" values="0 0;10 -34" dur="4.5s" begin="${delay}s" repeatCount="indefinite"/></g>`;
  s += z(0, 18, 0) + z(6, 24, 1.5) + z(12, 30, 3);
  return s;
}

export function renderBanner(data, config) {
  const name = (config.bannerName || data.name || data.login).toUpperCase();
  const body = [
    wall(), floor(), windowPane(), sign(name), clock(), shelves(data.languages.slice(0, config.maxBooks ?? 6)),
    lamp(), desk(), monitor(data.commits.slice(0, 10), data.login), mug(), chair(), plant(), cat(),
  ].join('\n');
  return svg(W, H,
    `<clipPath id="round"><rect width="${W}" height="${H}" rx="12"/></clipPath>` +
    `<g clip-path="url(#round)" shape-rendering="crispEdges">${body}</g>`,
    `${name} — pixel-art room`);
}
