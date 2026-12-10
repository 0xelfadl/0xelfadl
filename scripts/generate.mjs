#!/usr/bin/env node
// Builds the SVG cards in /assets and refreshes the project links in README.md.
//
//   node scripts/generate.mjs            live data (needs GITHUB_TOKEN or GH_TOKEN)
//   node scripts/generate.mjs --mock     sample data, no token needed
//   add --preview to also write preview.html (open it in a browser)

import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderBanner } from './lib/banner.mjs';
import { renderAbout, renderStats, renderSectionTitle, renderProjectCard, renderActivity } from './lib/cards.mjs';
import { fetchProfile, loadAvatar } from './lib/github.mjs';
import { mockProfile } from './lib/mock.mjs';
import { esc, setTheme } from './lib/theme.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const config = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));
setTheme(config.theme || 'soft');
const assets = path.join(root, 'assets');
fs.mkdirSync(assets, { recursive: true });

const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
let data;
if (args.has('--mock')) {
  data = mockProfile(config);
  if (config.avatar) data.avatar = await loadAvatar(path.resolve(root, config.avatar), config.avatarPixels ?? 32);
} else {
  if (!token) {
    console.error('No GITHUB_TOKEN / GH_TOKEN set. Run with --mock to preview with sample data.');
    process.exit(1);
  }
  data = await fetchProfile(config, token);
}

const write = (name, content) => fs.writeFileSync(path.join(assets, name), content);
write('banner.svg', renderBanner(data, config));
write('about.svg', renderAbout(data, config));
write('stats.svg', renderStats(data));
write('projects.svg', renderSectionTitle('Projects'));
write('activity.svg', renderActivity(data, config));

for (const f of fs.readdirSync(assets)) if (/^project-\d+\.svg$/.test(f)) fs.rmSync(path.join(assets, f));
data.projects.forEach((p, i) => write(`project-${i + 1}.svg`, renderProjectCard(p)));

// rewrite the project grid in README.md (between the markers) so links and card count stay in sync
const rows = [];
for (let i = 0; i < data.projects.length; i += 2) {
  const pair = data.projects.slice(i, i + 2).map((p, k) =>
    `  <a href="${esc(p.url)}"><img src="assets/project-${i + k + 1}.svg" width="49%" alt="${esc(p.name)}"></a>`);
  rows.push(`<p align="left">\n${pair.join('\n')}\n</p>`);
}
const readmePath = path.join(root, 'README.md');
const readme = fs.readFileSync(readmePath, 'utf8');
// Each image link gets ?v=<content hash>. GitHub caches images by URL, so a new hash
// makes the updated cards show up right away instead of after the cache expires.
const version = (file) => {
  const f = path.join(assets, file);
  return fs.existsSync(f) ? crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 8) : '0';
};
const updated = readme
  .replace(/<!-- PROJECTS:START -->[\s\S]*?<!-- PROJECTS:END -->/,
    `<!-- PROJECTS:START -->\n${rows.join('\n')}\n<!-- PROJECTS:END -->`)
  .replace(/src="assets\/([\w.-]+\.svg)(?:\?v=[\w]*)?"/g, (_, file) => `src="assets/${file}?v=${version(file)}"`);
if (updated !== readme) fs.writeFileSync(readmePath, updated);

if (args.has('--preview')) {
  // rough imitation of GitHub's dark README page, for local checks
  const body = updated
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^#+ (.*)$/gm, '<h2>$1</h2>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  fs.writeFileSync(path.join(root, 'preview.html'), `<!doctype html><meta charset="utf-8"><title>README preview</title>
<style>body{background:#0d1117;color:#e6edf3;font:14px -apple-system,Segoe UI,Helvetica,Arial,sans-serif;margin:0}
main{max-width:760px;margin:32px auto;padding:0 16px} img{max-width:100%} a{color:#4493f8;text-decoration:none} p{margin:0 0 16px}</style>
<main>${body}</main>`);
}

console.log(`✓ Generated cards for ${data.login}: ${data.projects.length} projects, ${data.languages.length} languages, ${data.commits.length} commits on the monitor.`);
