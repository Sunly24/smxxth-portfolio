# Up Close

Up Close is the full-width project gallery. A visitor moves one project card at a time.

## Sub-features

- `upclose-open` shows the gallery with a centered project card.
- `upclose-step` moves exactly one card with an arrow key.
- `upclose-open-project` opens the centered project's link.

## How to get to it (user POV)

- Scroll to the region named `Project gallery`, below Work.
- Focus a project card and press `ArrowRight` or `ArrowLeft`.
- Choose `View project` on the centered card.

## Driving it with the browser

Preconditions:

- `control-portfolio doctor` reports `ok`.
- The gallery has finished its first layout. The track sets `data-carousel-ready="true"`.

- **Open the gallery.** Scroll `Project gallery` into view. One project title is centered.
- **Step one card.** Focus the centered project button and press `ArrowRight`. The centered title changes to the next project. A second press moves one more card, not several.
- **Proof.** Save screenshots before and after the arrow press, showing the centered title.

## Gotchas

- The gallery loops by repeating the project list. The title, not the DOM index, is the user-visible card.
- Modified arrow keys do not move a card. Use an unmodified `ArrowRight`.
- Autoplay also advances one card. Pause by hovering the gallery before asserting a manual step, or the card can move on its own.
- Opening `View project` leaves the site. Do not treat a new tab as the gallery proof.
