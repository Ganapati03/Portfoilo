import { lazy, Suspense } from "react";
import { Hero } from "@/components/portfolio/Hero";
import { Navbar } from "@/components/portfolio/Navbar";
import { WelcomeGate } from "@/components/portfolio/WelcomeGate";
import { useAnalytics } from "@/hooks/useAnalytics";

// Lazy-load below-the-fold sections & floating widget to minimize initial JS execution
const About = lazy(() => import("@/components/portfolio/About").then((m) => ({ default: m.About })));
const Skills = lazy(() => import("@/components/portfolio/Skills").then((m) => ({ default: m.Skills })));
const Certifications = lazy(() =>
  import("@/components/portfolio/Certifications").then((m) => ({ default: m.Certifications }))
);
const Experience = lazy(() => import("@/components/portfolio/Experience"));
const Education = lazy(() => import("@/components/portfolio/Education").then((m) => ({ default: m.Education })));
const Contact = lazy(() => import("@/components/portfolio/Contact").then((m) => ({ default: m.Contact })));
const Footer = lazy(() => import("@/components/portfolio/Footer").then((m) => ({ default: m.Footer })));
const ChatWidget = lazy(() => import("@/components/portfolio/ChatWidget").then((m) => ({ default: m.ChatWidget })));

const SectionFallback = () => <div className="min-h-[30vh] bg-background" />;

const Portfolio = () => {
  // Track page visit
  useAnalytics("/", "Portfolio Home");

  return (
    <div className="min-h-screen bg-background text-foreground relative">
      <WelcomeGate />
      <Navbar />
      <main>
        <Hero />
        <Suspense fallback={<SectionFallback />}>
          <About />
          <Skills />
          <Certifications />
          <Experience />
          <Education />
          <Contact />
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <Footer />
        <ChatWidget />
      </Suspense>
    </div>
  );
};

export default Portfolio;
