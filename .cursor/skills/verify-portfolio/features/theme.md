# Theme

Theme lets a visitor switch the portfolio between light and dark and keeps that choice after reload.

## Sub-features

- `theme-toggle` switches the page between light and dark.
- `theme-persist` restores the chosen theme after a reload.

## How to get to it (user POV)

- Choose the theme button in the header. After the page mounts, its name is `Switch to dark mode` or `Switch to light mode`.

## Driving it with the browser

Preconditions:

- `control-portfolio doctor` reports `ok`.
- The theme button's accessible name is no longer `Toggle theme`.

- **Read the current theme.** Note whether `html` has class `dark` and the button name.
- **Switch theme.** Choose the theme button. If it was light, `html` gains class `dark` and the button becomes `Switch to light mode`. If it was dark, the reverse happens.
- **Reload.** Reload `/`. The same `dark` class and button name are still present.
- **Proof.** Save a screenshot after the switch, with the header visible, and record the `dark` class result.

## Gotchas

- The first paint can follow the system preference. Assert the change from the state before the click, not from an assumed light start.
- `localStorage` key `theme` is `light` or `dark` after a toggle. A reload that ignores it is a failure.
- Right after reload the button can still be named `Toggle theme` and `html` may not have settled. Wait until the name is `Switch to light mode` or `Switch to dark mode` before asserting persistence.
- If a browser click does not change the theme, lock the browser tab and click again. A click on an unlocked background tab can report success without toggling.
