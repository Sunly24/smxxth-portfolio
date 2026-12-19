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
  it("resolves resume, portraits, project images, and logo to non-empty files in public/", () => {
    const assetPaths = [
      profile.resume,
      "/logo.png",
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

    const navbarSrc = fs.readFileSync(path.join(componentsDir, "Navbar.jsx"), "utf8");
    const socialRailSrc = fs.readFileSync(path.join(componentsDir, "SocialRail.jsx"), "utf8");
    const navbarIcons = extractObjectKeys(navbarSrc, "socialIcons");
    const railIcons = extractObjectKeys(socialRailSrc, "socialIcons");

    for (const social of profile.socials) {
      assert.ok(
        navbarIcons.has(social.label),
        `Navbar.jsx socialIcons missing entry for "${social.label}"`,
      );
      assert.ok(
        railIcons.has(social.label),
        `SocialRail.jsx socialIcons missing entry for "${social.label}"`,
      );
    }
  });
});

describe("navigation anchors", () => {
  it("matches every navLinks href to an id attribute in app/components/*.jsx", () => {
    assert.ok(Array.isArray(navLinks) && navLinks.length > 0);

    const componentFiles = fs
      .readdirSync(componentsDir)
      .filter((name) => name.endsWith(".jsx"));
    const ids = new Set();
    for (const file of componentFiles) {
      const content = fs.readFileSync(path.join(componentsDir, file), "utf8");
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

    const techChipSrc = fs.readFileSync(path.join(componentsDir, "TechChip.jsx"), "utf8");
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
    const envExample = fs.readFileSync(path.join(rootDir, ".env.local.example"), "utf8");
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
