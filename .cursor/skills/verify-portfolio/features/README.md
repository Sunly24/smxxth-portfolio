# Portfolio verification map

This directory is the maintained source for verifying the portfolio. Read this index, then use the matching feature file.

## Baseline preconditions

- Launch with `.cursor/skills/verify-portfolio/scripts/control-portfolio launch`.
- Default URL is `http://127.0.0.1:4173`.
- Run `control-portfolio doctor` and require `ok`.
- Never drive an instance that this run did not start.
- Use a desktop viewport at least 1024px wide when the check needs the section nav or the left social rail. Below `lg`, social links sit in the header instead.

## Driving conventions

- Start from `/` unless a feature says otherwise.
- Prefer accessible names over CSS position.
- The hero heading is typed. Wait for `Chao Sunly.` before asserting hero text.
- Do not submit the contact form unless the run is allowed to send a real Web3Forms message.

## Proof and skip reporting

- Capture the user action and the resulting state.
- Save artifacts under `/tmp/verify-portfolio/artifacts/<run-id>/`.
- Report an unreachable path with the unmet precondition. Do not mark it verified through a different path.

## Feature entry contract

Each feature file uses exactly four H2 sections: `Sub-features`, `How to get to it (user POV)`, `Driving it with the browser`, and `Gotchas`.

## Features

- [Section navigation](./navigate.md) covers the header links, View work, and Home.
- [Theme](./theme.md) covers switching light and dark mode and remembering the choice.
- [Skills](./skills.md) covers the categorized skill chips on About.
- [Up Close](./up-close.md) covers moving the project gallery one card at a time.
- [Contact](./contact.md) covers the form fields and the send boundary.
