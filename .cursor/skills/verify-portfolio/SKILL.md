---
name: verify-portfolio
description: Drive the Chao Sunly portfolio web UI and capture proof. Use when verifying navigation, theme, skills, the Up Close gallery, or the contact form.
---

# Verify the portfolio

The primary surface is the single-page Next.js site. A user scrolls one column: hero, About, Experience, Work, Up Close, Contact. There is no login and no database.

## Launch

From the repo root:

```bash
.cursor/skills/verify-portfolio/scripts/control-portfolio launch
```

This daemonizes `bun run dev -- --port 4173` unless `VERIFY_PORT` is set, so the server keeps running after the launch command exits. Ready means `launch` prints `ready http://127.0.0.1:4173` and the home page returns HTML containing `View work`. The hero name is typed in, so wait until the heading text `Chao Sunly.` is visible before judging the hero.

Do not reuse a server already listening on that port. `launch` exits if the port is taken.

Teardown:

```bash
.cursor/skills/verify-portfolio/scripts/control-portfolio stop
```

## Doctor

```bash
.cursor/skills/verify-portfolio/scripts/control-portfolio doctor
```

Healthy output is `ok http://127.0.0.1:4173 pid=<pid>`. It fails if nothing is listening, the listener was not started by this helper, or the home page is missing `View work`.

## Drive

Use the browser against `http://127.0.0.1:4173`. Prefer accessible names:

- Nav `Page sections`: links `About`, `Experience`, `Work`, `Contact`
- `Home` returns to the hero
- `View work` jumps to `#work`
- `Download resume` downloads `/Chao-Sunly-Resume.pdf`
- Theme button starts as `Switch to dark mode` or `Switch to light mode` after mount. Before mount its name is `Toggle theme`.
- Gallery region `Project gallery`. A focused project button accepts unmodified `ArrowRight` and `ArrowLeft`.
- Contact fields are labeled `Name`, `Email`, and `Message`. Submit is `Send message`.

Read `features/README.md` before driving, then follow the matching feature file.

## Evidence

Write proof under `/tmp/verify-portfolio/artifacts/<run-id>/`.

- Capture the action and the resulting state, not only the final screen.
- Include an accessibility snapshot and a screenshot that shows the page identity (`SUNLY` logo or the section heading).
- For theme, also record whether `document.documentElement` has class `dark`.
- For contact, do not submit the form during a normal proof. Submit posts to Web3Forms and sends a real message. A fill-only check is not proof that sending works; say so if send was not exercised.
- `bun test` and `bun run build` are not a substitute for driving the page.

## Cleanup

Run `control-portfolio stop`. Kill only the pid recorded by launch, and the listener on the verification port if that pid's child is still bound. Never `pkill` by the name `next` or `node`.

Cleanup does not delete `/tmp/verify-portfolio/artifacts/`.

## Helpers

`scripts/control-portfolio` is executable. Commands: `launch`, `doctor`, `url`, `stop`.
