"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { navLinks, profile } from "@/app/data/content";
import { socialIcons } from "@/app/components/ui/SocialIcons";
import ThemeToggle from "./ThemeToggle";

function SunlyLogo({ className = "" }) {
  return (
    <svg
      viewBox="0 0 104 36"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <text
        x="0"
        y="28"
        fill="currentColor"
        fontFamily="var(--font-dm-sans), 'DM Sans', system-ui, sans-serif"
        fontSize="28"
        fontWeight="800"
        letterSpacing="-0.04em"
      >
        SUNLY
      </text>
      <rect x="90" y="17" width="11" height="11" rx="2" fill="#ef2b2b" />
    </svg>
  );
}

function SectionLink({ link, active, onNavigate, className = "" }) {
  const id = link.href.slice(1);
  const isActive = active === id;

  return (
    <a
      href={`/${link.href}`}
      aria-current={isActive ? "true" : undefined}
      onClick={onNavigate}
      className={`text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
        isActive
          ? "text-[var(--fg)] underline decoration-2 underline-offset-[10px]"
          : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
      } ${className}`}
    >
      {link.label}
    </a>
  );
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  const restoreMenuFocusRef = useRef(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const sectionIds = navLinks.map((link) => link.href.slice(1));

    const updateActive = () => {
      const marker = 120;
      const presentIds = sectionIds.filter((id) => document.getElementById(id));
      if (presentIds.length === 0) {
        setActive("");
        return;
      }

      let current = presentIds[0];
      for (const id of presentIds) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= marker) current = id;
      }

      const scrolledToBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (scrolledToBottom) current = presentIds[presentIds.length - 1];

      setActive(current);
    };

    updateActive();
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive);
    return () => {
      window.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      const focusInsideMenu = menuRef.current?.contains(document.activeElement);
      restoreMenuFocusRef.current = Boolean(focusInsideMenu);
      setMenuOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  useEffect(() => {
    if (menuOpen || !restoreMenuFocusRef.current) return;
    restoreMenuFocusRef.current = false;
    menuButtonRef.current?.focus();
  }, [menuOpen]);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const onChange = () => {
      if (media.matches) setMenuOpen(false);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const closeMenu = () => setMenuOpen(false);
  const goHome = (event) => {
    closeMenu();
    if (window.location.pathname !== "/") return;
    event.preventDefault();
    window.scrollTo(0, 0);
    if (window.location.hash !== "#top") {
      window.history.replaceState(null, "", "/#top");
    }
  };
  const headerSolid = scrolled || menuOpen;

  return (
    <header
      className={`sticky top-0 z-40 flex max-h-dvh flex-col border-b transition-all ${
        headerSolid
          ? "border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md"
          : "border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-[min(1.5rem,24px)] py-[min(0.75rem,12px)] sm:px-[min(2rem,32px)]">
        <Link
          href="/#top"
          className="flex min-w-0 max-w-full shrink items-center text-[var(--fg)]"
          aria-label="Home"
          onClick={goHome}
        >
          <SunlyLogo className="h-8 w-auto max-w-full sm:h-9" />
        </Link>

        <nav className="hidden min-w-0 flex-wrap items-center gap-6 md:flex" aria-label="Page sections">
          {navLinks.map((link) => (
            <SectionLink key={link.href} link={link} active={active} />
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2 max-md:ml-auto sm:gap-3.5">
          <div className="hidden items-center gap-3.5 md:flex lg:hidden">
            {profile.socials.map((social) => {
              const Icon = socialIcons[social.label];
              if (!Icon) return null;
              return (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="inline-flex h-11 w-11 items-center justify-center text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)] md:h-8 md:w-8"
                >
                  <Icon className="h-5 w-5" />
                </a>
              );
            })}
          </div>
          <ThemeToggle />
          <button
            ref={menuButtonRef}
            type="button"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--fg)] transition-colors hover:bg-[var(--accent-soft)] md:hidden"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? (
              <X className="h-5 w-5" strokeWidth={1.75} />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>

      <nav
        ref={menuRef}
        id={menuId}
        aria-label="Page sections"
        hidden={!menuOpen}
        className="min-h-0 w-full flex-1 overflow-y-auto overflow-x-clip border-t border-[var(--border)] bg-[var(--bg)] px-6 py-4 md:hidden sm:px-8"
      >
        <ul className="m-0 flex min-w-0 list-none flex-col gap-1 p-0">
          {navLinks.map((link) => (
            <li key={link.href} className="min-w-0">
              <SectionLink
                link={link}
                active={active}
                onNavigate={closeMenu}
                className="flex min-h-11 max-w-full items-center break-words"
              />
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[var(--border)] pt-4">
          {profile.socials.map((social) => {
            const Icon = socialIcons[social.label];
            if (!Icon) return null;
            return (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.label}
                onClick={closeMenu}
                className="inline-flex h-11 w-11 items-center justify-center text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)]"
              >
                <Icon className="h-5 w-5" />
              </a>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
