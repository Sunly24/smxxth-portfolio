"use client";

import { useState } from "react";
import { Mail, Send } from "lucide-react";
import { profile } from "@/app/data/content";

export default function Contact() {
  const [result, setResult] = useState("");

  const onSubmit = async (event) => {
    event.preventDefault();
    setResult("Sending…");

    const accessKey = process.env.NEXT_PUBLIC_WEB3FORMS_KEY;
    if (!accessKey) {
      setResult(
        "Missing form key. Add NEXT_PUBLIC_WEB3FORMS_KEY to .env.local",
      );
      return;
    }

    const formData = new FormData(event.target);
    formData.append("access_key", accessKey);

    const response = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (data.success) {
      setResult("Message sent — thanks for reaching out.");
      event.target.reset();
    } else {
      setResult(
        data.message || "Something went wrong. Please try email instead.",
      );
    }
  };

  return (
    <section id="contact" className="scroll-mt-24 py-16 text-left sm:py-24">
      <h3 className="section-heading">Contact</h3>

      <p className="max-w-xl text-[var(--fg-muted)]">
        Have a project, internship, or collaboration in mind? Send a note and
        I&apos;ll get back to you.
      </p>

      <a
        href={`mailto:${profile.email}`}
        className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[var(--fg)] transition-opacity hover:opacity-60"
      >
        <Mail className="h-4 w-4" strokeWidth={1.75} />
        {profile.email}
      </a>

      <form onSubmit={onSubmit} className="mx-auto mt-10 max-w-xl space-y-4">
        <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2">
          <div>
            <label
              htmlFor="name"
              className="mb-1.5 block text-sm font-medium text-[var(--fg)]"
            >
              Name
            </label>
            <input
              id="name"
              name="name"
              required
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3 text-sm text-[var(--fg)] outline-none transition focus:border-[var(--fg)]"
            />
          </div>
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-[var(--fg)]"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3 text-sm text-[var(--fg)] outline-none transition focus:border-[var(--fg)]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="message"
            className="mb-1.5 block text-sm font-medium text-[var(--fg)]"
          >
            Message
          </label>
          <textarea
            id="message"
            name="message"
            required
            rows={5}
            className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3 text-sm text-[var(--fg)] outline-none transition focus:border-[var(--fg)]"
          />
        </div>

        <div className="flex justify-center">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium transition hover:opacity-80"
            style={{ backgroundColor: "var(--btn-bg)", color: "var(--btn-fg)" }}
          >
            Send message
            <Send className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {result ? (
          <p
            className="text-center text-sm text-[var(--fg-muted)]"
            aria-live="polite"
          >
            {result}
          </p>
        ) : null}
      </form>

      <footer className="mt-16 border-t border-[var(--border)] pt-6 text-sm text-[var(--fg-faint)]">
        <p>© {new Date().getFullYear()} Sunly Chao</p>
      </footer>
    </section>
  );
}
