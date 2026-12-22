# Section navigation

Section navigation lets a visitor jump between About, Experience, Work, and Contact, and return to the hero.

## Sub-features

- `nav-about` opens the About section from the header.
- `nav-work` opens Work from the header and from `View work`.
- `nav-home` returns to the hero from the logo.

## How to get to it (user POV)

- Choose `About`, `Experience`, `Work`, or `Contact` in the header. The header nav is hidden below the `md` breakpoint.
- Choose `View work` under the hero introduction.
- Choose the `SUNLY` logo, named `Home`.

## Driving it with the browser

Preconditions:

- `control-portfolio doctor` reports `ok`.
- Viewport width is at least 768px so `Page sections` is visible.

- **Open About.** Choose `About` in `Page sections`. The About heading is in view and the URL hash is `#about`.
- **Open Work from the hero.** Return with `Home`, then choose `View work`. The Work heading is in view and the hash is `#work`.
- **Return home.** Choose `Home`. The hero section `#top` is in view.
- **Proof.** Save a screenshot and an accessibility snapshot under the run's artifact directory. Both show the section that was opened.

## Gotchas

- Below 768px the section links are not shown. A missing nav is not a failed link if the viewport is narrow.
- Smooth scrolling means the hash can update before the heading is fully in view. Assert the heading, not only the hash.
