import { ArrowUpRight } from "lucide-react";
import { experience, profile } from "@/app/data/content";
import TechChip from "@/app/components/ui/TechChip";

export default function Experience() {
  return (
    <section id="experience" className="scroll-mt-24 py-16 sm:py-24">
      <h3 className="section-heading">Experience</h3>

      <ol className="space-y-2">
        {experience.map((job) => (
          <li key={`${job.org}-${job.dates}`}>
            <article className="group rounded-2xl border border-transparent px-4 py-5 transition-colors hover:border-[var(--border)] hover:bg-[var(--bg-elevated)]">
              <div className="grid gap-3 sm:grid-cols-[7.5rem_1fr] sm:gap-6">
                <p className="pt-1 font-[family-name:var(--font-mono)] text-xs uppercase tracking-wide text-[var(--fg-faint)]">
                  {job.dates}
                </p>

                <div className="min-w-0">
                  <h4 className="font-semibold text-[var(--fg)]">
                    {job.title}
                    <span className="text-[var(--fg-muted)]"> · {job.org}</span>
                  </h4>
                  <p className="mt-1 text-xs font-medium uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                    {job.type}
                  </p>

                  <ul className="mt-3 space-y-2 text-sm text-[var(--fg-muted)]">
                    {job.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>

                  <div className="mt-4 flex min-w-0 max-w-full flex-wrap gap-2">
                    {job.tech.map((item) => (
                      <TechChip key={item} label={item} />
                    ))}
                  </div>
                </div>
              </div>
            </article>
          </li>
        ))}
      </ol>

      <a
        href={profile.resume}
        download
        className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-[var(--fg)] transition-opacity hover:opacity-60"
      >
        View full résumé
        <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
      </a>
    </section>
  );
}
