"use client";

import { Icon, addCollection } from "@iconify/react";
import { icons as logosIcons } from "@iconify-json/logos";
import { icons as mdiIcons } from "@iconify-json/mdi";
import { icons as simpleIconsData } from "@iconify-json/simple-icons";

function pickCollection(source, names) {
  const icons = {};
  for (const name of names) {
    if (source.icons[name]) icons[name] = source.icons[name];
  }
  return {
    prefix: source.prefix,
    icons,
    width: source.width,
    height: source.height,
  };
}

addCollection(
  pickCollection(logosIcons, [
    "typescript-icon",
    "react",
    "python",
    "google-maps",
    "git-icon",
    "docker-icon",
    "aws",
    "nextjs-icon",
    "laravel",
    "postgresql",
    "rust",
    "flutter-icon",
    "mysql-icon",
  ]),
);
addCollection(pickCollection(simpleIconsData, ["express", "ory"]));
addCollection(
  pickCollection(mdiIcons, [
    "point-of-sale",
    "shield-account",
    "shield-check",
    "code-tags",
  ]),
);

/**
 * Official brand logos — same idea as antfu.me (real brand assets in soft chips).
 */
const ICON_MAP = {
  TypeScript: { icon: "logos:typescript-icon" },
  React: { icon: "logos:react" },
  NextJS: { icon: "logos:nextjs-icon" },
  Python: { icon: "logos:python" },
  Laravel: { icon: "logos:laravel" },
  Postgres: { icon: "logos:postgresql" },
  Rust: { icon: "logos:rust" },
  Git: { icon: "logos:git-icon" },
  Docker: { icon: "logos:docker-icon" },
  AWS: { icon: "logos:aws" },
  Maps: { icon: "logos:google-maps" },
  Ory: { icon: "simple-icons:ory", color: "#5528FF" },
  Flutter: { icon: "logos:flutter-icon" },
  MySQL: { icon: "logos:mysql-icon" },
};

export default function TechChip({ label }) {
  const entry = ICON_MAP[label] || {
    icon: "mdi:code-tags",
    color: "currentColor",
  };

  return (
    <span className="tech-chip">
      <Icon
        icon={entry.icon}
        className="tech-chip-icon"
        height="1.15em"
        style={entry.color ? { color: entry.color } : undefined}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
