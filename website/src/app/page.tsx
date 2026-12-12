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
            <p className="hero-status">Closed beta</p>
          </div>
          <a href="#vision" className="hero-cue">
            Vision
            <Arrow down />
          </a>
        </section>

        <section className="vision" id="vision" aria-labelledby="vision-heading">
          <h2 id="vision-heading" className="vision-eyebrow">Why I’m building Ahu</h2>
          <div className="vision-statement">
            <h3 className="vision-subheading">
              I learn by building.
            </h3>
            <p>
              I’m building Ahu for myself. I want room to try things, break them,
              and learn from the repairs while everyone else can get on with their work.
            </p>
            <ul className="vision-values">
              <li>
                <h4>Build with open standards</h4>
                <p>I want to see where shared protocols help different tools work together.</p>
              </li>
              <li>
                <h4>Work with AI agents</h4>
                <p>I want to learn which parts of building software I can hand to agents and what needs my judgment.</p>
              </li>
              <li>
                <h4>Review what changed</h4>
                <p>I run tasks in separate Git worktrees so I can review each change before bringing it into my own work.</p>
              </li>
            </ul>
            <p className="vision-closing">
              If I open Ahu up, what would you try?{" "}
              <a className="vision-contact" href="https://or13.io/#contact">
                Send me a question or share an idea.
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
