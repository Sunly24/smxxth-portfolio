import { ArrowUpRight } from "lucide-react";
import { portraits, profile } from "@/app/data/content";
import HeroTypewriter from "@/app/components/ui/HeroTypewriter";
import PortraitRotator from "@/app/components/ui/PortraitRotator";

export default function Hero() {
  return (
    <section
      id="top"
      className="scroll-mt-24 grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-16 lg:py-28"
    >
      <div>
        <HeroTypewriter
          greeting="Hi, I'm"
          name={`${profile.name}.`}
          headline={`${profile.role} based in ${profile.location}.`}
        />
        <p className="mt-6 max-w-xl text-[var(--fg-muted)] leading-relaxed">
          {profile.blurb}
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <a
            href="#work"
            className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium transition hover:opacity-80"
            style={{ backgroundColor: "var(--btn-bg)", color: "var(--btn-fg)" }}
          >
            View work
          </a>
          <a
            href={profile.resume}
            download
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--fg)] transition-opacity hover:opacity-60"
          >
            Download resume
            <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
          </a>
        </div>
      </div>

      <figure className="w-[220px] justify-self-start sm:w-[250px] lg:w-full lg:justify-self-end">
        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-3 translate-y-3 border border-[var(--fg)]/20"
          />
          <PortraitRotator photos={portraits} />
        </div>
        <figcaption className="mt-4 font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.18em] text-[var(--fg-faint)]">
          {profile.location}
        </figcaption>
      </figure>
    </section>
  );
}
