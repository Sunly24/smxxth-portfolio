import Image from "next/image";
import { ExternalLink } from "lucide-react";
import { projects } from "@/app/data/content";
import { GitHubIcon } from "@/app/components/ui/SocialIcons";
import TechChip from "@/app/components/ui/TechChip";

function isGithub(url) {
  return typeof url === "string" && url.includes("github.com");
}

export default function Work() {
  return (
    <section id="work" className="scroll-mt-24 py-16 sm:py-24">
      <h3 className="section-heading mb-14">Work</h3>

      <ul className="space-y-28 sm:space-y-36">
        {projects.map((project, index) => {
          const imageLeft = index % 2 === 0;

          return (
            <li key={project.title}>
              <article className="relative md:min-h-[360px]">
                {/* Image — always same structure; side flips */}
                <div
                  className={`relative w-full md:w-[60%] ${
                    imageLeft ? "md:mr-auto" : "md:ml-auto"
                  }`}
                >
                  <a
                    href={project.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative block overflow-hidden rounded-lg shadow-[0_12px_40px_rgba(0,0,0,0.12)]"
                  >
                    <div className="absolute inset-0 z-10 bg-black/15 transition-opacity duration-300 group-hover:opacity-0" />
                    <Image
                      src={project.image}
                      alt={project.title}
                      width={960}
                      height={640}
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </a>
                </div>

                {/* Content card — overlaps image the same way for every project */}
                <div
                  className={`relative z-20 mt-6 w-full md:absolute md:top-1/2 md:mt-0 md:w-[50%] md:-translate-y-1/2 ${
                    imageLeft
                      ? "md:right-0 md:text-right"
                      : "md:left-0 md:text-left"
                  }`}
                >
                  <p className="font-[family-name:var(--font-mono)] text-sm text-[var(--fg-muted)]">
                    Featured Project
                  </p>
                  <h4 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--fg)]">
                    <a
                      href={project.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-opacity hover:opacity-60"
                    >
                      {project.title}
                    </a>
                  </h4>

                  <div className="mt-5 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-5 text-left text-sm leading-relaxed text-[var(--fg-muted)] shadow-[0_10px_30px_rgba(0,0,0,0.08)]">
                    {project.description}
                  </div>

                  <ul
                    className={`mt-5 flex flex-wrap gap-2 ${
                      imageLeft ? "md:justify-end" : "md:justify-start"
                    }`}
                  >
                    {project.tech.map((item) => (
                      <li key={item}>
                        <TechChip label={item} />
                      </li>
                    ))}
                  </ul>

                  <div
                    className={`mt-4 flex items-center gap-4 ${
                      imageLeft ? "md:justify-end" : "md:justify-start"
                    }`}
                  >
                    {isGithub(project.link) ? (
                      <a
                        href={project.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${project.title} on GitHub`}
                        className="inline-flex h-11 w-11 items-center justify-center text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)] md:h-8 md:w-8"
                      >
                        <GitHubIcon className="h-6 w-6" />
                      </a>
                    ) : null}
                    <a
                      href={project.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${project.title}`}
                      className="inline-flex h-11 w-11 items-center justify-center text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)] md:h-8 md:w-8"
                    >
                      <ExternalLink className="h-6 w-6" strokeWidth={1.5} />
                    </a>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
