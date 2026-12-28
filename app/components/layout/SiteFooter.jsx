export default function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border)]">
      <div className="mx-auto max-w-5xl px-6 py-6 text-sm text-[var(--fg-faint)] sm:px-8">
        <p>© {new Date().getFullYear()} Sunly Chao</p>
      </div>
    </footer>
  );
}
