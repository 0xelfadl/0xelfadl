// About, stats, projects and activity cards.

import { C, FONT, esc, truncate, wrap, pxText, pxWidth, svg, cardFrame, heading, hash, cells, soften } from './theme.mjs';

const fmt = (n) => (n >= 10000 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(n));
const plural = (n, word) => `${fmt(n)} ${word}${n === 1 ? '' : 's'}`;

// ---------------------------------------------------------------- about

function avatarPixels(avatar, x, y, size) {
  if (!avatar) {
    // placeholder: a little pixel person
    const u = size / 8;
    const sq = (cx, cy, w, h) => [x + cx * u, y + cy * u, w * u, h * u];
    return `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="#2b3142"/>` +
      cells([sq(3, 1, 2, 2), sq(2, 2, 4, 2)], '#f0c39a') + cells([sq(2, 1, 4, 1)], '#3b2a1f') + cells([sq(1, 4, 6, 4)], '#e0622d');
  }
  const { w, h, pixels } = avatar;
  const u = size / w;
  const byColor = new Map();
  for (let j = 0; j < h; j++) {
    let i = 0;
    while (i < w) {
      const col = pixels[j * w + i];
      let run = 1;
      while (i + run < w && pixels[j * w + i + run] === col) run++;
      if (!byColor.has(col)) byColor.set(col, []);
      byColor.get(col).push([+(x + i * u).toFixed(2), +(y + j * u).toFixed(2), +(run * u + 0.3).toFixed(2), +(u + 0.3).toFixed(2)]);
      i += run;
    }
  }
  return [...byColor].map(([col, list]) => cells(list, col)).join('');
}

export function renderAbout(data, config) {
  const W = 800;
  const name = config.displayName || data.name || data.login;
  const bio = config.bio ?? data.bio ?? '';
  const bioLines = wrap(bio, 56, 3);
  const bioTop = 132;
  const metaY = bioTop + bioLines.length * 24 + 14;
  const H = Math.max(200, metaY + 34);
  const av = 112, avX = W - av - 44, avY = (H - av) / 2;

  const meta = [plural(data.followers, 'follower'), plural(data.publicRepos, 'repository').replace('repositorys', 'repositories'), `★ ${plural(data.stars, 'star')}`].join('  ·  ');

  const body = cardFrame(W, H) +
    heading('About', 36, 50) +
    `<text x="36" y="96" fill="${C.text}" font-family="${FONT.sans}" font-size="30" font-weight="700">${esc(name)}</text>` +
    bioLines.map((l, i) => `<text x="36" y="${bioTop + i * 24}" fill="${C.body}" font-family="${FONT.sans}" font-size="17">${esc(l)}</text>`).join('') +
    `<text x="36" y="${metaY}" fill="${C.muted}" font-family="${FONT.mono}" font-size="13">${esc(meta)}</text>` +
    `<rect x="${avX - 5}" y="${avY - 5}" width="${av + 10}" height="${av + 10}" fill="#ffffff"/>` +
    `<rect x="${avX - 2}" y="${avY - 2}" width="${av + 4}" height="${av + 4}" fill="${C.card}"/>` +
    (config.avatarStyle !== 'pixel' && data.avatar?.dataUri
      ? `<clipPath id="avatar"><rect x="${avX}" y="${avY}" width="${av}" height="${av}"/></clipPath>` +
        `<image href="${data.avatar.dataUri}" x="${avX}" y="${avY}" width="${av}" height="${av}" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatar)"/>`
      : `<g shape-rendering="crispEdges">${avatarPixels(data.avatar, avX, avY, av)}</g>`);
  return svg(W, H, body, `About ${name}`);
}

// ---------------------------------------------------------------- stats

export function renderStats(data) {
  const W = 800, H = 108;
  const items = [
    [fmt(data.stats.commits), 'Commits'],
    [fmt(data.stats.prs), 'Pull reqs'],
    [fmt(data.stats.stars), 'Stars'],
    [`${data.streak.best}D`, 'Best streak'],
  ];
  const colW = (W - 40) / items.length;
  const body = cardFrame(W, H) + items.map(([v, label], i) => {
    const x = 36 + i * colW;
    return pxText(v, x, 60, 60, C.text, { spacing: 2 }) + pxText(label.toUpperCase(), x, 88, 24, C.muted, { spacing: 1.5 });
  }).join('');
  return svg(W, H, body, items.map(([v, l]) => `${v} ${l}`).join(', '));
}

// ---------------------------------------------------------------- projects

export function renderSectionTitle(label) {
  const W = 800, H = 48, size = 40;
  const text = `> ${label.toUpperCase()}`;
  const tw = pxWidth(text, size, { spacing: 1 });
  return svg(W, H,
    pxText(text, 2, 34, size, C.green, { spacing: 1 }) +
    `<line x1="${tw + 16}" y1="24" x2="${W - 2}" y2="24" stroke="${C.border}" stroke-width="2" stroke-dasharray="6 6"/>`,
    label);
}

/** A symmetric 8x8 "space invader" generated from the repo name. */
function identicon(name, x, y, size) {
  const h = hash(name);
  const [fg, bg] = C.identicons[h % C.identicons.length];
  const n = 8, pad = size * 0.12, u = (size - pad * 2) / n;
  let bits = hash(name + '#bits');
  let bits2 = hash(name + '#more');
  const on = [];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n / 2; i++) {
      const k = j * 4 + i;
      const bit = k < 32 ? (bits >>> k) & 1 : (bits2 >>> (k - 32)) & 1;
      // keep the outer columns sparse so the shape reads as a creature
      const keep = i === 0 ? bit && ((bits2 >>> j) & 1) : bit;
      if (keep) {
        on.push([x + pad + i * u, y + pad + j * u, u, u]);
        on.push([x + pad + (n - 1 - i) * u, y + pad + j * u, u, u]);
      }
    }
  }
  // eyes
  const eyes = [[x + pad + 2 * u, y + pad + 3 * u, u, u], [x + pad + 5 * u, y + pad + 3 * u, u, u]];
  return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="6" fill="${bg}"/>` +
    `<g shape-rendering="crispEdges">${cells(on.map((c) => c.map((v) => +v.toFixed(2))), fg)}${cells(eyes.map((c) => c.map((v) => +v.toFixed(2))), bg)}</g>`;
}

export function renderProjectCard(p) {
  const W = 400, H = 150;
  const tile = 92;
  const desc = wrap(p.description || 'A project in progress.', 30, 2);
  const lang = p.language?.name || '';
  const langW = lang.length * 7.2;
  const body = cardFrame(W, H) +
    identicon(p.name, 18, 18, tile) +
    `<text x="128" y="42" fill="${C.text}" font-family="${FONT.mono}" font-size="15" font-weight="700">${esc(truncate(p.name, 26))}</text>` +
    desc.map((l, i) => `<text x="128" y="${68 + i * 19}" fill="${C.muted}" font-family="${FONT.sans}" font-size="13.5">${esc(l)}</text>`).join('') +
    `<text x="22" y="134" fill="${C.green}" font-family="${FONT.sans}" font-size="16">★</text>` +
    pxText(fmt(p.stars), 42, 135, 26, C.green) +
    (lang
      ? `<rect x="${W - 20 - langW - 18}" y="122" width="12" height="12" rx="2" fill="${soften(p.language.color || C.muted)}"/>` +
        `<text x="${W - 20}" y="132" text-anchor="end" fill="${C.muted}" font-family="${FONT.mono}" font-size="12">${esc(lang)}</text>`
      : '');
  return svg(W, H, body, `${p.name}: ${p.description || ''}`);
}

// ---------------------------------------------------------------- activity

export function renderActivity(data, config) {
  const W = 800, weeks = config.activityWeeks ?? 26;
  const cell = 13, gap = 3, gx = 36, gy = 76;
  const H = gy + 7 * (cell + gap) + 44;
  const days = data.calendar;
  const today = days.at(-1)?.date;

  // group into weeks (Sunday-first), keep the last N
  const cols = [];
  for (const d of days) {
    const dow = new Date(d.date + 'T00:00:00Z').getUTCDay();
    if (dow === 0 || cols.length === 0) cols.push(new Array(7).fill(null));
    cols.at(-1)[dow] = d;
  }
  const shown = cols.slice(-weeks);

  const byLevel = {};
  let todayCell = '';
  shown.forEach((col, i) => col.forEach((d, j) => {
    if (!d) return;
    const x = gx + i * (cell + gap), y = gy + j * (cell + gap);
    (byLevel[d.level] ??= []).push([x, y, cell, cell]);
    if (d.date === today && d.count > 0) {
      todayCell = `<rect x="${x - 2}" y="${y - 2}" width="${cell + 4}" height="${cell + 4}" fill="none" stroke="${C.greenBright}" stroke-width="2"><animate attributeName="opacity" values="1;0.2;1" dur="2s" repeatCount="indefinite"/></rect>`;
    }
  }));
  const grid = Object.entries(byLevel).map(([lvl, list]) => cells(list, C.levels[lvl] || C.levels.NONE)).join('');

  const sx = gx + weeks * (cell + gap) + 52;
  const stat = (label, value, y) =>
    `<text x="${sx}" y="${y}" fill="${C.muted}" font-family="${FONT.mono}" font-size="12" letter-spacing="1.2">${esc(label.toUpperCase())}</text>` +
    `<text x="${sx}" y="${y + 27}" fill="${C.text}" font-family="${FONT.sans}" font-size="25" font-weight="700">${esc(value)}</text>`;
  const days_ = (n) => `${n} day${n === 1 ? '' : 's'}`;

  const body = cardFrame(W, H) + heading('Activity', 36, 50) +
    `<g shape-rendering="crispEdges">${grid}</g>` + todayCell +
    stat('Current streak', days_(data.streak.current), gy + 2) +
    stat('Best streak', days_(data.streak.best), gy + 52) +
    stat('This year', fmt(data.thisYear), gy + 102);
  return svg(W, H, body, `Activity: ${data.thisYear} contributions this year`);
}
