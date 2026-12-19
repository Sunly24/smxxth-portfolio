"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { navLinks, profile } from "@/app/data/content";
import { socialIcons } from "@/app/components/ui/SocialIcons";
import ThemeToggle from "./ThemeToggle";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("about");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const sectionIds = navLinks.map((link) => link.href.slice(1));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: [0.1, 0.35, 0.6] }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-all ${
        scrolled
          ? "border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md"
          : "border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-3 sm:px-8">
        <a href="#top" className="flex shrink-0 items-center" aria-label="Home">
          <Image
            src="/logo.png"
            alt="SUNLY"
            width={140}
            height={55}
            className="h-8 w-auto object-contain object-left sm:h-9"
            priority
          />
        </a>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Page sections">
          {navLinks.map((link) => {
            const id = link.href.slice(1);
            const isActive = active === id;
            return (
              <a
                key={link.href}
                href={link.href}
                className={`text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
                  isActive
                    ? "text-[var(--fg)]"
                    : "text-[var(--fg-faint)] hover:text-[var(--fg)]"
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 sm:gap-3.5">
          <div className="flex items-center gap-3.5 lg:hidden">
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
                  className="text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)]"
                >
                  <Icon className="h-5 w-5" />
                </a>
              );
            })}
          </div>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
