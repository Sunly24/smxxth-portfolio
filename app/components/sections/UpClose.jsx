"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, Pause, Play } from "lucide-react";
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

function isDuplicateCopy(index) {
  const count = projects.length;
  if (!count) return false;
  return index < count || index >= count * 2;
}

function slideLink(node) {
  return node instanceof Element ? node.closest("a") : null;
}

function ProjectSlide({ project, index, active, duplicate, onCardClick }) {
  return (
    <a
      href={project.link}
      target="_blank"
      rel="noopener noreferrer"
      tabIndex={duplicate || !active ? -1 : 0}
      aria-hidden={duplicate ? "true" : undefined}
      aria-current={!duplicate && active ? "true" : undefined}
      draggable={false}
      onClick={(event) => onCardClick(event)}
      onDragStart={(event) => event.preventDefault()}
      data-project={project.label}
      className="upclose-card group relative flex w-[82vw] max-w-[920px] shrink-0 flex-col self-stretch rounded-2xl text-left sm:rounded-3xl"
      style={{
        "--upclose-pos-mobile": project.imagePosition.mobile ?? "var(--upclose-pos-mobile, 50% 50%)",
        "--upclose-pos-tablet": project.imagePosition.tablet ?? "var(--upclose-pos-tablet, 50% 50%)",
        "--upclose-pos-desktop": project.imagePosition.desktop ?? "var(--upclose-pos-desktop, 50% 50%)",
        "--upclose-zoom-mobile": project.imageZoom?.mobile ?? "1",
        "--upclose-zoom-tablet": project.imageZoom?.tablet ?? "1",
        "--upclose-zoom-desktop": project.imageZoom?.desktop ?? "1",
        "--upclose-origin-mobile": project.imageOrigin?.mobile ?? "50% 50%",
        "--upclose-origin-tablet": project.imageOrigin?.tablet ?? "50% 50%",
        "--upclose-origin-desktop": project.imageOrigin?.desktop ?? "50% 50%",
      }}
    >
      <div className="upclose-art-frame relative w-full overflow-hidden rounded-t-2xl sm:rounded-t-3xl">
        <div className="upclose-art-zoom absolute inset-0">
          <Image
            src={project.image}
            alt={duplicate ? "" : project.title}
            fill
            sizes="(max-width: 920px) 82vw, 920px"
            draggable={false}
            className="upclose-art object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
        </div>
      </div>
      <div className="upclose-glass relative -mt-5 flex flex-1 flex-col rounded-b-2xl px-5 pt-6 pb-3 sm:rounded-b-3xl sm:px-8 sm:pt-7 sm:pb-4 md:px-10">
        <p className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.18em] text-[#0a0a0a] sm:text-xs">
          ({String((index % projects.length) + 1).padStart(2, "0")}) {project.tag}
        </p>
        <h3 className="mt-1 max-w-lg break-words text-xl font-bold tracking-tight text-[#0a0a0a] sm:text-3xl md:text-4xl">
          {project.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 max-w-md text-sm leading-snug text-[#0a0a0a] sm:mt-2 sm:line-clamp-none sm:text-base">
          {project.description}
        </p>
        <span className="mt-auto inline-flex w-fit items-center gap-2 pt-2.5 sm:pt-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-black px-4 py-2 text-sm font-medium text-white transition group-hover:bg-black/85 sm:px-5">
            View project
            <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
          </span>
        </span>
      </div>
    </a>
  );
}

export default function UpClose() {
  const trackRef = useRef(null);
  const movedRef = useRef(false);
  const autoplayPausedRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const autoplayPaused = userPaused || reducedMotion;
  // Only the centered slide is in the tab order. Duplicate copies and the
  // offscreen slides stay out, so Tab cannot scroll the track away from indexRef.
  const [activeIndex, setActiveIndex] = useState(projects.length);
  const [layoutWidth, setLayoutWidth] = useState(null);

  const loopedProjects = Array.from({ length: LOOP_COPIES }, () => projects).flat();

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useIsoLayoutEffect(() => {
    const update = () => setLayoutWidth(document.documentElement.clientWidth);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    autoplayPausedRef.current = autoplayPaused;
  }, [autoplayPaused]);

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
    // Chrome and Firefox focus the link under a press even when tabIndex is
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
      setActiveIndex(indexRef.current);
    };

    const focusSettledSlide = () => {
      const slide = el.children[indexRef.current];
      if (!(slide instanceof HTMLElement)) return;
      if (!el.contains(document.activeElement) || document.activeElement === slide) return;
      syncingFocus = true;
      slide.focus({ preventScroll: true });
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

      // Vertical-dominant wheel events scroll the page. Only horizontal
      // intent steps the gallery one card at a time.
      if (Math.abs(x) <= Math.abs(y)) return;

      event.preventDefault();
      if (drag.active) return;

      lastWheelEvent = performance.now();
      const delta = x;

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
      const slide = slideLink(event.target);
      if (!slide || !el.contains(slide)) return;
      const index = [...el.children].indexOf(slide);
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
      const slide = slideLink(event.target);
      if (!slide || !el.contains(slide)) return;
      const index = [...el.children].indexOf(slide);
      if (index < 0) return;

      const pointerFocus =
        drag.active ||
        pointerSuppressesFocus ||
        (typeof slide.matches === "function" && !slide.matches(":focus-visible"));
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
      const slide = slideLink(event.target);
      if (!slide || !el.contains(slide)) return;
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
    const autoplay = window.setInterval(() => {
      if (
        autoplayPausedRef.current ||
        prefersReducedMotion() ||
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

  const onCardClick = (event) => {
    if (movedRef.current) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const toggleAutoplay = () => {
    if (reducedMotion) return;
    setUserPaused((paused) => !paused);
  };

  return (
    <section
      aria-label="Project gallery"
      className="relative my-12 max-w-none left-1/2 -translate-x-1/2"
      style={{ width: layoutWidth ? `${layoutWidth}px` : "var(--layout-width, 100%)" }}
    >
      <div className="mx-auto mb-4 flex max-w-5xl justify-end px-6 sm:px-8">
        <button
          type="button"
          onClick={toggleAutoplay}
          disabled={reducedMotion}
          aria-label={
            reducedMotion
              ? "Gallery auto-scroll off"
              : autoplayPaused
                ? "Play gallery auto-scroll"
                : "Pause gallery auto-scroll"
          }
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg)] transition-colors hover:bg-[var(--accent-soft)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {autoplayPaused && !reducedMotion ? (
            <Play className="h-4 w-4" strokeWidth={1.75} />
          ) : (
            <Pause className="h-4 w-4" strokeWidth={1.75} />
          )}
        </button>
      </div>
      <div
        ref={trackRef}
        className={`upclose-track flex items-stretch gap-4 overflow-x-hidden px-[9vw] pb-2 sm:gap-6 ${
          dragging ? "is-dragging" : ""
        }`}
      >
        {loopedProjects.map((project, index) => (
          <ProjectSlide
            key={`${project.title}-${index}`}
            project={project}
            index={index}
            active={index === activeIndex}
            duplicate={isDuplicateCopy(index)}
            onCardClick={onCardClick}
          />
        ))}
      </div>
    </section>
  );
}
