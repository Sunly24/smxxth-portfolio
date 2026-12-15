import Navbar from "./components/Navbar";
import SocialRail from "./components/SocialRail";
import Hero from "./components/Hero";
import About from "./components/About";
import Experience from "./components/Experience";
import Work from "./components/Work";
import UpClose from "./components/UpClose";
import Contact from "./components/Contact";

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
    </>
  );
}
