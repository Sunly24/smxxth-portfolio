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
  });

  it("exposes a mobile section menu with aria-expanded and aria-controls", () => {
    const navbarSrc = fs.readFileSync(path.join(componentsDir, "layout", "Navbar.jsx"), "utf8");
    assert.ok(navbarSrc.includes("aria-expanded={menuOpen}"), "Navbar.jsx must set aria-expanded on the mobile menu button");
    assert.ok(navbarSrc.includes("aria-controls={menuId}"), "Navbar.jsx must set aria-controls on the mobile menu button");
    assert.ok(navbarSrc.includes("Open menu"), "Navbar.jsx must label the closed mobile menu button");
    assert.ok(navbarSrc.includes('event.key === "Escape"'), "Navbar.jsx must close the mobile menu on Escape");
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
    assert.ok(navbarSrc.includes("overflow-y-auto"), "Navbar.jsx mobile menu must scroll on short screens");
  });

  it("keeps the hero portrait animation clipped inside its frame", () => {
    const src = fs.readFileSync(path.join(componentsDir, "ui", "PortraitRotator.jsx"), "utf8");
    assert.ok(src.includes("overflow-hidden"), "PortraitRotator.jsx must clip the portrait animation");
    assert.ok(!src.includes('y: "-46%"'), "PortraitRotator.jsx must not lift the photo outside its frame");
    assert.ok(!src.includes("pb-4"), "PortraitRotator.jsx must keep the photo frame flush with the portrait");
  });

  it("uses a bottom-up scrim so Up Close gallery text stays readable", () => {
    const src = fs.readFileSync(path.join(componentsDir, "sections", "UpClose.jsx"), "utf8");
    assert.ok(src.includes("bg-black/90"), "UpClose.jsx must place gallery text on a dark metadata panel");
    assert.ok(src.includes("bg-gradient-to-t"), "UpClose.jsx must use a bottom-up scrim");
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
  });
});
