import Navbar from "./components/layout/Navbar";
import SocialRail from "./components/layout/SocialRail";
import SiteFooter from "./components/layout/SiteFooter";
import Hero from "./components/sections/Hero";
import About from "./components/sections/About";
import Experience from "./components/sections/Experience";
import Work from "./components/sections/Work";
import UpClose from "./components/sections/UpClose";
import Contact from "./components/sections/Contact";

export default function Home() {
  return (
    <>
      <Navbar />
      <SocialRail />
      <main className="min-h-screen">
        <div className="mx-auto max-w-5xl px-6 sm:px-8">
          <Hero />
          <About />
          <Experience />
          <Work />
        </div>
        <UpClose />
        <div className="mx-auto max-w-5xl px-6 sm:px-8">
          <Contact />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
