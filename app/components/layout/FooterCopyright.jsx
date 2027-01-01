"use client";

import { useCallback, useSyncExternalStore } from "react";

function subscribeYear() {
  return () => {};
}

function getClientYear() {
  return new Date().getFullYear();
}

export default function FooterCopyright({ buildYear }) {
  const getServerYear = useCallback(() => buildYear, [buildYear]);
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
