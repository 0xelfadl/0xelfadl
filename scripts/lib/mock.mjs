// Sample data so you can preview the design offline: `npm run preview`.

import { rng } from './theme.mjs';
import { streaks } from './github.mjs';

export function mockProfile(config) {
  const rand = rng(42);
  const calendar = [];
  const end = new Date();
  for (let i = 364; i >= 0; i--) {
    const d = new Date(end); d.setUTCDate(d.getUTCDate() - i);
    const recent = i < 60;
    const count = rand() < (recent ? 0.35 : 0.04) ? 1 + Math.floor(rand() * (recent ? 6 : 2)) : 0;
    const level = count === 0 ? 'NONE' : count < 2 ? 'FIRST_QUARTILE' : count < 4 ? 'SECOND_QUARTILE' : count < 6 ? 'THIRD_QUARTILE' : 'FOURTH_QUARTILE';
    calendar.push({ date: d.toISOString().slice(0, 10), count, level });
  }
  const streak = streaks(calendar);
  const year = String(end.getUTCFullYear());
  return {
    login: config.username,
    name: 'Hamza EL Fadl',
    bio: 'Software Engineer | Pentester & backend developer.',
    url: `https://github.com/${config.username}`,
    followers: 2,
    publicRepos: 10,
    stars: 6,
    avatar: null,
    languages: [
      { name: 'TypeScript', color: '#3178c6', share: 0.48 },
      { name: 'Python', color: '#3572A5', share: 0.27 },
      { name: 'JavaScript', color: '#f1e05a', share: 0.15 },
      { name: 'Shell', color: '#89e051', share: 0.06 },
      { name: 'Dockerfile', color: '#384d54', share: 0.04 },
    ],
    projects: [
      { name: 'helio-core', description: null, stars: 0, url: '#', language: { name: 'TypeScript', color: '#3178c6' } },
      { name: 'rag_agentic', description: null, stars: 0, url: '#', language: { name: 'Python', color: '#3572A5' } },
      { name: 'systeme_de_vote_sur_la_blockchain', description: null, stars: 3, url: '#', language: { name: 'Python', color: '#3572A5' } },
      { name: 'implementation-and-evaluation', description: null, stars: 1, url: '#', language: { name: 'JavaScript', color: '#f1e05a' } },
    ],
    commits: [
      { repo: 'helio-core', message: 'fix: resolve lint issues' },
      { repo: 'helio-core', message: 'feat(tickets): add signed upload URLs' },
      { repo: 'helio-core', message: 'feat: Implement Ticket service' },
      { repo: 'helio-core', message: 'Optimize ticket list query' },
      { repo: 'rag_agentic', message: 'feat: pgvector retrieval tool' },
      { repo: 'rag_agentic', message: 'chore: add eval harness' },
    ],
    calendar,
    streak,
    thisYear: calendar.filter((d) => d.date.startsWith(year)).reduce((a, d) => a + d.count, 0),
    stats: { commits: 18, prs: 9, stars: 6, bestStreak: streak.best },
  };
}
