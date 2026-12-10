// Fetches everything the cards need from the GitHub GraphQL API.
// Only PUBLIC repositories are used, so private repo names and commit
// messages never end up in your README, even when you use a personal token.

import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';
import fs from 'node:fs';

async function gql(query, variables, token) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'pixel-profile-readme' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.errors) throw new Error(`GitHub API error (${res.status}): ${JSON.stringify(json.errors || json.message || json)}`);
  return json.data;
}

const REPO_FIELDS = `name description stargazerCount url isFork isPrivate primaryLanguage { name color }`;

const MAIN_QUERY = `
query($login: String!, $yearStart: DateTime!, $now: DateTime!) {
  user(login: $login) {
    id login name bio url avatarUrl(size: 256)
    followers { totalCount }
    repos: repositories(ownerAffiliations: OWNER, privacy: PUBLIC, first: 100, orderBy: {field: PUSHED_AT, direction: DESC}) {
      totalCount
      nodes {
        ${REPO_FIELDS}
        languages(first: 10, orderBy: {field: SIZE, direction: DESC}) { edges { size node { name color } } }
      }
    }
    pinnedItems(first: 6, types: REPOSITORY) { nodes { ... on Repository { ${REPO_FIELDS} } } }
    thisYear: contributionsCollection(from: $yearStart, to: $now) {
      totalCommitContributions totalPullRequestContributions
    }
    calendar: contributionsCollection {
      contributionCalendar { weeks { contributionDays { date contributionCount contributionLevel } } }
    }
  }
}`;

const COMMITS_QUERY = (repos) => `
query($login: String!, $id: ID!) {
  ${repos.map((r, i) => `r${i}: repository(owner: $login, name: ${JSON.stringify(r)}) {
    name
    defaultBranchRef { target { ... on Commit { history(first: 8, author: {id: $id}) { nodes { messageHeadline committedDate } } } } }
  }`).join('\n')}
}`;

/**
 * Load the avatar. Returns the original image as a data URI (for the sharp "photo" style)
 * plus a tiny grid of hex colours (for the "pixel" style).
 */
async function loadAvatar(urlOrPath, size = 32) {
  try {
    let buf;
    if (/^https?:/.test(urlOrPath)) {
      const res = await fetch(urlOrPath);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      buf = Buffer.from(await res.arrayBuffer());
    } else {
      buf = fs.readFileSync(urlOrPath);
    }
    let img, mime;
    if (buf[0] === 0x89 && buf[1] === 0x50) { img = PNG.sync.read(buf); mime = 'image/png'; }
    else if (buf[0] === 0xff && buf[1] === 0xd8) { img = jpeg.decode(buf, { useTArray: true, maxMemoryUsageInMB: 1024 }); mime = 'image/jpeg'; }
    else throw new Error('avatar must be PNG or JPEG');

    // box-average downscale of a centred square crop, then quantise so neighbouring pixels merge
    const side = Math.min(img.width, img.height);
    const ox = (img.width - side) / 2, oy = (img.height - side) / 2;
    const step = side / size;
    const q = (v) => Math.min(255, Math.round(v / 12) * 12);
    const pixels = [];
    for (let j = 0; j < size; j++) {
      for (let i = 0; i < size; i++) {
        let rr = 0, gg = 0, bb = 0, n = 0;
        for (let y = Math.floor(oy + j * step); y < Math.floor(oy + (j + 1) * step); y++) {
          for (let x = Math.floor(ox + i * step); x < Math.floor(ox + (i + 1) * step); x++) {
            const k = (y * img.width + x) * 4;
            const a = img.data[k + 3] / 255;
            rr += img.data[k] * a + 22 * (1 - a); gg += img.data[k + 1] * a + 27 * (1 - a); bb += img.data[k + 2] * a + 34 * (1 - a); n++;
          }
        }
        const hex = (v) => q(v / n).toString(16).padStart(2, '0');
        pixels.push(`#${hex(rr)}${hex(gg)}${hex(bb)}`);
      }
    }
    return { w: size, h: size, pixels, dataUri: `data:${mime};base64,${buf.toString('base64')}` };
  } catch (e) {
    console.warn(`! Could not load avatar (${e.message}); using a placeholder.`);
    return null;
  }
}

function streaks(days) {
  let best = 0, run = 0;
  for (const d of days) { run = d.count > 0 ? run + 1 : 0; best = Math.max(best, run); }
  // current streak: today may not have contributions yet, so start from yesterday in that case
  let current = 0;
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  while (i >= 0 && days[i].count > 0) { current++; i--; }
  return { current, best };
}

export async function fetchProfile(config, token) {
  const login = config.username;
  const now = new Date();
  const yearStart = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
  const { user } = await gql(MAIN_QUERY, { login, yearStart: yearStart.toISOString(), now: now.toISOString() }, token);
  if (!user) throw new Error(`User "${login}" not found`);

  const isProfileRepo = (r) => r.name.toLowerCase() === login.toLowerCase();
  const own = user.repos.nodes.filter((r) => !r.isFork && !r.isPrivate && !isProfileRepo(r));

  // languages: share of bytes across your public, non-fork repos
  const langs = new Map();
  for (const r of own) for (const e of r.languages.edges) {
    const cur = langs.get(e.node.name) || { name: e.node.name, color: e.node.color, size: 0 };
    cur.size += e.size; langs.set(e.node.name, cur);
  }
  const totalBytes = [...langs.values()].reduce((a, l) => a + l.size, 0) || 1;
  const languages = [...langs.values()].sort((a, b) => b.size - a.size).map((l) => ({ name: l.name, color: l.color, share: l.size / totalBytes }));

  // projects: explicit list from config > pinned repos > most starred / recently pushed
  const pick = (r) => ({ name: r.name, description: r.description, stars: r.stargazerCount, url: r.url, language: r.primaryLanguage });
  let projects;
  if (config.projects?.length) {
    projects = config.projects.map((n) => own.find((r) => r.name.toLowerCase() === n.toLowerCase())).filter(Boolean).map(pick);
  } else {
    const pinned = user.pinnedItems.nodes.filter((r) => r && !r.isPrivate && !isProfileRepo(r));
    projects = (pinned.length ? pinned : [...own].sort((a, b) => b.stargazerCount - a.stargazerCount)).map(pick);
  }
  projects = projects.slice(0, config.projectsCount ?? 4);

  // latest commits authored by you, from your most recently pushed public repos
  const recent = own.slice(0, 5).map((r) => r.name);
  let commits = [];
  if (recent.length) {
    const data = await gql(COMMITS_QUERY(recent), { login, id: user.id }, token);
    for (const repo of Object.values(data)) {
      const hist = repo?.defaultBranchRef?.target?.history?.nodes || [];
      for (const c of hist) commits.push({ repo: repo.name, message: c.messageHeadline, date: c.committedDate });
    }
    commits.sort((a, b) => b.date.localeCompare(a.date));
    commits = commits.slice(0, 10);
  }

  const todayIso = now.toISOString().slice(0, 10);
  const calendar = user.calendar.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .filter((d) => d.date <= todayIso)
    .map((d) => ({ date: d.date, count: d.contributionCount, level: d.contributionLevel }));
  const year = String(now.getUTCFullYear());
  const thisYear = calendar.filter((d) => d.date.startsWith(year)).reduce((a, d) => a + d.count, 0);
  const stars = own.reduce((a, r) => a + r.stargazerCount, 0);
  const streak = streaks(calendar);

  return {
    login: user.login,
    name: user.name,
    bio: user.bio,
    url: user.url,
    followers: user.followers.totalCount,
    publicRepos: user.repos.totalCount,
    stars,
    avatar: await loadAvatar(config.avatar || user.avatarUrl, config.avatarPixels ?? 32),
    languages,
    projects,
    commits,
    calendar,
    streak,
    thisYear,
    stats: { commits: user.thisYear.totalCommitContributions, prs: user.thisYear.totalPullRequestContributions, stars, bestStreak: streak.best },
  };
}

export { streaks, loadAvatar };
