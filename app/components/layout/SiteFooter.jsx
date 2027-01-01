"use client";

import { useSyncExternalStore } from "react";

function subscribeYear() {
  return () => {};
}

function getClientYear() {
  return new Date().getFullYear();
}

function getServerYear() {
  // Static HTML is generated at build time, so this is the build year.
  // After hydration the client snapshot updates it to the visitor's current year.
  return new Date().getFullYear();
}

export default function SiteFooter() {
  const year = useSyncExternalStore(subscribeYear, getClientYear, getServerYear);

  return (
    <footer className="site-footer border-t border-[var(--border)]">
      <div className="mx-auto max-w-5xl px-6 py-6 text-sm text-[var(--fg-faint)] sm:px-8">
        <p>
          ©{" "}
          <time dateTime={String(year)}>{year}</time>{" "}
          Sunly Chao
        </p>
      </div>
    </footer>
  );
}
