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
            <p className="hero-status">Closed beta · Coming soon</p>
          </div>
          <a href="#vision" className="hero-cue">
            Vision
            <Arrow down />
          </a>
        </section>

        <section className="vision" id="vision" aria-labelledby="vision-heading">
          <h2 id="vision-heading" className="vision-eyebrow">Stop rebuilding your AI stack every week.</h2>
          <div className="vision-statement">
            <h3 className="vision-subheading">
              Stay fast, portable, and provider-independent as frontier capabilities accelerate.
            </h3>
            <p>
              Frontier labs ship fast, breaking bloated abstractions, leaky agent
              wrappers, and fragile tool-use hacks. Ahu gives you a clean, modular
              foundation to harness new capabilities the day they drop.
            </p>
            <ul className="vision-values">
              <li>
                <h4>Build career leverage</h4>
                <p>Develop portable workflows
                and domain judgment that appreciate with every model drop instead
                of throwaway integration work.</p>
              </li>
              <li>
                <h4>Understand every layer</h4>
                <p>Build with modular plugins,
                explicit boundaries, and reproducible context grounded in open
                standards for seamless interoperability.</p>
              </li>
              <li>
                <h4>Use native strengths</h4>
                <p>Put trillion-dollar R&amp;D
                battles to work—tap directly into each lab’s flagship tool-use,
                context, and extension points instead of watering them down with
                generic wrappers.</p>
              </li>
            </ul>
            <p className="vision-closing">
              Like lockfiles, semantic versioning, and declarative infrastructure,
              Ahu replaces prompt-and-pray guesswork and silent context drift with
              explicit contracts, centralized observability, and continuous
              self-improvement.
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
