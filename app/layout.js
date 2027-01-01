import { DM_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { SpeedInsights } from "@vercel/speed-insights/next";
import PlumBackground from "./components/effects/PlumBackground";
import SwarmLayer from "./components/effects/SwarmLayer";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ibm-plex-mono",
});

export const metadata = {
  metadataBase: new URL("https://smxxth-portfolio.vercel.app"),
  title: "Chao Sunly — Portfolio",
  description:
    "Mobile & Web Developer based in Phnom Penh. Building thoughtful products for the web.",
  openGraph: {
    title: "Chao Sunly — Portfolio",
    description:
      "Mobile & Web Developer based in Phnom Penh. Building thoughtful products for the web.",
    url: "https://smxxth-portfolio.vercel.app",
    siteName: "Chao Sunly — Portfolio",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Chao Sunly — Portfolio",
    description:
      "Mobile & Web Developer based in Phnom Penh. Building thoughtful products for the web.",
  },
};

const themeInitScript = `
(() => {
  try {
    const stored = localStorage.getItem("theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const dark = stored === "dark" || (!stored && prefersDark);
    if (dark) document.documentElement.classList.add("dark");
  } catch (_) {}
  const setLayoutWidth = () => {
    document.documentElement.style.setProperty(
      "--layout-width",
      document.documentElement.clientWidth + "px",
    );
  };
  setLayoutWidth();
  window.addEventListener("resize", setLayoutWidth);
})();
`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${dmSans.variable} ${ibmPlexMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="page-grain antialiased overflow-x-hidden">
        <PlumBackground />
        {children}
        <SwarmLayer />
        <SpeedInsights />
      </body>
    </html>
  );
}
