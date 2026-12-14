import CoordinationDiagram from "@/components/Landing/CoordinationDiagram";
import HeroMoai from "@/components/Landing/HeroMoai";
import HeroTagline from "@/components/Landing/HeroTagline";
import SectionDots from "@/components/Landing/SectionDots";
import "@/components/Landing/landing.css";

function Arrow({ down = false }: { down?: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={down ? { transform: "rotate(90deg)" } : undefined}
    >
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

export default function Home() {
  return (
    <div className="landing">
      <SectionDots />

      <header className="topbar">
        <span className="topbar-name">moai-agent</span>
        <a href="#vision" className="topbar-link">
          Vision
        </a>
      </header>

      <main>
        <section className="hero" id="top">
          <HeroMoai />
          <div className="hero-text">
            <h1 className="hero-mark glitch-container glitch-rgb" data-text="ahu">
              ahu
            </h1>
            <HeroTagline />
            <p className="hero-status">Personal research project</p>
          </div>
          <a href="#vision" className="hero-cue">
            Explore the idea
            <Arrow down />
          </a>
        </section>

        <section className="vision" id="vision" aria-labelledby="vision-heading">
          <h2 id="vision-heading" className="vision-eyebrow">Why I’m building Ahu</h2>
          <div className="vision-statement">
            <h3 className="vision-subheading">
              I’m building Ahu to stay sharp as software engineering evolves.
            </h3>
            <p>
              It’s where I experiment with workflow design, delegation, and isolation
              across frontier AI harnesses, using emerging internet and identity standards.
            </p>
            <p className="vision-closing">
              <a href="#how-it-works">
                How Ahu works
                <Arrow down />
              </a>
            </p>
          </div>
        </section>
        <CoordinationDiagram />
      </main>

      <footer className="footer">
        <span>moai-agent</span>
        <a href="#top">Back to top</a>
      </footer>
    </div>
  );
}
