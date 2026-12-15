"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { projects } from "@/app/data/content";

const LOOP_COPIES = 3;

function ProjectSlide({ project, index, onCardClick }) {
  return (
    <button
      type="button"
      onClick={(event) => onCardClick(event, project.link)}
      className="group relative h-[52vw] max-h-[420px] min-h-[220px] w-[82vw] max-w-[920px] shrink-0 snap-center overflow-hidden rounded-2xl text-left sm:h-[42vw] sm:rounded-3xl"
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
  const loopWidthRef = useRef(0);
  const dragState = useRef({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });
  const [dragging, setDragging] = useState(false);

  const loopedProjects = Array.from({ length: LOOP_COPIES }, () => projects).flat();

  const measureLoop = useCallback(() => {
    const el = trackRef.current;
    if (!el) return 0;
    const width = el.scrollWidth / LOOP_COPIES;
    loopWidthRef.current = width;
    return width;
  }, []);

  const normalizeLoop = useCallback(() => {
    const el = trackRef.current;
    const loopWidth = loopWidthRef.current || measureLoop();
    if (!el || loopWidth <= 0) return;

    if (el.scrollLeft <= loopWidth * 0.05) {
      el.scrollLeft += loopWidth;
    } else if (
      el.scrollLeft >=
      loopWidth * (LOOP_COPIES - 1) - el.clientWidth * 0.05
    ) {
      el.scrollLeft -= loopWidth;
    }
  }, [measureLoop]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const setup = () => {
      const loopWidth = measureLoop();
      // Start mid-loop, snapped roughly to first card of middle copy
      el.scrollLeft = loopWidth;
    };

    setup();
    requestAnimationFrame(setup);

    const onScroll = () => normalizeLoop();

    const onWheel = (event) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      el.scrollLeft += event.deltaY;
      normalizeLoop();
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("resize", setup);

    return () => {
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", setup);
    };
  }, [measureLoop, normalizeLoop]);

  const onPointerDown = (event) => {
    const el = trackRef.current;
    if (!el) return;
    dragState.current = {
      active: true,
      startX: event.clientX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
    setDragging(true);
    el.setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = (event) => {
    const el = trackRef.current;
    const state = dragState.current;
    if (!el || !state.active) return;
    const dx = event.clientX - state.startX;
    if (Math.abs(dx) > 4) state.moved = true;
    el.scrollLeft = state.scrollLeft - dx;
    normalizeLoop();
  };

  const endDrag = (event) => {
    const el = trackRef.current;
    dragState.current.active = false;
    setDragging(false);
    if (el && event?.pointerId != null) {
      try {
        el.releasePointerCapture(event.pointerId);
      } catch {
        /* ignore */
      }
    }
  };

  const onCardClick = (event, href) => {
    if (dragState.current.moved) {
      event.preventDefault();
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
        className={`upclose-track flex snap-x snap-mandatory gap-4 overflow-x-auto px-[9vw] pb-2 sm:gap-6 ${
          dragging ? "is-dragging" : ""
        }`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={endDrag}
      >
        {loopedProjects.map((project, index) => (
          <ProjectSlide
            key={`${project.title}-${index}`}
            project={project}
            index={index}
            onCardClick={onCardClick}
          />
        ))}
      </div>
    </section>
  );
}
