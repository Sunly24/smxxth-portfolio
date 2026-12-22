# Skills

Skills shows the About card grouped into Programming, Frameworks, Databases, and Tools.

## Sub-features

- `skills-groups` shows each group label from `about.skillGroups`.
- `skills-chips` shows each skill name in that group.

## How to get to it (user POV)

- Choose `About`, then read the `Skills` card.

## Driving it with the browser

Preconditions:

- `control-portfolio doctor` reports `ok`.

- **Open About.** Choose `About`. The `Skills` label is visible.
- **Read groups.** Each label in `about.skillGroups` is visible, and each item in that group is visible as a chip.
- **Proof.** Save a screenshot of the Skills card. The group labels and chip names match `app/data/content.js`.

## Gotchas

- Chip labels come from content data. Compare against the file, not against an older skill list.
- A chip with no logo still shows its name. A missing name is the failure.
