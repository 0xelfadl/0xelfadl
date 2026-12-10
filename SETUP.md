# Pixel profile README — setup

A pixel-art GitHub profile: a room banner whose monitor scrolls your latest commits and whose shelf holds a book per language, plus about, stats, projects and activity cards. Everything is generated from your GitHub data and refreshed by a GitHub Action every 6 hours.

## 1. Create your profile repo

GitHub shows a README on your profile when it lives in a public repo **named exactly like your username**: `0xelfadl/0xelfadl`.

Copy every file from this folder into that repo (including the hidden `.github` folder) and push to `main`.

## 2. Let the Action write to the repo

Repo → **Settings → Actions → General → Workflow permissions** → select **Read and write permissions** → Save.

The workflow runs on every push, so the first push already builds your real cards. You can also trigger it from **Actions → Update profile cards → Run workflow**.

## 3. Customise `config.json`

| Key | What it does |
| --- | --- |
| `username` | Your GitHub login. |
| `displayName` | Name on the About card. |
| `bannerName` | Text on the sign in the banner. |
| `theme` | `"soft"` (default, low-contrast and easy on the eyes) or `"github"` (GitHub's own dark colours, higher contrast). |
| `bio` | About-card text. Set to `null` to use your GitHub bio. |
| `avatar` | `null` uses your GitHub avatar. Or a path in the repo, e.g. `"me.png"` (PNG or JPEG). |
| `avatarStyle` | `"photo"` (sharp picture, default) or `"pixel"` (pixel-art mosaic). |
| `avatarPixels` | Mosaic resolution for the `"pixel"` style (e.g. 24 = chunky, 48 = finer). |
| `projects` | Repo names to show, e.g. `["helio-core", "rag_agentic"]`. Empty = your pinned repos (or most-starred). |
| `projectsCount` | How many project cards (2 per row). |
| `maxBooks` | Max books on the shelf (one per language). |
| `activityWeeks` | Weeks shown in the activity grid. |

If you change the README's layout, keep the `<!-- PROJECTS:START -->` / `<!-- PROJECTS:END -->` markers. The script rewrites the project links between them.

## Preview locally

```bash
npm install
npm run preview          # sample data -> open preview.html
GH_TOKEN=ghp_xxx npm run build   # your real data
```

## Notes

- Only **public** repos are read, so private repo names and commit messages never show up on the monitor.
- With the default `GITHUB_TOKEN`, the stats and activity grid count public contributions. To include private contribution *counts*, create a fine-grained or classic personal access token (no extra scopes needed), add it as a repo secret named `PROFILE_TOKEN`, and turn on "Include private contributions on my profile" in your GitHub profile settings.
- All text in the pixel font is converted to vector outlines so it looks identical everywhere. The avatar is embedded inside the SVG file itself, because README SVGs can't load images from other URLs.
- The cards only change when the Action runs (every 6 hours, on a push, or with **Actions → Update profile cards → Run workflow**). After changing your GitHub avatar or bio, run it manually to see the change right away.
- The pixel font is Jersey 10 (SIL Open Font License, see `fonts/OFL.txt`).
