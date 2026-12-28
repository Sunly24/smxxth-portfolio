"use client";

import { profile } from "@/app/data/content";
import { socialIcons } from "@/app/components/ui/SocialIcons";

/** Brittany Chiang–style fixed left social rail */
export default function SocialRail() {
  return (
    <div
      className="fixed bottom-0 left-6 z-30 hidden w-11 lg:block xl:left-10"
      aria-label="Social links"
    >
      <ul className="m-0 flex list-none flex-col items-center gap-6 p-0 after:mt-6 after:block after:h-[90px] after:w-px after:bg-[var(--fg-muted)] after:content-['']">
        {profile.socials.map((social) => {
          const Icon = socialIcons[social.label];
          if (!Icon) return null;
          return (
            <li key={social.label} className="leading-none">
              <a
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.label}
                className="inline-flex h-11 w-11 items-center justify-center text-[var(--fg-muted)] transition-all duration-200 hover:-translate-y-1 hover:text-[var(--fg)]"
              >
                <Icon className="h-[22px] w-[22px]" />
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
