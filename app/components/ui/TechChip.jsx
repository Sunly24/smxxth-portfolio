"use client";

import { useLayoutEffect, useRef } from "react";
import { Icon } from "@iconify/react";
import { TECH_ICON_FALLBACK, TECH_ICONS } from "@/app/data/techIcons";

/**
 * Official brand logos — same idea as antfu.me (real brand assets in soft chips).
 */
const ICON_MAP = {
  TypeScript: { icon: TECH_ICONS.TypeScript },
  React: { icon: TECH_ICONS.React },
  NextJS: { icon: TECH_ICONS.NextJS },
  Python: { icon: TECH_ICONS.Python },
  Laravel: { icon: TECH_ICONS.Laravel },
  Postgres: { icon: TECH_ICONS.Postgres },
  Rust: { icon: TECH_ICONS.Rust },
  Git: { icon: TECH_ICONS.Git },
  Docker: { icon: TECH_ICONS.Docker },
  AWS: { icon: TECH_ICONS.AWS },
  Ory: { icon: TECH_ICONS.Ory, color: "#5528FF" },
  Flutter: { icon: TECH_ICONS.Flutter },
  MySQL: { icon: TECH_ICONS.MySQL },
};

export default function TechChip({ label }) {
  const entry = ICON_MAP[label] || {
    icon: TECH_ICON_FALLBACK,
    color: "currentColor",
  };

  const chipRef = useRef(null);

  useLayoutEffect(() => {
    const chip = chipRef.current;
    if (!chip) return undefined;

    const update = () => {
      chip.classList.remove("tech-chip-wrap");
      const label = chip.querySelector(".tech-chip-label");
      const chipBox = chip.getBoundingClientRect();
      const labelBox = label?.getBoundingClientRect();
      const padRight = parseFloat(getComputedStyle(chip).paddingRight) || 0;
      const labelOutside =
        !!labelBox && labelBox.right > chipBox.right - padRight + 0.5;
      if (chip.scrollWidth > chip.clientWidth + 0.5 || labelOutside) {
        chip.classList.add("tech-chip-wrap");
      }
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(chip);
    if (chip.parentElement) observer.observe(chip.parentElement);
    const mutation = new MutationObserver(update);
    mutation.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["style", "class"],
    });
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      mutation.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [label]);

  return (
    <span ref={chipRef} className="tech-chip">
      <Icon
        icon={entry.icon}
        className="tech-chip-icon"
        height="1.15em"
        style={entry.color ? { color: entry.color } : undefined}
        aria-hidden="true"
      />
      <span className="tech-chip-label">{label}</span>
    </span>
  );
}
