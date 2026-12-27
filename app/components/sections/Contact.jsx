"use client";

import { useEffect, useRef, useState } from "react";
import { Mail, Send } from "lucide-react";
import { profile } from "@/app/data/content";

const VISITOR_FALLBACK_ERROR = `Something went wrong. Please email ${profile.email}.`;

export default function Contact() {
  const [result, setResult] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const statusRef = useRef(null);
  const formRef = useRef(null);

  useEffect(() => {
    if (submitting || !result || result === "Sending…") return;
    const active = document.activeElement;
    const focusLost =
      !active || active === document.body || active === document.documentElement;
    const focusInForm = formRef.current?.contains(active);
    if (focusLost || focusInForm) {
      statusRef.current?.focus();
    }
  }, [submitting, result]);

  const onSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const form = event.currentTarget;
    submittingRef.current = true;
    setSubmitting(true);
    setResult("Sending…");

    try {
      const accessKey = process.env.NEXT_PUBLIC_WEB3FORMS_KEY;
      if (!accessKey) {
        setResult(
          `The form is unavailable right now. Please email ${profile.email}.`,
        );
        return;
      }

      const formData = new FormData(form);
      formData.append("access_key", accessKey);

      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: formData,
      });

      let data = {};
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (response.ok && data.success) {
        setResult("Message sent — thanks for reaching out.");
        form.reset();
      } else {
        setResult(data.message || VISITOR_FALLBACK_ERROR);
      }
    } catch {
      setResult(VISITOR_FALLBACK_ERROR);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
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

      <form ref={formRef} onSubmit={onSubmit} className="mx-auto mt-10 max-w-xl">
        <fieldset disabled={submitting} className="m-0 min-w-0 space-y-4 border-0 p-0">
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
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-60"
              style={{ backgroundColor: "var(--btn-bg)", color: "var(--btn-fg)" }}
            >
              {submitting ? "Sending…" : "Send message"}
              <Send className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          {result ? (
            <p
              ref={statusRef}
              tabIndex={-1}
              className="text-center text-sm text-[var(--fg-muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fg)]"
              aria-live="polite"
            >
              {result}
            </p>
          ) : null}
        </fieldset>
      </form>

      <footer className="mt-16 border-t border-[var(--border)] pt-6 text-sm text-[var(--fg-faint)]">
        <p>© {new Date().getFullYear()} Sunly Chao</p>
      </footer>
    </section>
  );
}
