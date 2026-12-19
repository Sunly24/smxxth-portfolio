"use client";

import { useEffect, useState } from "react";
import SwarmCursor from "./SwarmCursor";

const FINE_POINTER = "(hover: hover) and (pointer: fine)";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** Site-wide React Bits swarm behind page content. Desktop pointers only; follows the html.dark theme. */
export default function SwarmLayer() {
  const [enabled, setEnabled] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia(FINE_POINTER);
    const reduce = window.matchMedia(REDUCED_MOTION);
    const root = document.documentElement;

    const sync = () => {
      setEnabled(fine.matches && !reduce.matches);
      setDark(root.classList.contains("dark"));
    };

    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    fine.addEventListener("change", sync);
    reduce.addEventListener("change", sync);

    return () => {
      observer.disconnect();
      fine.removeEventListener("change", sync);
      reduce.removeEventListener("change", sync);
    };
  }, []);

  if (!enabled) return null;

  return (
    <SwarmCursor
      count={500}
      size={3.4}
      spread={90}
      swirl={0.5}
      clickEffect="pulse"
      idle="hide"
      targets=""
      lightMode={!dark}
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, zIndex: -5, pointerEvents: "none" }}
    />
  );
}
