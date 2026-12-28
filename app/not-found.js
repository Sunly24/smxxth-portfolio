import Link from "next/link";
import Navbar from "./components/layout/Navbar";
import SiteFooter from "./components/layout/SiteFooter";

export const metadata = {
  title: "Page not found — Chao Sunly",
  description: "The page you requested could not be found.",
};

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main className="mx-auto flex min-h-[70vh] max-w-5xl flex-col justify-center px-6 py-16 sm:px-8">
        <p className="font-[family-name:var(--font-mono)] text-sm uppercase tracking-[0.18em] text-[var(--fg-faint)]">
          404
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-[var(--fg)] sm:text-5xl">
          Page not found
        </h1>
        <p className="mt-4 max-w-xl text-[var(--fg-muted)]">
          The page you requested does not exist or may have moved. Head back to
          the portfolio to keep browsing.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex min-h-11 w-fit items-center rounded-full px-6 py-3 text-sm font-medium transition hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fg)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]"
          style={{ backgroundColor: "var(--btn-bg)", color: "var(--btn-fg)" }}
        >
          Back to home
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}
