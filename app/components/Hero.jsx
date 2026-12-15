import { ArrowUpRight } from "lucide-react";
import { profile } from "@/app/data/content";

export default function Hero() {
  return (
    <section id="top" className="scroll-mt-24 py-20 sm:py-28">
      <p className="font-[family-name:var(--font-mono)] text-sm text-[var(--fg-muted)]">
        Hi, I&apos;m
      </p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight text-[var(--fg)] sm:text-6xl">
        {profile.name}.
      </h1>
      <h2 className="mt-3 max-w-2xl text-2xl font-semibold tracking-tight text-[var(--fg-muted)] sm:text-4xl">
        {profile.role} based in {profile.location}.
      </h2>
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
    </section>
  );
}
