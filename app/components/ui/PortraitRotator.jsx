"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

const REST_MS = 3200;
const UP_MS = 420;
const DOWN_MS = 520;

function stackTransform(depth) {
  const d = Math.min(depth, 2);
  return {
    y: `${d * 8}px`,
    scale: 1 - d * 0.035,
    rotate: 0,
    z: 12 - d,
  };
}

export default function PortraitRotator({ photos }) {
  const count = photos.length;
  const [front, setFront] = useState(0);
  const [phase, setPhase] = useState("rest");

  useEffect(() => {
    if (count < 2) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timers = [];
    let cancelled = false;

    const later = (fn, ms) => {
      timers.push(
        window.setTimeout(() => {
          if (!cancelled) fn();
        }, ms)
      );
    };

    const cycle = () => {
      if (cancelled) return;
      if (reduce) {
        setFront((current) => (current + 1) % count);
        later(cycle, REST_MS);
        return;
      }

      setPhase("up");
      later(() => {
        setPhase("down");
        later(() => {
          setFront((current) => (current + 1) % count);
          setPhase("rest");
          later(cycle, REST_MS);
        }, DOWN_MS);
      }, UP_MS);
    };

    later(cycle, REST_MS);
    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [count]);

  return (
    <div className="relative overflow-hidden pb-4">
      <div className="relative aspect-[3/4] overflow-hidden">
        {photos.map((photo, index) => {
          const depth = (index - front + count) % count;
          let pose = stackTransform(phase === "down" && depth > 0 ? depth - 1 : depth);

          let opacity = 1;
          if (phase === "up" && depth === 0) {
            pose = { y: "0%", scale: 0.96, rotate: -1.5, z: 30 };
            opacity = 0;
          } else if (phase === "down" && depth === 0) {
            pose = { ...stackTransform(2), z: 1 };
          }

          return (
            <div
              key={photo.src}
              className="absolute inset-0 overflow-hidden bg-[var(--accent-soft)] shadow-[0_10px_24px_rgba(0,0,0,0.16)] transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                zIndex: pose.z,
                opacity,
                transform: `translateY(${pose.y}) scale(${pose.scale}) rotate(${pose.rotate}deg)`,
              }}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                preload={index === 0}
                sizes="(min-width: 1024px) 280px, 250px"
                className="object-cover"
                style={{ objectPosition: photo.position || "center" }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
