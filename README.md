# Chao Sunly — Portfolio

Personal portfolio site for Chao Sunly, a Mobile & Web Developer based in Phnom Penh. It is a single-page site with a hero (typewriter intro, rotating portrait, and links to view work or download the resume), About, Experience, Work, a project gallery with pause/play auto-scroll, and a contact form that sends messages through Web3Forms. It supports light and dark themes, a mobile section menu, and includes `robots.txt`, `sitemap.xml`, and a themed 404 page.

**Live site:** https://smxxth-portfolio.vercel.app

## Tech stack

- [Next.js](https://nextjs.org/) 16.5.3 (App Router)
- [React](https://react.dev/) 19.1.0 and React DOM 19.1.0
- [Tailwind CSS](https://tailwindcss.com/) 4.3.5 (via `@tailwindcss/postcss` 4.3.5)
- [Bun](https://bun.sh/) as the package manager and test runner (`bun.lock`)
- [ESLint](https://eslint.org/) 10.17.0 with `eslint-config-next` 16.5.3 (flat config)
- [`@vercel/speed-insights`](https://vercel.com/docs/speed-insights) ^1.3.1
- Icons: `@iconify/react` ^6.0.5 and `lucide-react` ^1.92.0
- Fonts: DM Sans and IBM Plex Mono via `next/font/google`

## Getting started

Install [Bun](https://bun.sh/), then from the repository root:

```bash
bun install
cp .env.local.example .env.local
```

Open `.env.local` and set the Web3Forms access key used by the contact form:

```bash
NEXT_PUBLIC_WEB3FORMS_KEY=your_web3forms_access_key
```

If `NEXT_PUBLIC_WEB3FORMS_KEY` is empty, the contact form does not send and instead tells visitors to email directly.

Start the development server:

```bash
bun run dev
```

## Scripts

| Command | Runs | Purpose |
| --- | --- | --- |
| `bun run dev` | `next dev` | Start the development server |
| `bun run check` | `bun run lint && bun test` | Run lint and tests together |
| `bun run lint` | `eslint` | Lint the project |
| `bun test` | `bun test` | Run the tests in `tests/` |
| `bun run build` | `next build` | Create a production build |
| `bun start` | `next start` | Serve the production build |

## Project structure

```
app/
  components/
    effects/     Background effects (PlumBackground, SwarmCursor, SwarmLayer)
    layout/      Navbar, SiteFooter, SocialRail, ThemeToggle
    sections/    Hero, About, Experience, Work, UpClose (project gallery), Contact
    ui/          HeroTypewriter, PortraitRotator, SocialIcons, TechChip
  data/          Site content (content.js) and tech icon data (techIcons.js)
  globals.css    Global styles and theme variables
  layout.js      Root layout, metadata, theme initialization, Speed Insights
  page.js        Home page
  not-found.js   Themed 404 page
  robots.js      Generates robots.txt
  sitemap.js     Generates sitemap.xml
public/          Resume PDF, portrait, photos, and project images
tests/           Tests run by `bun test` (portfolio.test.mjs)
.cursor/skills/verify-portfolio/   Helper skill for driving the site in a browser and recording proof
```

Site text and links (profile, navigation, about, experience, projects) live in `app/data/content.js`. The `@/*` import alias maps to the repository root (`jsconfig.json`).

## Deployment

The site is deployed on Vercel at https://smxxth-portfolio.vercel.app.

Before building on Vercel, add `NEXT_PUBLIC_WEB3FORMS_KEY` under the Vercel project's environment variables. Variables prefixed with `NEXT_PUBLIC_` are inlined into the client bundle at build time, so redeploy after adding or changing the key. Without it, the deployed contact form shows the email fallback instead of sending.
