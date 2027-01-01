"use client";

import { useSyncExternalStore } from "react";

function subscribeYear() {
  return () => {};
}

function getClientYear() {
  return new Date().getFullYear();
}

function getServerYear() {
  // Static HTML is generated at build time. A null snapshot keeps the
  // prerendered markup stable so hydration does not compare years.
  return null;
}

export default function SiteFooter() {
  const year = useSyncExternalStore(subscribeYear, getClientYear, getServerYear);

  return (
    <footer className="site-footer border-t border-[var(--border)]">
      <div className="mx-auto max-w-5xl px-6 py-6 text-sm text-[var(--fg-faint)] sm:px-8">
        <p>
          ©{" "}
          <time
            className="inline-block min-w-[4ch]"
            dateTime={year ? String(year) : undefined}
          >
            {year ?? ""}
          </time>{" "}
          Sunly Chao
        </p>
      </div>
    </footer>
  );
}
