import FooterCopyright from "./FooterCopyright";

export default function SiteFooter() {
  // Static HTML is generated at build time, so this is the build year.
  // The client footer receives it as a prop and uses it for the hydration snapshot.
  const buildYear = new Date().getFullYear();
  return <FooterCopyright buildYear={buildYear} />;
}
