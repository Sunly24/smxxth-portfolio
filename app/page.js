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
      <div className="mx-auto min-h-screen max-w-5xl px-6 sm:px-8">
        <main>
          <Hero />
          <About />
          <Experience />
          <Work />
          <UpClose />
          <Contact />
        </main>
      </div>
      <SiteFooter />
    </>
  );
}
