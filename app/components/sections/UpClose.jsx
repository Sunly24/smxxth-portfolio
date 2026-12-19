"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { projects } from "@/app/data/content";

const LOOP_COPIES = 3;
const STEP_MS = 520;
const RETURN_MS = 360;
// Quiet period after the last wheel event. Trackpad inertia keeps emitting
// events, so a new card is allowed only once that stream has gone idle and
// the settle animation has finished. One flick — however long — moves one card.
const WHEEL_IDLE_MS = 340;
const WHEEL_THRESHOLD = 16;
const SWIPE_VELOCITY = 0.45;

const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function wheelPixels(event, el) {
  let x = event.deltaX;
  let y = event.deltaY;
  if (event.deltaMode === 1) {
    x *= 16;
    y *= 16;
  } else if (event.deltaMode === 2) {
    x *= el.clientWidth;
    y *= el.clientHeight;
  }
  return { x, y };
}

function scrollLeftToCenter(el, index) {
  const card = el.children[index];
  if (!card) return el.scrollLeft;
  const view = el.getBoundingClientRect();
  const rect = card.getBoundingClientRect();
  const delta = rect.left + rect.width / 2 - (view.left + view.width / 2);
  const next = el.scrollLeft + delta;
  const max = Math.max(0, el.scrollWidth - el.clientWidth);
  return Math.max(0, Math.min(max, next));
}

function cardStride(el) {
  const first = el.children[0];
  const second = el.children[1];
  if (!first) return 1;
  if (!second) return first.getBoundingClientRect().width || 1;
  const a = first.getBoundingClientRect();
  const b = second.getBoundingClientRect();
  const stride = b.left - a.left;
  return stride > 1 ? stride : first.getBoundingClientRect().width || 1;
}

function rubberClamp(dx, limit) {
  const abs = Math.abs(dx);
  if (abs <= limit) return dx;
  const extra = abs - limit;
  return Math.sign(dx) * (limit + extra * 0.15);
}

function pointerVelocity(samples) {
  if (!samples || samples.length < 2) return 0;
  const last = samples[samples.length - 1];
  if (performance.now() - last.t > 80) return 0;
  const first = samples[0];
  const dt = last.t - first.t;
  if (dt <= 0) return 0;
  return (last.x - first.x) / dt;
}

function projectTitleAt(index) {
  const count = projects.length;
  if (!count) return "";
  const normalized = ((index % count) + count) % count;
  return projects[normalized].title;
}

function ProjectSlide({ project, index, active, onCardClick }) {
  return (
    <button
      type="button"
      tabIndex={active ? 0 : -1}
      aria-current={active ? "true" : undefined}
      onClick={(event) => onCardClick(event, project.link)}
      onDragStart={(event) => event.preventDefault()}
      className="group relative h-[52vw] max-h-[420px] min-h-[220px] w-[82vw] max-w-[920px] shrink-0 overflow-hidden rounded-2xl text-left sm:h-[42vw] sm:rounded-3xl"
    >
      <Image
        src={project.image}
        alt={project.title}
        fill
        sizes="(max-width: 920px) 82vw, 920px"
        draggable={false}
        className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-transparent" />

      <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-8 md:p-10">
        <p className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.18em] text-white/70 sm:text-xs">
          ({String((index % projects.length) + 1).padStart(2, "0")}) {project.tag}
        </p>
        <h3 className="mt-2 max-w-lg text-2xl font-bold tracking-tight text-white sm:text-4xl md:text-5xl">
          {project.title}
        </h3>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80 sm:text-base">
          {project.description}
        </p>
        <span className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black transition group-hover:bg-white/90">
          View project
          <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
        </span>
      </div>
    </button>
  );
}

export default function UpClose() {
  const trackRef = useRef(null);
  const movedRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  // Only the centered slide is in the tab order. Duplicate copies and the
  // offscreen slides stay out, so Tab cannot scroll the track away from indexRef.
  const [activeIndex, setActiveIndex] = useState(projects.length);
  const setActiveIndexRef = useRef(setActiveIndex);
  setActiveIndexRef.current = setActiveIndex;

  const loopedProjects = Array.from({ length: LOOP_COPIES }, () => projects).flat();

  useIsoLayoutEffect(() => {
    const el = trackRef.current;
    if (!el || projects.length === 0) return;

    const count = projects.length;
    const indexRef = { current: count };
    let raf = 0;
    let animating = false;
    let animEndsAt = 0;
    let wheelTimer = 0;
    let wheelAccum = 0;
    let gestureLocked = false;
    let lastWheelEvent = 0;
    let lastWidth = el.clientWidth;
    let draggingHoriz = false;
    // Chrome and Firefox focus the button under a press even when tabIndex is
    // -1. That focus is not keyboard navigation; ignore it until the gesture
    // (and the focus event that can follow pointerup) has finished.
    let pointerSuppressesFocus = false;
    let pointerFocusToken = 0;
    let removePointerFocusListeners = () => {};

    const drag = {
      active: false,
      captured: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      startScroll: 0,
      axis: null,
      samples: [],
      // Set when a press catches an in-flight settle. indexRef is already the
      // animation's target, so the gesture steps from that card.
      caughtSettle: false,
      resumeMs: RETURN_MS,
    };

    let syncingFocus = false;

    const beginPointerFocusSuppression = () => {
      removePointerFocusListeners();
      const token = ++pointerFocusToken;
      pointerSuppressesFocus = true;
      const end = () => {
        removePointerFocusListeners();
        requestAnimationFrame(() => {
          if (pointerFocusToken === token) pointerSuppressesFocus = false;
        });
      };
      removePointerFocusListeners = () => {
        window.removeEventListener("pointerup", end, true);
        window.removeEventListener("pointercancel", end, true);
      };
      window.addEventListener("pointerup", end, true);
      window.addEventListener("pointercancel", end, true);
    };

    const stopSettle = () => {
      const remaining = Math.max(0, animEndsAt - performance.now());
      cancelAnimationFrame(raf);
      animating = false;
      animEndsAt = 0;
      el.dataset.animating = "false";
      return Math.max(80, remaining);
    };

    const markSettled = () => {
      el.dataset.activeTitle = projectTitleAt(indexRef.current);
      el.dataset.animating = animating ? "true" : "false";
      setActiveIndexRef.current(indexRef.current);
    };

    const focusSettledSlide = () => {
      const button = el.children[indexRef.current];
      if (!(button instanceof HTMLElement)) return;
      if (!el.contains(document.activeElement) || document.activeElement === button) return;
      syncingFocus = true;
      button.focus({ preventScroll: true });
      syncingFocus = false;
    };

    const finish = (index) => {
      let settled = index;
      if (index < count) settled = index + count;
      else if (index >= count * 2) settled = index - count;
      indexRef.current = settled;
      if (settled !== index) {
        el.scrollLeft = scrollLeftToCenter(el, settled);
      }
      animating = false;
      animEndsAt = 0;
      markSettled();
      focusSettledSlide();
      tryUnlock();
    };

    const animateTo = (index, duration) => {
      cancelAnimationFrame(raf);
      const target = scrollLeftToCenter(el, index);
      const start = el.scrollLeft;
      const delta = target - start;

      if (prefersReducedMotion() || Math.abs(delta) < 0.5) {
        el.scrollLeft = target;
        finish(index);
        return;
      }

      animating = true;
      animEndsAt = performance.now() + duration;
      el.dataset.animating = "true";
      const t0 = performance.now();

      const tick = (now) => {
        const t = Math.min(1, (now - t0) / duration);
        el.scrollLeft = start + delta * easeOutCubic(t);
        if (t < 1) {
          raf = requestAnimationFrame(tick);
          return;
        }
        el.scrollLeft = target;
        finish(index);
      };

      raf = requestAnimationFrame(tick);
    };

    const step = (direction) => {
      if (animating || direction === 0) return false;
      const total = el.children.length;
      const next = indexRef.current + direction;
      if (next < 0 || next >= total) return false;
      indexRef.current = next;
      animateTo(next, STEP_MS);
      return true;
    };

    const centerCurrent = () => {
      cancelAnimationFrame(raf);
      animating = false;
      animEndsAt = 0;
      el.scrollLeft = scrollLeftToCenter(el, indexRef.current);
      markSettled();
    };

    function scheduleUnlock() {
      window.clearTimeout(wheelTimer);
      const since = performance.now() - lastWheelEvent;
      const quietIn = Math.max(0, WHEEL_IDLE_MS - since);
      const animIn = animating ? Math.max(0, animEndsAt - performance.now()) : 0;
      wheelTimer = window.setTimeout(tryUnlock, Math.max(32, quietIn, animIn));
    }

    function tryUnlock() {
      const quiet = performance.now() - lastWheelEvent >= WHEEL_IDLE_MS;
      if (animating || !quiet) {
        if (gestureLocked || wheelAccum !== 0) scheduleUnlock();
        return;
      }
      gestureLocked = false;
      wheelAccum = 0;
    }

    const onWheel = (event) => {
      if (event.ctrlKey || event.metaKey) return;
      const { x, y } = wheelPixels(event, el);
      if (Math.abs(x) < 0.01 && Math.abs(y) < 0.01) return;

      // Keep the rest of the page scrolling when the pointer is elsewhere.
      // Over the carousel, both axes step exactly one card per gesture.
      event.preventDefault();
      if (drag.active) return;

      lastWheelEvent = performance.now();
      const delta = Math.abs(x) > Math.abs(y) ? x : y;

      if (gestureLocked || animating) {
        gestureLocked = true;
        scheduleUnlock();
        return;
      }

      wheelAccum += delta;
      scheduleUnlock();
      if (Math.abs(wheelAccum) < WHEEL_THRESHOLD) return;

      const direction = wheelAccum > 0 ? 1 : -1;
      wheelAccum = 0;
      gestureLocked = true;
      scheduleUnlock();
      step(direction);
    };

    const onMouseDown = (event) => {
      if (event.button !== 0) return;
      const button = event.target instanceof Element ? event.target.closest("button") : null;
      if (!button || !el.contains(button)) return;
      const index = [...el.children].indexOf(button);
      // Keep pointer focus on the centered card so a click there can still be
      // followed by arrow keys. Peeking cards must not take focus: the browser
      // would scroll them into view and onFocusIn would retarget the drag.
      if (index < 0 || index === indexRef.current) return;
      event.preventDefault();
    };

    const onPointerDown = (event) => {
      if (event.button !== 0) return;
      // Arm this before focusin, which fires after pointerdown. A second
      // pointer must not reset the gesture already being tracked.
      beginPointerFocusSuppression();
      if (drag.active) return;

      // Always reset, including when this press interrupts a settle. Leaving
      // the previous drag's flag set would swallow the next click, and leaving
      // it clear would let an untracked drag open the project.
      movedRef.current = false;

      if (animating) {
        drag.caughtSettle = true;
        drag.resumeMs = stopSettle();
      } else {
        drag.caughtSettle = false;
        drag.resumeMs = RETURN_MS;
      }

      drag.active = true;
      drag.captured = false;
      drag.pointerId = event.pointerId;
      drag.startX = event.clientX;
      drag.startY = event.clientY;
      drag.startScroll = el.scrollLeft;
      drag.axis = null;
      drag.samples = [{ x: event.clientX, t: performance.now() }];
    };

    const onPointerMove = (event) => {
      if (!drag.active || event.pointerId !== drag.pointerId) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (Math.hypot(dx, dy) > 8) movedRef.current = true;

      if (!drag.axis) {
        if (Math.hypot(dx, dy) < 10) return;
        drag.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (drag.axis !== "x") return;
        try {
          el.setPointerCapture(event.pointerId);
          drag.captured = true;
        } catch {
          /* pointer may already be gone */
        }
        draggingHoriz = true;
        setDragging(true);
      }

      if (drag.axis !== "x") return;
      event.preventDefault();

      const now = performance.now();
      drag.samples.push({ x: event.clientX, t: now });
      const cutoff = now - 80;
      while (drag.samples.length > 2 && drag.samples[0].t < cutoff) {
        drag.samples.shift();
      }

      const stride = cardStride(el);
      const limited = rubberClamp(dx, stride);
      const max = Math.max(0, el.scrollWidth - el.clientWidth);
      el.scrollLeft = Math.max(0, Math.min(max, drag.startScroll - limited));
    };

    const endDrag = (event) => {
      if (!drag.active || (event && event.pointerId !== drag.pointerId)) return;
      const axis = drag.axis;
      const caughtSettle = drag.caughtSettle;
      const resumeMs = drag.resumeMs;
      const cancelled = event?.type === "pointercancel";
      const dx = event ? event.clientX - drag.startX : 0;
      const dy = event ? event.clientY - drag.startY : 0;
      const velocity = pointerVelocity(drag.samples);
      // A drag is never a click, even if pointermove was coalesced away.
      if (Math.hypot(dx, dy) > 8) movedRef.current = true;

      drag.active = false;
      drag.caughtSettle = false;
      drag.axis = null;
      drag.samples = [];
      if (drag.captured && event) {
        try {
          el.releasePointerCapture(event.pointerId);
        } catch {
          /* ignore */
        }
      }
      drag.captured = false;
      if (draggingHoriz) {
        draggingHoriz = false;
        setDragging(false);
      }

      if (axis !== "x") {
        // Click or vertical scroll. Continue the settle this press caught
        // instead of leaving the track mid-flight.
        if (caughtSettle) animateTo(indexRef.current, resumeMs);
        return;
      }

      if (cancelled) {
        animateTo(indexRef.current, RETURN_MS);
        return;
      }

      const stride = cardStride(el);
      const distanceThreshold = Math.min(72, Math.max(40, stride * 0.12));
      let direction = 0;
      if (Math.abs(dx) >= distanceThreshold) direction = dx < 0 ? 1 : -1;
      else if (Math.abs(velocity) >= SWIPE_VELOCITY) direction = velocity < 0 ? 1 : -1;

      // indexRef is the settle target when this gesture interrupted one, so
      // the new swipe moves one card from that card rather than being dropped.
      if (!step(direction)) animateTo(indexRef.current, RETURN_MS);
    };

    const onPointerLeave = () => {
      if (!drag.active || drag.captured) return;
      const caughtSettle = drag.caughtSettle;
      const resumeMs = drag.resumeMs;
      drag.active = false;
      drag.caughtSettle = false;
      drag.axis = null;
      drag.samples = [];
      if (caughtSettle) animateTo(indexRef.current, resumeMs);
    };

    const onFocusIn = (event) => {
      if (syncingFocus) return;
      const button = event.target instanceof Element ? event.target.closest("button") : null;
      if (!button || !el.contains(button)) return;
      const index = [...el.children].indexOf(button);
      if (index < 0) return;

      const pointerFocus =
        drag.active ||
        pointerSuppressesFocus ||
        (typeof button.matches === "function" && !button.matches(":focus-visible"));
      if (pointerFocus) {
        // Undo a scroll-into-view the browser applied while focusing the
        // pressed card. Keyboard focus is not corrected here; it syncs below.
        if (!drag.axis) {
          el.scrollLeft = drag.active ? drag.startScroll : scrollLeftToCenter(el, indexRef.current);
        }
        return;
      }

      if (index === indexRef.current) return;
      // Keyboard focus moved to another slide (and the browser may already
      // have scrolled the hidden track to reveal it). Catch up before the
      // next gesture.
      indexRef.current = index;
      animateTo(index, STEP_MS);
    };

    const onKeyDown = (event) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      // Alt/Meta+Arrow is history navigation. Ctrl/Shift+Arrow belong to the
      // browser and OS as well, so only an unmodified arrow moves a card.
      if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const button = event.target instanceof Element ? event.target.closest("button") : null;
      if (!button || !el.contains(button)) return;
      event.preventDefault();
      step(event.key === "ArrowRight" ? 1 : -1);
    };

    centerCurrent();
    el.dataset.carouselReady = "true";

    let paused = false;
    let inView = false;
    const section = el.parentElement;
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
      },
      { threshold: 0.45 }
    );
    if (section) observer.observe(section);

    const pauseAutoplay = () => {
      paused = true;
    };
    const resumeAutoplay = () => {
      paused = false;
    };
    const autoplay = prefersReducedMotion()
      ? 0
      : window.setInterval(() => {
          if (
            paused ||
            !inView ||
            drag.active ||
            animating ||
            gestureLocked ||
            document.hidden
          ) {
            return;
          }
          step(1);
        }, 5000);

    el.addEventListener("pointerenter", pauseAutoplay);
    el.addEventListener("pointerleave", resumeAutoplay);

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("mousedown", onMouseDown);
    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove, { passive: false });
    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);
    el.addEventListener("pointerleave", onPointerLeave);
    el.addEventListener("focusin", onFocusIn);
    el.addEventListener("keydown", onKeyDown);

    const ro = new ResizeObserver(() => {
      if (Math.abs(el.clientWidth - lastWidth) < 1) return;
      lastWidth = el.clientWidth;
      centerCurrent();
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(wheelTimer);
      window.clearInterval(autoplay);
      observer.disconnect();
      removePointerFocusListeners();
      ro.disconnect();
      el.removeEventListener("pointerenter", pauseAutoplay);
      el.removeEventListener("pointerleave", resumeAutoplay);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("mousedown", onMouseDown);
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", endDrag);
      el.removeEventListener("pointercancel", endDrag);
      el.removeEventListener("pointerleave", onPointerLeave);
      el.removeEventListener("focusin", onFocusIn);
      el.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const onCardClick = (event, href) => {
    if (movedRef.current) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    window.open(href, "_blank", "noopener,noreferrer");
  };

  return (
    <section
      aria-label="Project gallery"
      className="relative my-12 w-screen max-w-[100vw] left-1/2 -translate-x-1/2"
    >
      <div
        ref={trackRef}
        className={`upclose-track flex gap-4 overflow-x-hidden px-[9vw] pb-2 sm:gap-6 ${
          dragging ? "is-dragging" : ""
        }`}
      >
        {loopedProjects.map((project, index) => (
          <ProjectSlide
            key={`${project.title}-${index}`}
            project={project}
            index={index}
            active={index === activeIndex}
            onCardClick={onCardClick}
          />
        ))}
      </div>
    </section>
  );
}
