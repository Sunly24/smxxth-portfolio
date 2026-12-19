import { BookOpen, Code2, Info } from "lucide-react";
import { about } from "@/app/data/content";
import TechChip from "@/app/components/ui/TechChip";

export default function About() {
  return (
    <section id="about" className="scroll-mt-24 py-16 sm:py-24">
      <h3 className="section-heading">About</h3>

      <div className="space-y-4 text-[var(--fg-muted)]">
        {about.paragraphs.map((paragraph) => (
          <p key={paragraph.slice(0, 32)}>{paragraph}</p>
        ))}
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[var(--fg)]">
            <Code2 className="h-4 w-4" strokeWidth={1.75} />
            Skills
          </div>
          <div className="space-y-4">
            {about.skillGroups.map((group) => (
              <div key={group.label}>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-faint)]">
                  {group.label}
                </p>
                <div className="flex flex-wrap gap-2">
                  {group.items.map((skill) => (
                    <TechChip key={skill} label={skill} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[var(--fg)]">
            <Info className="h-4 w-4" strokeWidth={1.75} />
            Additional Information
          </div>
          <ul className="space-y-3">
            {about.additional.map((item) => (
              <li key={item.label}>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--fg-faint)]">
                  {item.label}
                </p>
                <p className="mt-0.5 text-sm text-[var(--fg-muted)]">{item.value}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[var(--fg)]">
          <BookOpen className="h-4 w-4" strokeWidth={1.75} />
          Education
        </div>
        <ul className="space-y-4">
          {about.education.map((item) => (
            <li
              key={item.school}
              className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between"
            >
              <div>
                <p className="font-medium text-[var(--fg)]">{item.school}</p>
                <p className="text-sm text-[var(--fg-muted)]">{item.detail}</p>
              </div>
              <p className="shrink-0 font-[family-name:var(--font-mono)] text-xs text-[var(--fg-faint)]">
                {item.dates}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
