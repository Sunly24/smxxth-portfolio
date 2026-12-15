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
    "javascript",
    "react",
    "python",
    "html-5",
    "css-3",
    "nodejs-icon",
    "google-maps",
    "openapi-icon",
  ])
);
addCollection(pickCollection(simpleIconsData, ["express", "ory"]));
addCollection(
  pickCollection(mdiIcons, [
    "point-of-sale",
    "shield-account",
    "shield-check",
    "code-tags",
  ])
);

/**
 * Official brand logos — same idea as antfu.me (real brand assets in soft chips).
 */
const ICON_MAP = {
  JavaScript: { icon: "logos:javascript" },
  React: { icon: "logos:react" },
  Express: { icon: "simple-icons:express", color: "currentColor" },
  Python: { icon: "logos:python" },
  HTML: { icon: "logos:html-5" },
  CSS: { icon: "logos:css-3" },
  "Node.js": { icon: "logos:nodejs-icon" },
  Maps: { icon: "logos:google-maps" },
  API: { icon: "logos:openapi-icon" },
  POS: { icon: "mdi:point-of-sale", color: "#6366F1" },
  Ory: { icon: "simple-icons:ory", color: "#5528FF" },
  IAM: { icon: "mdi:shield-account", color: "currentColor" },
  Security: { icon: "mdi:shield-check", color: "#16A34A" },
};

export default function TechChip({ label }) {
  const entry = ICON_MAP[label] || { icon: "mdi:code-tags", color: "currentColor" };

  return (
    <span className="tech-chip">
      <Icon
        icon={entry.icon}
        className="tech-chip-icon"
        width="1.1em"
        height="1.1em"
        style={entry.color ? { color: entry.color } : undefined}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
