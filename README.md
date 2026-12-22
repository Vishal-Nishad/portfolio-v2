# Vishal Nishad — Portfolio

Next.js 16 · React 19 · TypeScript · Tailwind CSS v4 · Motion · Claude (optional AI assistant)

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
```

## Update content

Everything on the site comes from **one file**: [`src/data/portfolio.ts`](src/data/portfolio.ts).

| What | Where in `portfolio.ts` |
|---|---|
| Name, summary, links, resume | `PROFILE` |
| Headline numbers under the hero | `IMPACT_STATS` |
| Skills (cards per category) | `SKILLS` — icons from [icon-sets.iconify.design](https://icon-sets.iconify.design) |
| Education | `EDUCATION` |
| Experience | `EXPERIENCE` |
| Projects + Deep Dive popups | `PROJECTS` |
| Achievements & certifications | `ACHIEVEMENTS` |

Images go in `public/images/` and are referenced as `"/images/<file>"`.

### Adding detail to a Deep Dive

Every project has a `deepDive` object. Besides `overview` and `highlights`, you can add
these optional fields. They show up in the Deep Dive popup when present:

```ts
decisions:  [{ title: "Why a monolith first", detail: "…" }],
challenges: [{ title: "Race conditions on offline sync", detail: "…" }],
learnings:  ["…"],
```

`problem`, `impact` and `metrics` are optional too. Only add numbers you can back up in an interview.

## AI assistant

The **Ask my AI** panel works out of the box in *offline mode*: it answers from `portfolio.ts`.
To get full conversational answers from Claude, set an API key:

```bash
cp .env.example .env.local
# then put your key in ANTHROPIC_API_KEY
```

The model can only use facts from `portfolio.ts`, and the API route rate-limits each visitor.

## Deploy (Vercel, free)

1. Push this folder to a GitHub repo.
2. Import it at [vercel.com/new](https://vercel.com/new). No build settings needed.
3. Optional: add `ANTHROPIC_API_KEY` under Project → Settings → Environment Variables.
4. Update `PROFILE.siteUrl` in `portfolio.ts` to your final URL (used for SEO and the share image).

Link straight to a project's popup with `https://<your-site>/#project=<id>`.

## Hero robot

The hero arm (`src/components/hero/RobotScene.tsx`) is built in code with three.js. There's no 3D model file.
It tracks the cursor with inverse kinematics, runs an autonomous pattern when idle, grips on click,
and pauses rendering when scrolled out of view.

## Easter eggs

- `Ctrl K` opens the command palette.
- Hero → `> terminal` button: try `help`, `projects`, `open 1`, `ask <question>`, `sudo hire vishal`.
