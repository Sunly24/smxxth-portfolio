import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  profile,
  portraits,
  navLinks,
  about,
  experience,
  projects,
} from "../app/data/content.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const publicDir = path.join(rootDir, "public");
const componentsDir = path.join(rootDir, "app", "components");

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidHttpsUrl(value) {
  if (!isNonEmptyString(value)) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function extractObjectKeys(source, variableName) {
  const regex = new RegExp(`const\\s+${variableName}\\s*=\\s*\\{([\\s\\S]*?)\\n\\};`);
  const match = source.match(regex);
  assert.ok(match, `Could not locate object literal for ${variableName}`);
  const keys = new Set();
  for (const line of match[1].split("\n")) {
    const keyMatch = line.match(/^\s*(?:"([^"]+)"|'([^']+)'|([A-Za-z_$][\w$]*))\s*:/);
    if (keyMatch) {
      keys.add(keyMatch[1] || keyMatch[2] || keyMatch[3]);
    }
  }
  return keys;
}

function walkFiles(dir, predicate) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, predicate));
    } else if (predicate(fullPath)) {
      results.push(fullPath);
    }
  }
  return results;
}

describe("public assets", () => {
  it("resolves resume, portraits, and project images to non-empty files in public/", () => {
    const assetPaths = [
      profile.resume,
      ...portraits.map((p) => p.src),
      ...projects.map((p) => p.image),
    ];

    for (const assetPath of assetPaths) {
      assert.ok(
        isNonEmptyString(assetPath) && assetPath.startsWith("/"),
        `Asset path must start with '/': ${assetPath}`,
      );
      const diskPath = path.join(publicDir, assetPath.slice(1));
      assert.ok(fs.existsSync(diskPath), `Missing public asset: ${assetPath}`);
      const stat = fs.statSync(diskPath);
      assert.ok(stat.isFile() && stat.size > 0, `Public asset is empty: ${assetPath}`);
    }
  });
});

describe("profile and socials", () => {
  it("has valid required profile fields and email", () => {
    for (const field of ["name", "role", "location", "blurb"]) {
      assert.ok(
        isNonEmptyString(profile[field]),
        `profile.${field} must be a non-empty string`,
      );
    }
    assert.match(profile.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/);
  });

  it("has unique social labels, https URLs, and matching icons in Navbar and SocialRail", () => {
    assert.ok(Array.isArray(profile.socials) && profile.socials.length > 0);

    const seen = new Set();
    for (const social of profile.socials) {
      assert.ok(isNonEmptyString(social.label), "social.label must be non-empty");
      assert.ok(!seen.has(social.label), `Duplicate social label: ${social.label}`);
      seen.add(social.label);
      assert.ok(
        isValidHttpsUrl(social.href),
        `Invalid https URL for social ${social.label}: ${social.href}`,
      );
    }

    const socialIconsSrc = fs.readFileSync(path.join(componentsDir, "ui", "SocialIcons.jsx"), "utf8");
    const sharedIcons = extractObjectKeys(socialIconsSrc, "socialIcons");

    for (const social of profile.socials) {
      assert.ok(
        sharedIcons.has(social.label),
        `ui/SocialIcons.jsx socialIcons missing entry for "${social.label}"`,
      );
    }

    const navbarSrc = fs.readFileSync(path.join(componentsDir, "layout", "Navbar.jsx"), "utf8");
    const socialRailSrc = fs.readFileSync(path.join(componentsDir, "layout", "SocialRail.jsx"), "utf8");
    assert.ok(
      navbarSrc.includes('@/app/components/ui/SocialIcons'),
      "layout/Navbar.jsx must import socialIcons from @/app/components/ui/SocialIcons",
    );
    assert.ok(
      socialRailSrc.includes('@/app/components/ui/SocialIcons'),
      "layout/SocialRail.jsx must import socialIcons from @/app/components/ui/SocialIcons",
    );
  });
});

describe("navigation anchors", () => {
  it("matches every navLinks href to an id attribute in app/components/*.jsx", () => {
    assert.ok(Array.isArray(navLinks) && navLinks.length > 0);

    const componentFiles = walkFiles(componentsDir, (p) => p.endsWith(".jsx"));
    const ids = new Set();
    for (const file of componentFiles) {
      const content = fs.readFileSync(file, "utf8");
      for (const match of content.matchAll(/\bid="([^"]+)"/g)) {
        ids.add(match[1]);
      }
    }

    for (const link of navLinks) {
      assert.ok(
        isNonEmptyString(link.href) && link.href.startsWith("#"),
        `navLink href must start with '#': ${link.href}`,
      );
      const targetId = link.href.slice(1);
      assert.ok(ids.has(targetId), `No component defines id="${targetId}" for navLink "${link.label}"`);
    }
  });
});

describe("skill groups and TechChip icons", () => {
  it("has unique skills and explicit ICON_MAP entries for every skill", () => {
    assert.ok(Array.isArray(about.skillGroups) && about.skillGroups.length > 0);

    const techChipSrc = fs.readFileSync(path.join(componentsDir, "ui", "TechChip.jsx"), "utf8");
    const iconKeys = extractObjectKeys(techChipSrc, "ICON_MAP");
    const seen = new Set();

    for (const group of about.skillGroups) {
      assert.ok(isNonEmptyString(group.label), "skillGroup.label must be non-empty");
      assert.ok(Array.isArray(group.items) && group.items.length > 0, `skillGroup "${group.label}" is empty`);

      for (const skill of group.items) {
        assert.ok(isNonEmptyString(skill), `Empty skill in group "${group.label}"`);
        assert.ok(!seen.has(skill), `Duplicate skill across skillGroups: ${skill}`);
        seen.add(skill);
        assert.ok(
          iconKeys.has(skill),
          `TechChip.jsx ICON_MAP missing explicit entry for "${skill}"`,
        );
      }
    }
  });

  it("does not import full Iconify JSON collections into the client TechChip module", () => {
    const techChipSrc = fs.readFileSync(path.join(componentsDir, "ui", "TechChip.jsx"), "utf8");
    assert.equal(
      techChipSrc.includes("@iconify-json/"),
      false,
      "TechChip.jsx must not import @iconify-json collections; ship only the icons the page uses",
    );
    for (const unused of ["express", "point-of-sale", "shield-account", "shield-check", "Maps", "google-maps"]) {
      assert.equal(
        techChipSrc.includes(unused),
        false,
        `TechChip.jsx still references unused icon "${unused}"`,
      );
    }
  });
});

describe("contact form", () => {
  it("handles submit errors, checks response.ok, and disables the button while sending", () => {
    const contactSrc = fs.readFileSync(path.join(componentsDir, "sections", "Contact.jsx"), "utf8");
    assert.ok(contactSrc.includes("try"), "Contact.jsx must wrap the submit request in try/catch/finally");
    assert.ok(contactSrc.includes("catch"), "Contact.jsx must catch fetch/json failures");
    assert.ok(contactSrc.includes("finally"), "Contact.jsx must clear the in-flight state in finally");
    assert.ok(contactSrc.includes("response.ok"), "Contact.jsx must check response.ok");
    assert.ok(
      /disabled=\{[^}]*submitting/.test(contactSrc) || contactSrc.includes("disabled={submitting}"),
      "Contact.jsx must disable the submit button while the request is in flight",
    );
    assert.equal(
      contactSrc.includes("Missing form key. Add NEXT_PUBLIC_WEB3FORMS_KEY to .env.local"),
      false,
      "Contact.jsx must not show the developer setup message to visitors",
    );
    assert.ok(
      contactSrc.includes("sonlychao169@gmail.com") || contactSrc.includes("profile.email"),
      "Contact.jsx missing-key fallback must point visitors to the profile email",
    );
    assert.ok(contactSrc.includes("useRef"), "Contact.jsx must keep a ref in-flight guard");
    assert.ok(
      contactSrc.includes("submittingRef"),
      "Contact.jsx must guard synchronous resubmits with submittingRef",
    );
    assert.ok(
      /<fieldset[^>]*disabled=\{submitting\}/.test(contactSrc),
      "Contact.jsx must disable form inputs while submitting",
    );
    assert.ok(
      contactSrc.includes("statusRef") && contactSrc.includes("tabIndex={-1}"),
      "Contact.jsx must restore keyboard focus to the status message after submit",
    );
    assert.ok(
      contactSrc.includes("focus-visible:outline"),
      "Contact.jsx status message must keep a visible keyboard focus indicator",
    );
    assert.equal(
      /tabIndex=\{-1\}[\s\S]*outline-none/.test(contactSrc),
      false,
      "Contact.jsx status message must not hide the keyboard focus indicator",
    );
    assert.ok(
      contactSrc.includes("focusLost") && contactSrc.includes("focusInForm"),
      "Contact.jsx must not steal focus if the visitor moved outside the form",
    );
  });
});

describe("theme toggle sync", () => {
  it("applies the root dark class from storage, system preference, and toggle updates", () => {
    const themeSrc = fs.readFileSync(path.join(componentsDir, "layout", "ThemeToggle.jsx"), "utf8");
    assert.ok(
      themeSrc.includes('classList.toggle("dark", theme === "dark")'),
      "ThemeToggle.jsx must toggle the root dark class from the resolved theme",
    );
    assert.ok(themeSrc.includes('addEventListener("storage"'), "ThemeToggle.jsx must listen for cross-tab storage events");
    assert.ok(
      themeSrc.includes("prefers-color-scheme"),
      "ThemeToggle.jsx must listen for prefers-color-scheme changes",
    );
    assert.ok(themeSrc.includes("useEffect"), "ThemeToggle.jsx must sync the root class when the resolved theme changes");
  });
});

describe("projects and experience schema", () => {
  it("validates projects entries", () => {
    assert.ok(Array.isArray(projects) && projects.length > 0);
    const seenTitles = new Set();

    for (const project of projects) {
      assert.ok(isNonEmptyString(project.title), "project.title must be non-empty");
      assert.ok(!seenTitles.has(project.title), `Duplicate project title: ${project.title}`);
      seenTitles.add(project.title);
      assert.ok(
        isValidHttpsUrl(project.link),
        `Invalid https link for project "${project.title}": ${project.link}`,
      );
      if (project.title === "JONGBAN-STORE") {
        assert.equal(
          project.link,
          "https://gitlab.com/sonlychao169/phone_shop",
          "JONGBAN-STORE must link to the GitLab phone_shop repository",
        );
      }
      assert.ok(isNonEmptyString(project.description), `Missing description for "${project.title}"`);
      assert.ok(
        project.imagePosition && typeof project.imagePosition === "object",
        `Missing imagePosition for "${project.title}"`,
      );
      for (const breakpoint of ["mobile", "tablet", "desktop"]) {
        const position = project.imagePosition[breakpoint];
        assert.ok(
          isNonEmptyString(position),
          `Missing ${breakpoint} imagePosition for "${project.title}"`,
        );
      assert.match(
        position,
        /^(?:left|center|right|\d+(?:\.\d+)?%)\s+(?:top|center|bottom|\d+(?:\.\d+)?%)$/,
        `Invalid ${breakpoint} imagePosition for "${project.title}": ${position}`,
      );
      if (project.title === "JONGBAN-STORE" && breakpoint === "mobile") {
        assert.equal(
          position,
          "28% 22%",
          "JONGBAN-STORE mobile crop must shift right far enough to show the whole bag",
        );
      }
      }
      if (project.imageZoom) {
        for (const breakpoint of ["mobile", "tablet", "desktop"]) {
          assert.match(
            String(project.imageZoom[breakpoint] ?? ""),
            /^\d+(?:\.\d+)?$/,
            `Invalid ${breakpoint} imageZoom for "${project.title}"`,
          );
        }
      }
      if (project.imageOrigin) {
        for (const breakpoint of ["mobile", "tablet", "desktop"]) {
          assert.match(
            String(project.imageOrigin[breakpoint] ?? ""),
            /^(?:left|center|right|\d+(?:\.\d+)?%)\s+(?:top|center|bottom|\d+(?:\.\d+)?%)$/,
            `Invalid ${breakpoint} imageOrigin for "${project.title}"`,
          );
        }
      }
      assert.ok(isNonEmptyString(project.tag), `Missing tag for "${project.title}"`);
      assert.ok(isNonEmptyString(project.label), `Missing label for "${project.title}"`);
      assert.ok(
        Array.isArray(project.tech) && project.tech.length > 0,
        `project.tech must be non-empty for "${project.title}"`,
      );
    }
  });

  it("validates experience entries", () => {
    assert.ok(Array.isArray(experience) && experience.length > 0);

    for (const item of experience) {
      for (const field of ["dates", "title", "org"]) {
        assert.ok(isNonEmptyString(item[field]), `experience.${field} must be non-empty`);
      }
      assert.ok(
        Array.isArray(item.bullets) && item.bullets.length > 0 && item.bullets.every(isNonEmptyString),
        `experience.bullets must be non-empty strings for "${item.org}"`,
      );
      assert.ok(
        Array.isArray(item.tech) && item.tech.length > 0 && item.tech.every(isNonEmptyString),
        `experience.tech must be non-empty strings for "${item.org}"`,
      );
    }
  });
});

describe("env example and layout hygiene", () => {
  it("declares every NEXT_PUBLIC_* variable used in app/ inside .env.local.example", () => {
    const gitignore = fs.readFileSync(path.join(rootDir, ".gitignore"), "utf8");
    assert.match(
      gitignore,
      /^\.env\*\s*\n!\.env\.local\.example\s*$/m,
      ".gitignore must un-ignore .env.local.example immediately after .env*",
    );
    const envExample = fs.readFileSync(path.join(rootDir, ".env.local.example"), "utf8");
    assert.match(envExample, /^\s*NEXT_PUBLIC_WEB3FORMS_KEY\s*=/m);
    const declaredVars = new Set(
      [...envExample.matchAll(/^\s*(NEXT_PUBLIC_[A-Z0-9_]+)\s*=/gm)].map((m) => m[1]),
    );

    const appFiles = walkFiles(path.join(rootDir, "app"), (p) => /\.(js|jsx|ts|tsx|mjs)$/.test(p));
    const usedVars = new Set();
    for (const file of appFiles) {
      const src = fs.readFileSync(file, "utf8");
      for (const match of src.matchAll(/process\.env\.(NEXT_PUBLIC_[A-Z0-9_]+)/g)) {
        usedVars.add(match[1]);
      }
    }

    for (const envVar of usedVars) {
      assert.ok(
        declaredVars.has(envVar),
        `${envVar} is referenced in app/ but missing from .env.local.example`,
      );
    }
  });

  it("exports metadata title/description and defines themeInitScript in app/layout.js", () => {
    const layoutSrc = fs.readFileSync(path.join(rootDir, "app", "layout.js"), "utf8");
    assert.ok(layoutSrc.includes("themeInitScript"), "app/layout.js must contain themeInitScript");
    assert.match(
      layoutSrc,
      /export\s+const\s+metadata\s*=\s*\{[\s\S]*?title\s*:\s*["'`][^"'`]+["'`][\s\S]*?\}/,
      "app/layout.js must export metadata with a non-empty title",
    );
    assert.match(
      layoutSrc,
      /export\s+const\s+metadata\s*=\s*\{[\s\S]*?description\s*:\s*["'`][^"'`]+["'`][\s\S]*?\}/,
      "app/layout.js must export metadata with a non-empty description",
    );
  });
});

describe("background effects", () => {
  it("mounts PlumBackground and SwarmLayer in app/layout.js", () => {
    const layoutSrc = fs.readFileSync(path.join(rootDir, "app", "layout.js"), "utf8");
    assert.ok(layoutSrc.includes("<PlumBackground"), "app/layout.js must render <PlumBackground />");
    assert.ok(layoutSrc.includes("<SwarmLayer"), "app/layout.js must render <SwarmLayer />");
  });

  it("guards PlumBackground, SwarmLayer, and SwarmCursor for reduced motion, cleanup, and pointer-events", () => {
    const effectsDir = path.join(componentsDir, "effects");
    const plumSrc = fs.readFileSync(path.join(effectsDir, "PlumBackground.jsx"), "utf8");
    assert.ok(plumSrc.includes('"use client"'), "PlumBackground.jsx must be a Client Component");
    assert.ok(plumSrc.includes("prefers-reduced-motion"), "PlumBackground.jsx must respect prefers-reduced-motion");
    assert.ok(plumSrc.includes("cancelAnimationFrame"), "PlumBackground.jsx must cancel animation frames on cleanup");
    assert.ok(plumSrc.includes("pointer-events-none"), "PlumBackground.jsx must use pointer-events-none");
    assert.ok(plumSrc.includes('aria-hidden="true"'), "PlumBackground.jsx must be aria-hidden");

    const layerSrc = fs.readFileSync(path.join(effectsDir, "SwarmLayer.jsx"), "utf8");
    assert.ok(layerSrc.includes('"use client"'), "SwarmLayer.jsx must be a Client Component");
    assert.ok(layerSrc.includes("(pointer: fine)"), "SwarmLayer.jsx must check (pointer: fine)");
    assert.ok(layerSrc.includes("prefers-reduced-motion"), "SwarmLayer.jsx must respect prefers-reduced-motion");
    assert.ok(layerSrc.includes('pointerEvents: "none"'), 'SwarmLayer.jsx must set pointerEvents: "none"');
    assert.ok(layerSrc.includes("<SwarmCursor"), "SwarmLayer.jsx must render <SwarmCursor />");

    const swarmSrc = fs.readFileSync(path.join(effectsDir, "SwarmCursor.jsx"), "utf8");
    assert.ok(swarmSrc.includes("import './SwarmCursor.css'"), "SwarmCursor.jsx must import ./SwarmCursor.css");
    assert.ok(swarmSrc.includes("cancelAnimationFrame"), "SwarmCursor.jsx must cancel animation frames on cleanup");
    assert.ok(swarmSrc.includes('aria-hidden="true"'), "SwarmCursor.jsx must be aria-hidden");

    const swarmCss = fs.readFileSync(path.join(effectsDir, "SwarmCursor.css"), "utf8");
    assert.ok(swarmCss.includes("pointer-events: none"), "SwarmCursor.css must set pointer-events: none");
  });

  it("defines --plum theme variable for both light and dark modes in app/globals.css", () => {
    const css = fs.readFileSync(path.join(rootDir, "app", "globals.css"), "utf8");
    const matches = css.match(/--plum\s*:/g) || [];
    assert.ok(matches.length >= 2, `Expected at least 2 --plum definitions in globals.css, found ${matches.length}`);
  });
});

describe("codebase structure", () => {
  it("groups app/components/ into effects, layout, sections, and ui with no loose root files", () => {
    const entries = fs
      .readdirSync(componentsDir, { withFileTypes: true })
      .filter((entry) => entry.name !== ".DS_Store");

    for (const entry of entries) {
      assert.ok(entry.isDirectory(), `Unexpected loose file in app/components/: ${entry.name}`);
    }

    const dirs = entries.map((entry) => entry.name).sort();
    assert.deepEqual(dirs, ["effects", "layout", "sections", "ui"]);
  });

  it("has no legacy assets/ directory at the repo root", () => {
    assert.ok(!fs.existsSync(path.join(rootDir, "assets")), "Legacy assets/ directory should not exist");
  });

  it("uses bun.lock without a stray package-lock.json", () => {
    assert.ok(fs.existsSync(path.join(rootDir, "bun.lock")), "Expected bun.lock at repo root");
    assert.ok(
      !fs.existsSync(path.join(rootDir, "package-lock.json")),
      "package-lock.json should not coexist with bun.lock",
    );
  });

  it("pins eslint to an exact version in package.json", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8"));
    assert.match(pkg.devDependencies.eslint, /^\d+\.\d+\.\d+$/);
  });

  it("references every static asset in public/ from app/", () => {
    const publicFiles = walkFiles(publicDir, (p) => path.basename(p) !== ".DS_Store");
    const appSources = walkFiles(path.join(rootDir, "app"), (p) => /\.(js|jsx|ts|tsx|mjs|css)$/.test(p))
      .map((file) => fs.readFileSync(file, "utf8"))
      .join("\n");

    for (const file of publicFiles) {
      const webPath = `/${path.relative(publicDir, file).split(path.sep).join("/")}`;
      assert.ok(appSources.includes(webPath), `Unreferenced public asset: ${webPath}`);
    }
  });
});

describe("navbar, portrait, and gallery UI", () => {
  it("renders a currentColor SUNLY wordmark instead of the navy logo image", () => {
    const navbarSrc = fs.readFileSync(path.join(componentsDir, "layout", "Navbar.jsx"), "utf8");
    assert.ok(navbarSrc.includes("SUNLY"), "Navbar.jsx must render the SUNLY wordmark");
    assert.ok(navbarSrc.includes("currentColor"), "Navbar wordmark must use currentColor for theme contrast");
    assert.ok(navbarSrc.includes("#ef2b2b"), "Navbar wordmark must keep the red dot");
    assert.ok(!navbarSrc.includes("/logo.png"), "Navbar.jsx must not use the navy logo.png asset");
    assert.ok(navbarSrc.includes('href="/#top"'), "Navbar.jsx logo must target /#top");
    assert.ok(navbarSrc.includes("window.scrollTo(0, 0)"), "Navbar.jsx logo must scroll to the top when already on /");
  });

  it("exposes a mobile section menu with aria-expanded and aria-controls", () => {
    const navbarSrc = fs.readFileSync(path.join(componentsDir, "layout", "Navbar.jsx"), "utf8");
    assert.ok(navbarSrc.includes("aria-expanded={menuOpen}"), "Navbar.jsx must set aria-expanded on the mobile menu button");
    assert.ok(navbarSrc.includes("aria-controls={menuId}"), "Navbar.jsx must set aria-controls on the mobile menu button");
    assert.ok(navbarSrc.includes("Open menu"), "Navbar.jsx must label the closed mobile menu button");
    assert.match(
      navbarSrc,
      /event\.key !== "Escape"[\s\S]*setMenuOpen\(false\)/,
      "Navbar.jsx must close the mobile menu on Escape",
    );
    assert.ok(navbarSrc.includes("md:hidden"), "Navbar.jsx must keep the mobile menu control below the md breakpoint");
  });

  it("wraps unlayered anchor color in @layer base and highlights the active section", () => {
    const css = fs.readFileSync(path.join(rootDir, "app", "globals.css"), "utf8");
    assert.match(
      css,
      /@layer\s+base\s*\{[\s\S]*a\s*\{[\s\S]*color:\s*inherit;/,
      "globals.css must wrap a { color: inherit } in @layer base",
    );
    const navbarSrc = fs.readFileSync(path.join(componentsDir, "layout", "Navbar.jsx"), "utf8");
    assert.ok(navbarSrc.includes("underline"), "Navbar.jsx must highlight the active section link");
    assert.ok(navbarSrc.includes('aria-current={isActive ? "true" : undefined}'), "Navbar.jsx must mark the active section link");
    assert.ok(navbarSrc.includes("text-[var(--fg-muted)]"), "Navbar.jsx inactive links must use the muted foreground for contrast");
    assert.ok(navbarSrc.includes("scrollHeight"), "Navbar.jsx must activate the last section at the bottom of the page");
    assert.ok(navbarSrc.includes('href={`/${link.href}`}'), "Navbar.jsx section links must work from the 404 page");
    assert.ok(navbarSrc.includes("presentIds.length === 0"), "Navbar.jsx must not highlight a section on pages without those sections");
    assert.ok(navbarSrc.includes("overflow-y-auto"), "Navbar.jsx mobile menu must scroll on short screens");
    assert.ok(navbarSrc.includes("flex-wrap"), "Navbar.jsx must wrap controls when large text no longer fits");
    assert.ok(navbarSrc.includes("min-w-0"), "Navbar.jsx must allow the header row to shrink within the viewport");
    assert.ok(navbarSrc.includes("max-h-dvh"), "Navbar.jsx must keep the open mobile menu inside the viewport when the header wraps");
    assert.equal(
      navbarSrc.includes("100dvh-4.5rem"),
      false,
      "Navbar.jsx must not size the mobile menu from a fixed header height",
    );
  });

  it("keeps the contact email, about cards, and background canvas from forcing horizontal overflow", () => {
    const contactSrc = fs.readFileSync(path.join(componentsDir, "sections", "Contact.jsx"), "utf8");
    const aboutSrc = fs.readFileSync(path.join(componentsDir, "sections", "About.jsx"), "utf8");
    const plumSrc = fs.readFileSync(path.join(componentsDir, "effects", "PlumBackground.jsx"), "utf8");
    const css = fs.readFileSync(path.join(rootDir, "app", "globals.css"), "utf8");

    assert.ok(contactSrc.includes("<wbr"), "Contact.jsx email address must be allowed to break at the @");
    assert.equal(contactSrc.includes("break-all"), false, "Contact.jsx email address must not break mid-word with break-all");
    assert.ok(contactSrc.includes("max-w-full"), "Contact.jsx email link must stay within the viewport width");
    assert.ok(contactSrc.includes("mailto:"), "Contact.jsx must keep the mailto link");
    assert.ok(aboutSrc.includes("min-w-0"), "About.jsx Skills and Additional Information cards must be allowed to shrink");
    assert.ok(aboutSrc.includes("Additional Information"), "About.jsx must keep the Additional Information heading");
    assert.equal(
      /Additional Information[\s\S]{0,40}break-words/.test(aboutSrc) || aboutSrc.includes('break-words">Additional Information'),
      false,
      "About.jsx Additional Information heading must wrap between words",
    );
    assert.ok(
      plumSrc.includes("document.documentElement.clientWidth"),
      "PlumBackground.jsx must size the canvas to the layout viewport width",
    );
    assert.equal(
      /width\s*=\s*window\.innerWidth/.test(plumSrc),
      false,
      "PlumBackground.jsx must not size the canvas from window.innerWidth",
    );
    assert.match(
      css,
      /\.tech-chip\s*\{[^}]*max-width:\s*100%/,
      "skill chips must stay within their card",
    );
    assert.match(
      css,
      /\.tech-chip-label\s*\{[^}]*overflow-wrap:\s*break-word/,
      "a skill chip label may wrap only when the word is wider than the chip",
    );
    assert.equal(
      /\.tech-chip(?:-label)?\s*\{[^}]*break-all/.test(css),
      false,
      "skill chips must not break labels with break-all",
    );
    assert.equal(
      css.includes("scrollbar-gutter"),
      false,
      "globals.css must not reserve a scrollbar gutter that shifts the normal layout",
    );
  });

  it("keeps the hero portrait animation clipped inside its frame", () => {
    const src = fs.readFileSync(path.join(componentsDir, "ui", "PortraitRotator.jsx"), "utf8");
    assert.ok(src.includes("overflow-hidden"), "PortraitRotator.jsx must clip the portrait animation");
    assert.ok(!src.includes('y: "-46%"'), "PortraitRotator.jsx must not lift the photo outside its frame");
    assert.ok(!src.includes("pb-4"), "PortraitRotator.jsx must keep the photo frame flush with the portrait");
  });

  it("keeps Up Close gallery art sharp and uses a near-solid scrim instead of blur", () => {
    const rawSrc = fs.readFileSync(path.join(componentsDir, "sections", "UpClose.jsx"), "utf8");
    const rawCss = fs.readFileSync(path.join(rootDir, "app", "globals.css"), "utf8");
    const src = rawSrc.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    const css = rawCss.replace(/\/\*[\s\S]*?\*\//g, "");
    assert.ok(src.includes("upclose-glass"), "UpClose.jsx must place gallery text on a readable panel");
    assert.equal(src.includes("bg-black/90"), false, "UpClose.jsx must not hide the project image behind an opaque black panel");
    assert.match(
      src,
      /uppercase tracking-\[0\.18em\] text-\[#0a0a0a\]/,
      "UpClose.jsx gallery eyebrow must use dark text on the light scrim",
    );
    assert.match(
      src,
      /font-bold tracking-tight text-\[#0a0a0a\]/,
      "UpClose.jsx gallery title must use dark text on the light scrim",
    );
    assert.match(
      src,
      /leading-snug text-\[#0a0a0a\]/,
      "UpClose.jsx gallery description must use dark text on the light scrim",
    );
    assert.equal(
      (src.match(/text-\[#0a0a0a\]/g) || []).length,
      3,
      "UpClose.jsx must set dark text on the eyebrow, title, and description",
    );
    assert.equal(
      src.includes("upclose-glass-rexform"),
      false,
      "UpClose.jsx must use the same near-solid scrim on every gallery card",
    );
    const glassBlock = css.match(/\.upclose-glass\s*\{[\s\S]*?\n\}/);
    assert.ok(glassBlock, "globals.css must include a .upclose-glass rule");
    assert.equal(
      /backdrop-filter\s*:/.test(glassBlock[0]),
      false,
      "gallery copy panel must not blur the project image",
    );
    assert.equal(
      css.includes("backdrop-filter: blur("),
      false,
      "globals.css must not blur gallery art behind the copy",
    );
    assert.match(
      src,
      /pt-6/,
      "UpClose.jsx must keep gallery copy below the faded top of the panel",
    );
    assert.match(
      src,
      /className="[^"]*line-clamp-2[^"]*sm:line-clamp-none[^"]*"/,
      "UpClose.jsx must clamp gallery descriptions only below the small-screen breakpoint",
    );
    assert.match(
      src,
      /className="upclose-art-frame relative w-full overflow-hidden[^"]*"/,
      "UpClose.jsx must give gallery art its own frame so the card can grow with the copy",
    );
    assert.match(
      src,
      /className="upclose-art-zoom absolute inset-0"/,
      "UpClose.jsx must wrap gallery art so a streak crop can zoom without moving the copy",
    );
    assert.match(
      src,
      /"--upclose-zoom-mobile":\s*project\.imageZoom\?\.mobile \?\? "1"/,
      "UpClose.jsx must pass the mobile image zoom to the card",
    );
    assert.match(
      src,
      /"--upclose-origin-mobile":\s*project\.imageOrigin\?\.mobile \?\? "50% 50%"/,
      "UpClose.jsx must pass the mobile image origin to the card",
    );
    assert.match(
      src,
      /"--upclose-pos-mobile":\s*project\.imagePosition\.mobile/,
      "UpClose.jsx must pass the mobile image position to the card",
    );
    assert.match(
      src,
      /"--upclose-pos-tablet":\s*project\.imagePosition\.tablet/,
      "UpClose.jsx must pass the tablet image position to the card",
    );
    assert.match(
      src,
      /"--upclose-pos-desktop":\s*project\.imagePosition\.desktop/,
      "UpClose.jsx must pass the desktop image position to the card",
    );
    assert.match(
      src,
      /className="upclose-art object-cover/,
      "UpClose.jsx must render the positioned gallery image",
    );
    assert.match(
      src,
      /className="upclose-card[^"]*self-stretch[^"]*"/,
      "UpClose.jsx gallery cards must fill the stretched row height",
    );
    assert.equal(
      /className="upclose-card[^"]*\boverflow-hidden\b/.test(src),
      false,
      "UpClose.jsx gallery cards must not clip copy with overflow-hidden",
    );
    assert.equal(
      /className="upclose-card[^"]*(?:\bh-\[|\bmax-h-|\bh-screen\b)/.test(src),
      false,
      "UpClose.jsx gallery cards must not use a fixed height or max-height",
    );
    const cardRule = css.match(/\.upclose-card\s*\{[^}]*\}/);
    assert.equal(
      cardRule ? /(?:^|[^-])(?:max-)?height\s*:/.test(cardRule[0]) : false,
      false,
      "gallery cards must not set a fixed height or max-height",
    );
    assert.match(
      src,
      /upclose-track flex items-stretch/,
      "UpClose.jsx must stretch gallery cards in a row to the same height",
    );
    assert.match(
      src,
      /<h3 className="[^"]*break-words[^"]*"/,
      "UpClose.jsx gallery titles must wrap instead of running into the card padding",
    );
    assert.match(
      src,
      /var\(--upclose-pos-mobile,\s*50%\s+50%\)/,
      "UpClose.jsx must fall back when the mobile image position is missing",
    );
    assert.match(
      src,
      /var\(--upclose-pos-tablet,\s*50%\s+50%\)/,
      "UpClose.jsx must fall back when the tablet image position is missing",
    );
    assert.match(
      src,
      /var\(--upclose-pos-desktop,\s*50%\s+50%\)/,
      "UpClose.jsx must fall back when the desktop image position is missing",
    );
    assert.match(
      css,
      /\.upclose-art\s*\{[^}]*object-position:\s*var\(--upclose-pos-mobile,\s*50%\s+50%\)/,
      "gallery art must use the mobile image position",
    );
    assert.match(
      css,
      /@media\s*\(max-width:\s*359px\)\s*\{[\s\S]*?\[data-project="JONGBAN"\]\s*\.upclose-art\s*\{[^}]*object-position:\s*18%\s+22%/,
      "narrow phones must keep the full JONGBAN logo in view",
    );
    assert.match(
      css,
      /@media\s*\(min-width:\s*640px\)\s*\{[\s\S]*?\.upclose-art\s*\{[^}]*object-position:\s*var\(--upclose-pos-tablet,\s*50%\s+50%\)/,
      "gallery art must use the tablet image position from 640px",
    );
    assert.match(
      css,
      /@media\s*\(min-width:\s*1024px\)\s*\{[\s\S]*?\.upclose-art\s*\{[^}]*object-position:\s*var\(--upclose-pos-desktop,\s*50%\s+50%\)/,
      "gallery art must use the desktop image position from 1024px",
    );
    assert.match(
      css,
      /\.upclose-art-frame\s*\{[^}]*height:\s*300px/,
      "gallery art frame must keep a stable mobile height",
    );
    assert.match(
      css,
      /\.upclose-art-zoom\s*\{[^}]*transform:\s*scale\(var\(--upclose-zoom-mobile,\s*1\)\)/,
      "gallery art must use the mobile streak zoom",
    );
    assert.match(
      css,
      /@media\s*\(min-width:\s*768px\)\s*\{[\s\S]*?\.upclose-art-zoom\s*\{[^}]*transform:\s*scale\(var\(--upclose-zoom-desktop,\s*1\)\)/,
      "gallery art must drop the streak zoom once the headline crop fits",
    );
    assert.match(
      css,
      /@media\s*\(min-width:\s*1000px\)\s*\{[\s\S]*?\[data-project="REXFORM"\]\s*\.upclose-art\s*\{[^}]*object-position:\s*var\(--upclose-pos-desktop,\s*50%\s+50%\)/,
      "wide tablet Rexform cards must use the desktop crop so the buttons stay above the fade",
    );
    assert.match(
      css,
      /@media\s*\(min-width:\s*1024px\)\s*\{[\s\S]*?\[data-project="DERTAM"\]\s*\.upclose-art-frame\s*\{[^}]*height:\s*340px/,
      "desktop DERTAM art must be tall enough for the phone headlines to clear the fade",
    );
    assert.match(
      glassBlock[0],
      /rgba\(\s*255,\s*255,\s*255,\s*0\s*\)\s*0px/,
      "gallery copy panel must fade in from a transparent top edge",
    );
    assert.match(
      glassBlock[0],
      /rgba\(\s*255,\s*255,\s*255,\s*0\.99\s*\)\s*20px/,
      "gallery copy panel must reach a 0.99 tint before the card copy starts",
    );
    assert.match(
      glassBlock[0],
      /rgba\(\s*255,\s*255,\s*255,\s*0\.99\s*\)\s*100%/,
      "gallery copy panel must keep a 0.99 tint behind the lower copy",
    );
    const glassAlphas = [...glassBlock[0].matchAll(/rgba\(\s*255,\s*255,\s*255,\s*([0-9.]+)\s*\)/g)].map(
      (match) => Number(match[1]),
    );
    assert.ok(glassAlphas.includes(0), "gallery copy panel fade must start at alpha 0");
    for (const alpha of glassAlphas) {
      if (alpha === 0) continue;
      assert.ok(alpha >= 0.9, `gallery copy tint ${alpha} must be at least 0.9 behind the text`);
    }
    const reducedGlass = css.match(
      /@media\s*\(prefers-reduced-transparency:\s*reduce\)\s*\{[\s\S]*?\.upclose-glass\s*\{[\s\S]*?\n\s*\}/,
    );
    assert.ok(reducedGlass, "globals.css must keep a reduced-transparency gallery scrim");
    assert.match(
      reducedGlass[0],
      /background:\s*rgba\(\s*255,\s*255,\s*255,\s*0\.99\s*\)/,
      "reduced-transparency gallery scrim must use the 0.99 tint",
    );
  });
});

describe("hero typewriter", () => {
  it("animates only greeting, name, and headline in Hero.jsx while keeping blurb static", () => {
    const heroSrc = fs.readFileSync(path.join(componentsDir, "sections", "Hero.jsx"), "utf8");
    assert.ok(heroSrc.includes("<HeroTypewriter"), "Hero.jsx must render <HeroTypewriter />");
    assert.ok(heroSrc.includes('greeting="Hi, I\'m"'), "Hero.jsx must pass greeting to HeroTypewriter");
    assert.ok(heroSrc.includes("name={`${profile.name}.`}"), "Hero.jsx must pass name to HeroTypewriter");
    assert.ok(
      heroSrc.includes("headline={`${profile.role} based in ${profile.location}.`}"),
      "Hero.jsx must pass headline to HeroTypewriter",
    );
    assert.ok(heroSrc.includes("{profile.blurb}"), "Hero.jsx must keep profile.blurb rendered outside HeroTypewriter");
  });

  it("guards HeroTypewriter for reduced motion, cleanup, and accessible screen-reader text", () => {
    const src = fs.readFileSync(path.join(componentsDir, "ui", "HeroTypewriter.jsx"), "utf8");
    assert.ok(src.includes('"use client"'), "HeroTypewriter.jsx must be a Client Component");
    assert.ok(src.includes("prefers-reduced-motion"), "HeroTypewriter.jsx must respect prefers-reduced-motion");
    assert.ok(src.includes("clearTimeout"), "HeroTypewriter.jsx must clear timeouts on cleanup");
    assert.ok(src.includes("sr-only"), "HeroTypewriter.jsx must expose full text via sr-only");
    assert.ok(src.includes('aria-hidden="true"'), "HeroTypewriter.jsx must hide animated char spans from screen readers");
    assert.equal(
      /aria-live\s*=\s*["']polite["']/.test(src) || /aria-live\s*=\s*["']assertive["']/.test(src),
      false,
      "HeroTypewriter.jsx must not announce per-character updates to screen readers",
    );
  });
});

function hexToRgb(hex) {
  const value = hex.replace("#", "");
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
}

function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const channel = (component) => {
    const srgb = component / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(foreground, background) {
  const lighter = Math.max(relativeLuminance(foreground), relativeLuminance(background));
  const darker = Math.min(relativeLuminance(foreground), relativeLuminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

function readThemeTokens(css, selector) {
  const block = css.match(new RegExp(`${selector}\\s*\\{([\\s\\S]*?)\\n\\}`));
  assert.ok(block, `Could not locate ${selector} theme block`);
  const tokens = {};
  for (const match of block[1].matchAll(/--([a-z-]+)\s*:\s*(#[0-9a-fA-F]{6})/g)) {
    tokens[match[1]] = match[2];
  }
  return tokens;
}

describe("accessibility, SEO, and UX polish", () => {
  it("raises --fg-faint to WCAG AA contrast while remaining below --fg-muted", () => {
    const css = fs.readFileSync(path.join(rootDir, "app", "globals.css"), "utf8");
    const light = readThemeTokens(css, ":root");
    const dark = readThemeTokens(css, "html\\.dark");

    for (const [name, tokens] of [
      ["light", light],
      ["dark", dark],
    ]) {
      assert.ok(tokens["fg-faint"], `${name} theme must define --fg-faint`);
      assert.ok(tokens["fg-muted"], `${name} theme must define --fg-muted`);
      assert.ok(tokens.bg, `${name} theme must define --bg`);
      const faintContrast = contrastRatio(tokens["fg-faint"], tokens.bg);
      const mutedContrast = contrastRatio(tokens["fg-muted"], tokens.bg);
      assert.ok(
        faintContrast >= 4.5,
        `${name} --fg-faint contrast ${faintContrast.toFixed(2)} must be >= 4.5:1 against --bg`,
      );
      assert.ok(
        faintContrast < mutedContrast,
        `${name} --fg-faint must stay visually quieter than --fg-muted`,
      );
    }
  });

  it("makes Up Close slides semantic links with pause controls and hidden loop copies", () => {
    const src = fs.readFileSync(path.join(componentsDir, "sections", "UpClose.jsx"), "utf8");
    assert.equal(src.includes("window.open"), false, "UpClose.jsx must not open projects with window.open");
    assert.equal(src.includes("<button"), true, "UpClose.jsx must keep a Pause/Play button");
    assert.ok(src.includes('target="_blank"'), "UpClose.jsx slides must be links that open in a new tab");
    assert.ok(src.includes('rel="noopener noreferrer"'), "UpClose.jsx slides must set rel=noopener noreferrer");
    assert.ok(src.includes("href={project.link}"), "UpClose.jsx slides must use the project href");
    assert.ok(src.includes('aria-hidden={duplicate ? "true" : undefined}'), "UpClose.jsx must hide duplicate loop copies");
    assert.ok(src.includes("tabIndex={duplicate || !active ? -1 : 0}"), "UpClose.jsx duplicate links must leave the tab order");
    assert.ok(src.includes("Pause gallery auto-scroll"), "UpClose.jsx must expose a pause control");
    assert.ok(src.includes("Play gallery auto-scroll"), "UpClose.jsx must expose a play control");
    assert.equal(
      src.includes("aria-pressed={autoplayPaused}"),
      false,
      "UpClose.jsx pause control must not combine a changing action label with aria-pressed",
    );
    assert.ok(src.includes("prefers-reduced-motion"), "UpClose.jsx must respect prefers-reduced-motion");
    assert.ok(src.includes("disabled={reducedMotion}"), "UpClose.jsx must disable auto-scroll playback when reduced motion is preferred");
    assert.ok(src.includes("Gallery auto-scroll off"), "UpClose.jsx must not offer Play when reduced motion keeps autoplay off");
    assert.ok(
      src.includes("Math.abs(x) <= Math.abs(y)"),
      "UpClose.jsx must ignore vertical-dominant wheel events so the page can scroll",
    );
    assert.equal(
      src.includes("Over the carousel, both axes step exactly one card per gesture."),
      false,
      "UpClose.jsx must not hijack vertical wheel scrolling",
    );
  });

  it("restores mobile-menu focus on Escape and closes the menu from social links", () => {
    const navbarSrc = fs.readFileSync(path.join(componentsDir, "layout", "Navbar.jsx"), "utf8");
    assert.ok(navbarSrc.includes("menuButtonRef"), "Navbar.jsx must keep a ref to the mobile menu toggle");
    assert.ok(navbarSrc.includes("menuRef"), "Navbar.jsx must keep a ref to the mobile menu");
    assert.ok(
      navbarSrc.includes("menuButtonRef.current?.focus()"),
      "Navbar.jsx must restore focus to the menu toggle when Escape closes the menu",
    );
    assert.ok(
      navbarSrc.includes("restoreMenuFocusRef"),
      "Navbar.jsx must restore toggle focus after the menu has closed",
    );
    assert.ok(
      navbarSrc.includes("focusInsideMenu"),
      "Navbar.jsx must restore toggle focus only when Escape is pressed from inside the menu",
    );
    assert.ok(
      navbarSrc.includes("onClick={closeMenu}"),
      "Navbar.jsx must close the mobile menu when a social link inside it is clicked",
    );
  });

  it("gives icon controls 44px tap targets on small screens and a page-level footer landmark", () => {
    const themeSrc = fs.readFileSync(path.join(componentsDir, "layout", "ThemeToggle.jsx"), "utf8");
    const navbarSrc = fs.readFileSync(path.join(componentsDir, "layout", "Navbar.jsx"), "utf8");
    const workSrc = fs.readFileSync(path.join(componentsDir, "sections", "Work.jsx"), "utf8");
    const pageSrc = fs.readFileSync(path.join(rootDir, "app", "page.js"), "utf8");
    const footerSrc = fs.readFileSync(path.join(componentsDir, "layout", "SiteFooter.jsx"), "utf8");
    const copyrightSrc = fs.readFileSync(path.join(componentsDir, "layout", "FooterCopyright.jsx"), "utf8");
    const contactSrc = fs.readFileSync(path.join(componentsDir, "sections", "Contact.jsx"), "utf8");

    assert.ok(themeSrc.includes("h-11 w-11"), "ThemeToggle.jsx must use a 44px tap target on small screens");
    assert.ok(navbarSrc.includes("h-11 w-11"), "Navbar.jsx social icon links must use 44px tap targets");
    assert.ok(workSrc.includes("h-11 w-11"), "Work.jsx project icon links must use 44px tap targets");
    assert.ok(pageSrc.includes("<SiteFooter"), "app/page.js must render the site footer outside main");
    assert.ok(footerSrc.includes("<FooterCopyright"), "SiteFooter.jsx must render the client copyright footer");
    assert.ok(copyrightSrc.includes("<footer"), "FooterCopyright.jsx must use a footer landmark");
    assert.equal(contactSrc.includes("<footer"), false, "Contact.jsx must not nest the page footer inside the contact section");
  });

  it("renders the footer copyright year from the current date without a stale static year", () => {
    const footerSrc = fs.readFileSync(path.join(componentsDir, "layout", "SiteFooter.jsx"), "utf8");
    const copyrightSrc = fs.readFileSync(path.join(componentsDir, "layout", "FooterCopyright.jsx"), "utf8");
    const css = fs.readFileSync(path.join(rootDir, "app", "globals.css"), "utf8");
    assert.equal(
      footerSrc.includes('"use client"'),
      false,
      "SiteFooter.jsx must stay a Server Component so the build year is computed on the server",
    );
    assert.match(
      footerSrc,
      /const buildYear = new Date\(\)\.getFullYear\(\);/,
      "SiteFooter.jsx must compute the build year on the server",
    );
    assert.match(
      footerSrc,
      /<FooterCopyright buildYear=\{buildYear\} \/>/,
      "SiteFooter.jsx must pass the build year to the client footer",
    );
    assert.ok(copyrightSrc.includes('"use client"'), "FooterCopyright.jsx must be a Client Component so the year can update after static prerender");
    assert.ok(
      copyrightSrc.includes("useSyncExternalStore"),
      "FooterCopyright.jsx must use useSyncExternalStore so the client year does not hydrate-mismatch the static HTML",
    );
    assert.match(
      copyrightSrc,
      /function getClientYear\(\)\s*\{[\s\S]*?return new Date\(\)\.getFullYear\(\);/,
      "FooterCopyright.jsx must update the copyright to the visitor's current year on the client",
    );
    assert.match(
      copyrightSrc,
      /const getServerYear = useCallback\(\(\) => buildYear, \[buildYear\]\);/,
      "FooterCopyright.jsx getServerYear must return the fixed build-year prop on both server and client",
    );
    assert.equal(
      /getServerYear[\s\S]{0,80}new Date\(/.test(copyrightSrc),
      false,
      "FooterCopyright.jsx getServerYear must not call new Date()",
    );
    assert.equal(
      copyrightSrc.includes("return null"),
      false,
      "FooterCopyright.jsx must not leave the server-rendered year empty",
    );
    assert.equal(
      copyrightSrc.includes("min-w-[4ch]"),
      false,
      "FooterCopyright.jsx must not reserve extra year width that gaps the copyright name",
    );
    assert.equal(
      /©\s*2026/.test(copyrightSrc) || copyrightSrc.includes("2026 Sunly"),
      false,
      "FooterCopyright.jsx must not hardcode a copyright year",
    );
    assert.ok(copyrightSrc.includes("Sunly Chao"), "FooterCopyright.jsx must keep the copyright name");
    assert.ok(
      copyrightSrc.includes("site-footer"),
      "FooterCopyright.jsx must keep an opaque backing so decorative art does not cover the copyright",
    );
    const footerBlock = css.match(/\.site-footer\s*\{[\s\S]*?\n\}/);
    assert.ok(footerBlock, "globals.css must define the footer backing styles");
    assert.match(
      footerBlock[0],
      /background-color:\s*var\(--bg\)/,
      "footer backing must use the theme background so copyright stays readable in light and dark mode",
    );
    assert.match(
      footerBlock[0],
      /z-index:\s*0\s*;/,
      "footer must use the lowest stacking value that still sits above the background layers",
    );
  });

  it("exports metadataBase, Open Graph, Twitter, robots, sitemap, and a themed 404 page", () => {
    const layoutSrc = fs.readFileSync(path.join(rootDir, "app", "layout.js"), "utf8");
    assert.ok(
      layoutSrc.includes('metadataBase: new URL("https://smxxth-portfolio.vercel.app")'),
      "app/layout.js must set metadataBase to the production URL",
    );
    assert.ok(layoutSrc.includes("openGraph"), "app/layout.js must export Open Graph metadata");
    assert.ok(layoutSrc.includes("twitter"), "app/layout.js must export Twitter metadata");

    const robotsSrc = fs.readFileSync(path.join(rootDir, "app", "robots.js"), "utf8");
    assert.ok(robotsSrc.includes("https://smxxth-portfolio.vercel.app"), "app/robots.js must reference the production host");
    assert.ok(robotsSrc.includes("sitemap.xml"), "app/robots.js must point at the sitemap");

    const sitemapSrc = fs.readFileSync(path.join(rootDir, "app", "sitemap.js"), "utf8");
    assert.ok(sitemapSrc.includes("https://smxxth-portfolio.vercel.app"), "app/sitemap.js must list the production URL");

    const notFoundSrc = fs.readFileSync(path.join(rootDir, "app", "not-found.js"), "utf8");
    assert.ok(notFoundSrc.includes("Page not found"), "app/not-found.js must explain the missing page");
    assert.ok(notFoundSrc.includes('href="/"'), "app/not-found.js must link back home");
    assert.ok(notFoundSrc.includes("Back to home"), "app/not-found.js must label the home link clearly");
    assert.ok(
      notFoundSrc.includes("focus-visible:ring-2") && notFoundSrc.includes("focus-visible:ring-[var(--fg)]"),
      "app/not-found.js Back to home CTA must show a theme-token focus-visible ring",
    );
  });
});
