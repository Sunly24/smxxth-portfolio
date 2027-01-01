"use client";

import { useEffect, useRef } from "react";

const R180 = Math.PI;
const R90 = Math.PI / 2;
const R15 = Math.PI / 12;
const MIN_BRANCH = 30;
const STEP_LEN = 6;
const FRAME_MS = 1000 / 40;
const MAX_SYNC_STEPS = 200000;

const randomMiddle = () => Math.random() * 0.6 + 0.2;

/** antfu.me-style generative "plum" branches, drawn once per load/resize/theme change. */
export default function PlumBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let steps = [];
    let raf = 0;
    let lastFrame = 0;
    let resizeTimer = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // Size to the layout viewport. Overflow can expand innerWidth and would
      // otherwise keep the decorative canvas too wide.
      width = document.documentElement.clientWidth;
      height = document.documentElement.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const step = (x, y, rad, counter) => {
      const length = Math.random() * STEP_LEN;
      counter.value += 1;
      const nx = x + length * Math.cos(rad);
      const ny = y + length * Math.sin(rad);

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(nx, ny);
      ctx.stroke();

      if (nx < -100 || nx > width + 100 || ny < -100 || ny > height + 100) return;

      const rad1 = rad + Math.random() * R15;
      const rad2 = rad - Math.random() * R15;
      const rate = counter.value <= MIN_BRANCH ? 0.8 : 0.5;
      if (Math.random() < rate) steps.push(() => step(nx, ny, rad1, counter));
      if (Math.random() < rate) steps.push(() => step(nx, ny, rad2, counter));
    };

    const frame = (now) => {
      if (now - lastFrame < FRAME_MS) {
        raf = requestAnimationFrame(frame);
        return;
      }
      lastFrame = now;
      const prev = steps;
      steps = [];
      if (prev.length === 0) {
        raf = 0;
        return;
      }
      for (const fn of prev) {
        if (Math.random() < 0.5) steps.push(fn);
        else fn();
      }
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      resize();
      ctx.clearRect(0, 0, width, height);
      ctx.lineWidth = 1;
      ctx.strokeStyle =
        getComputedStyle(document.documentElement).getPropertyValue("--plum").trim() ||
        "rgba(136, 136, 136, 0.25)";

      steps = [
        () => step(randomMiddle() * width, -5, R90, { value: 0 }),
        () => step(randomMiddle() * width, height + 5, -R90, { value: 0 }),
        () => step(-5, randomMiddle() * height, 0, { value: 0 }),
        () => step(width + 5, randomMiddle() * height, R180, { value: 0 }),
      ];
      if (width < 500) steps = steps.slice(0, 2);

      if (reduceMotion.matches) {
        // Draw the finished tree at once, no animation.
        let guard = 0;
        while (steps.length && guard < MAX_SYNC_STEPS) {
          const prev = steps;
          steps = [];
          for (const fn of prev) fn();
          guard += prev.length;
        }
        steps = [];
        return;
      }

      lastFrame = 0;
      raf = requestAnimationFrame(frame);
    };

    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(start, 200);
    };

    const themeObserver = new MutationObserver(start);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    window.addEventListener("resize", onResize);
    reduceMotion.addEventListener("change", start);
    start();

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(resizeTimer);
      themeObserver.disconnect();
      window.removeEventListener("resize", onResize);
      reduceMotion.removeEventListener("change", start);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full max-w-full"
      style={{
        maskImage: "radial-gradient(circle, transparent, black)",
        WebkitMaskImage: "radial-gradient(circle, transparent, black)",
      }}
    />
  );
}
