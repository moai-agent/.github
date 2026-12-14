"use client";

import { useEffect, useRef, useState } from "react";
import { agentUris } from "./agentUris";
import { cycle, draw, rounds, seconds, terrain, workers } from "./operationsScene";

import { milestones, snapshot, stories, type Choice } from "./operationStories";
import { posters } from "./sceneArt";
import { drawPattern } from "./patternScenes";

const architect = { tree: "0003", agent: "fable-claude-architect", uri: agentUris.fable };
const participants: (typeof architect | (typeof workers)[number] | null)[] = [architect, null, ...workers];

export default function Operations({ playing }: { playing: boolean }) {
  const [scene, setScene] = useState(0);
  const [paused, setPaused] = useState(false);
  const [choice, vote] = useState<Choice>(null);
  const story = stories[scene];
  const canvas = useRef<HTMLCanvasElement>(null);
  const details = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(rounds);
  const [preview, show] = useState(-1);
  const [pinned, pin] = useState(-1);
  const selected = preview < 0 ? pinned : preview;
  const agent = participants[selected];
  const focus = useRef(selected);
  const stopped = useRef(paused);
  const ballot = useRef(choice);
  const blind = scene === 3 && !choice;
  function jump(index: number) {
    pin(-1);
    show(-1);
    seek.current?.(index);
  }
  function switchScene(index: number) {
    if (index === scene) return;
    show(-1);
    pin(-1);
    if (index === 3) vote(null);
    setPaused(false);
    setScene(index);
  }
  const seek = useRef<((index: number) => void) | null>(null);
  const redraw = useRef<(() => void) | null>(null);

  useEffect(() => {
    focus.current = selected;
    stopped.current = paused;
    ballot.current = choice;
    redraw.current?.();
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        show(-1);
        pin(-1);
      }
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [selected, paused, choice]);

  useEffect(() => {
    if (pinned >= 0) details.current?.scrollIntoView({ block: "nearest" });
  }, [pinned]);

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const landscape = document.createElement("canvas");
    const bg = landscape.getContext("2d")!;
    let w = 0,
      h = 0,
      frame = 0,
      elapsed = playing ? 0 : rounds * seconds + seconds / 2,
      previous = 0,
      current = -1;

    function render() {
      const time = elapsed;
      const next = Math.max(0, Math.min(rounds, Math.floor(time / seconds - 1 / 3)));
      if (next !== current) {
        current = next;
        setRound(next);
      }
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(landscape, 0, 0, w, h);
      if (scene === 0) {
        draw(ctx, w, h, time, focus.current, playing);
      } else {
        drawPattern(ctx, w, h, time, focus.current, scene, next, ballot.current);
      }
    }
    seek.current = (index) => {
      stopped.current = true;
      setPaused(true);
      elapsed = (index + 0.55) * seconds;
      render();
    };
    function animate(now: number) {
      if (now - previous >= 30) {
        if (!stopped.current) {
          const releasing = scene === 3 && ballot.current !== null;
          const duration = releasing ? cycle + 3 : cycle;
          if (previous) {
            const speed = releasing && current < rounds ? 3 : 1;
            elapsed += (Math.min(100, now - previous) / 1000) * speed;
          }
          if (elapsed >= duration) {
            if (
              focus.current < 0 &&
              !el.closest(".operations")?.matches(":has(.arena-options:hover, :focus-visible)")
            ) {
              if (scene === 3) vote(null);
              setScene((scene + 1) % stories.length);
              return;
            }
            elapsed = duration - 0.01;
          }
          render();
        }
        previous = now;
      }
      frame = requestAnimationFrame(animate);
    }
    const resize = new ResizeObserver(() => {
      w = el.clientWidth;
      h = el.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio, 2);
      el.width = landscape.width = Math.round(w * dpr);
      el.height = landscape.height = Math.round(h * dpr);
      for (const pen of [bg, ctx]) pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!scene) terrain(bg, w, h);
      if (scene === 3) posters(bg, w, h);
      render();
    });
    const view = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      previous = 0;
      if (entry.isIntersecting && playing) frame = requestAnimationFrame(animate);
    });
    redraw.current = () => {
      if (w && h) render();
    };
    view.observe(el);
    resize.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      view.disconnect();
      resize.disconnect();
      redraw.current = null;
      seek.current = null;
    };
  }, [playing, scene]);

  function interaction(index: number) {
    return {
      "aria-pressed": pinned === index,
      "aria-controls": "agent-details",
      "data-active": selected === index,
      onPointerEnter: (e: React.PointerEvent) => {
        if (e.pointerType === "mouse") show(index);
      },
      onPointerLeave: () => show(-1),
      onFocus: (e: React.FocusEvent) => {
        if (e.target.matches(":focus-visible")) show(index);
      },
      onBlur: () => show(-1),
      onClick: () => {
        show(-1);
        pin(pinned === index ? -1 : index);
      },
    };
  }

  const { headline, note, summary, lanes } = snapshot(scene, round, choice);
  const hiddenIdentity = blind && (selected === 2 || selected === 3);

  return (
    <div className="operations" data-scene={story.slug}>
      <div className="story-picker" role="group" aria-label="Operational examples">
        {stories.map((item, i) => (
          <button key={item.slug} aria-pressed={i === scene} onClick={() => switchScene(i)}>
            {item.name}
          </button>
        ))}
        {playing && (
          <button
            className="story-motion"
            aria-label={paused ? "Play simulation" : "Pause simulation"}
            onClick={() => setPaused(!paused)}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d={paused ? "M4 2L14 8L4 14Z" : "M3 2H6V14H3ZM10 2H13V14H10Z"} />
            </svg>
          </button>
        )}
      </div>
      <button className="lead-agent" {...interaction(0)}>
        <span>Architect · {story.pattern}</span>
        <strong>{story.goal}</strong>
        <span className="story-decision">{headline}</span>
      </button>
      <div className="operations-field">
        <canvas ref={canvas} aria-hidden="true" />
        <button className="maya-channel" {...interaction(1)}>
          Maya
        </button>
        <div className="climbers">
          {(blind ? lanes.slice(0, 2) : lanes).map((lane, i) => (
            <button key={workers[i].agent} className="climber" {...interaction(i + 2)}>
              {scene === 3 ? (
                <>
                  {i < 2 ? (
                    <>
                      <span className="worker-name">
                        {blind ? "Anonymous" : workers[i].harness} · {i === 0 ? "Editorial" : "Immersive"}
                      </span>
                    </>
                  ) : (
                    <>
                      <strong>{i === 2 ? "Accessibility" : "Release"}</strong>
                      <span className="trial-state">
                        {i === 2
                          ? round >= 6
                            ? "Passed"
                            : round >= 3
                              ? "Checking"
                              : "Queued"
                          : round === 8
                            ? "Live in simulation"
                            : round >= 6
                              ? "Approved"
                              : "Pending"}
                      </span>
                      <span className="worker-name">{workers[i].harness} worker</span>
                    </>
                  )}
                </>
              ) : (
                <>
                  <strong>
                    {lane.task === "Sightseeing" ? (
                      <>
                        <span className="full-task">Sightseeing</span>
                        <span className="short-task">Sights</span>
                      </>
                    ) : (
                      lane.task
                    )}
                  </strong>
                  <span className="trial-result">{lane.result}</span>
                  <span className="trial-state" data-rejected={lane.warning}>
                    {lane.state}
                  </span>
                  <span className="worker-name">
                    {blind && i < 2 ? "Anonymous" : workers[i].harness}
                    <span> worker</span>
                  </span>
                  <span className="tree-label">
                    {blind && i < 2 ? "Blind review" : "Worktree " + (i + 1)}
                  </span>
                </>
              )}
            </button>
          ))}
        </div>
        {scene === 3 && (
          <div className="arena-options">
            {(["A", "B"] as const).map((id) => (
              <button
                key={id}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") show(id === "A" ? 2 : 3);
                }}
                onPointerLeave={() => show(-1)}
                onFocus={() => show(id === "A" ? 2 : 3)}
                onBlur={() => show(-1)}
                aria-pressed={choice === id}
                aria-label={
                  id === "A"
                    ? "Choose A, editorial layout with the headline Look closer"
                    : "Choose B, immersive layout with the headline After dark"
                }
                onClick={() => {
                  vote(id);
                  jump(playing ? 0 : 8);
                  if (playing) {
                    stopped.current = false;
                    setPaused(false);
                  }
                }}
              >
                <span>
                  {choice === id ? "Selected " : "Choose "}
                  {id}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      {!blind && (
        <div className="story-track">
          <div className="story-jumps">
            {milestones[scene].map((name, i) => (
              <button key={name} data-current={i === Math.round(round / 4)} onClick={() => jump(i * 4)}>
                {name}
              </button>
            ))}
          </div>
          <input
            type="range"
            min="0"
            max={rounds}
            value={round}
            aria-label="Simulation step"
            aria-valuetext={headline}
            style={{ "--completion": (100 * round) / rounds + "%" } as React.CSSProperties}
            onChange={(e) => jump(Number(e.target.value))}
          />
        </div>
      )}
      <div ref={details} className="operation-detail" id="agent-details">
        {hiddenIdentity ? (
          <>
            <strong>{lanes[selected - 2].detail}</strong>
            <span>Choose a design to reveal the contributors.</span>
          </>
        ) : agent ? (
          <>
            <strong>{agent.agent}</strong>
            <span>{selected === 0 ? note : lanes[selected - 2].detail}</span>
            <code>{agent.uri}</code>
            <code>~/github.com/user/repo/.ahu/worktrees/…{agent.tree}</code>
          </>
        ) : selected === 1 ? (
          <>
            <strong>Maya · {summary}</strong>
            <span>{note}</span>
            <code>wimse://ahu/maya/plans/{story.slug}/v2</code>
          </>
        ) : (
          <>
            <strong>{summary}</strong>
            <span>{note}</span>
          </>
        )}
      </div>
      <span className="simulation-note">
        {scene === 3
          ? "Simulated launch · Your choice stays on this page"
          : "Simulation · Step " + (round + 1) + " of " + (rounds + 1)}
      </span>
    </div>
  );
}
