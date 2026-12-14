import { limit, reserve, retained, workers } from "./operationsScene";

export const stories = [
  { name: "Vacation", slug: "lisbon", pattern: "Grill Me", goal: "Four nights in Lisbon under $1,800" },
  { name: "Gaming PC", slug: "gaming-pc", pattern: "Wayfinder", goal: "Build a 4K gaming PC under $2,500" },
  {
    name: "Post-quantum",
    slug: "pqc-interop",
    pattern: "Goal + Loop",
    goal: "Verify ML-KEM interoperability across three libraries",
  },
  { name: "Website", slug: "observatory", pattern: "Arena", goal: "Launch an observatory website by Friday" },
];
export const milestones = [
  ["First quotes", "Under budget", "Itinerary"],
  ["Requirements", "Fit conflict", "Final build"],
  ["First run", "Mismatch", "Verified"],
  ["Selection", "Access check", "Launch"],
];
export type Choice = "A" | "B" | null;
const usd = (n: number) => "$" + n.toLocaleString("en-US");

function lane(task: string, result: string, state: string, detail: string, warning = false) {
  return { task, result, state, detail, warning };
}

function vacation(round: number) {
  const total = retained(workers[3].trials, round);
  const balance = limit - total;
  const margin = usd(Math.abs(balance)) + (balance < 0 ? " over" : " left");
  const [headline, note] = [
    ["What does the budget cover?", "Traveler · All four nights, travel and meals."],
    ["Can we change the flight dates?", "Traveler · Yes, if we still get four nights."],
    ["Which matters more, location or a view?", "Traveler · Stay central and skip the view."],
    ["Do the tours need to be private?", "Traveler · Small groups are fine."],
    ["What must stay in the itinerary?", "Traveler · A day in Sintra."],
    ["Is a connection acceptable?", "Traveler · Keep the nonstop flight."],
    ["How much should we set aside for food and transit?", "Traveler · Keep $300 in reserve."],
    ["Would you stay in Príncipe Real?", "Traveler · Yes, if Sintra still fits."],
    ["Lisbon itinerary ready for review", "Four nights, three outings and $300 for meals and transit."],
  ][round];
  return {
    headline,
    note,
    summary: usd(total) + " total · " + margin,
    lanes: workers.map((worker, i) => {
      const best = retained(worker.trials, round);
      const rejected = worker.trials[round] > best;
      return lane(
        worker.task,
        usd(best),
        i === 3 ? margin : rejected ? "Kept prior" : worker.label,
        i === 3
          ? usd(reserve) + " reserved for meals and local travel"
          : worker.options[worker.trials.indexOf(best)],
        i === 3 ? balance < 0 : rejected,
      );
    }),
  };
}

export const ceiling = 2500;
export const parts = [
  { cost: 1180, ready: 2 },
  { cost: 740, ready: 3 },
  { cost: 460, ready: 6 },
];

function computer(round: number) {
  const total = parts.reduce((sum, part) => sum + (round >= part.ready ? part.cost : 0), 0);
  const [headline, note] = [
    ["What has to fit?", "Map the display, frame rate, enclosure and price constraints."],
    ["Lock the display target", "4K at 60 fps opens the graphics and CPU decisions."],
    ["Choose a graphics card", "The 320 mm card sets the minimum case clearance."],
    ["Resolve the platform", "The motherboard size narrows the case shortlist."],
    ["The card is 10 mm too long", "The compact case is out. Hold the quote and reopen case selection."],
    ["Keep the graphics card", "Compare larger cases without changing the platform."],
    ["Select the 350 mm case", "30 mm of clearance unblocks the final quote."],
    ["Check the full parts list", "Include the enclosure, cooling and power supply."],
    ["Build ready for review", "The selected parts fit with $120 remaining."],
  ][round];
  const conflict = round === 4 || round === 5;
  return {
    headline,
    note,
    summary: conflict
      ? "Clearance blocks pricing"
      : round >= 7
        ? "All decisions resolved"
        : "Mapping dependencies",
    lanes: [
      lane(
        "Graphics",
        round >= parts[0].ready ? usd(parts[0].cost) : "4K",
        round >= 2 ? "320 mm" : "60 fps",
        "The 320 mm graphics card accounts for 47% of the budget.",
      ),
      lane(
        "Platform",
        round >= parts[1].ready ? usd(parts[1].cost) : "CPU",
        round >= 3 ? "ATX" : "Compare",
        "The processor, motherboard and memory cost $740 together.",
      ),
      lane(
        "Case",
        round >= parts[2].ready ? usd(parts[2].cost) : conflict ? "−10 mm" : "Fit",
        round >= 6 ? "350 mm" : conflict ? "Too short" : "Measure",
        conflict
          ? "The case allows 310 mm. The card needs 320 mm."
          : "The case bundle includes cooling and power.",
        conflict,
      ),
      lane(
        "Budget",
        usd(total),
        round >= 7 ? usd(ceiling - total) + " left" : conflict ? "On hold" : "Subtotal",
        usd(ceiling - total) + " remains after the selected parts.",
        conflict,
      ),
    ],
  };
}

// Simulated counts only. Each ordered pair represents one direction.
export const checks = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 1],
  [2, 1, 2],
  [2, 1, 2],
  [0, 0, 0],
  [1, 1, 1],
  [2, 2, 2],
  [2, 2, 2],
];
function interop(round: number) {
  const [headline, note] = [
    ["Set the stop condition", "All six directions must pass in the same run."],
    ["Start the first pass", "Each library checks both peers."],
    ["Three directions agree", "Reverse the roles for the remaining comparisons."],
    ["Library B disagrees with C", "Keep the report open. Five passes are insufficient."],
    ["Review the failed comparison", "The teams reconcile a fixture mismatch."],
    ["Start a fresh pass", "Discard the old count and repeat all six checks."],
    ["Three directions agree again", "Wait for the reverse comparisons."],
    ["Six of six agree", "The architect checks that every result belongs to this run."],
    ["Goal met · stop the loop", "All six directions passed together on the second run."],
  ][round];
  const counts = checks[round];
  const total = counts.reduce((a, b) => a + b);
  const retry = round === 3 || round === 4;
  return {
    headline,
    note,
    summary: `Run ${round < 5 ? 1 : 2} · ${total} of 6 passed`,
    lanes: [
      ...counts.map((n, i) =>
        lane(
          "Library " + "ABC"[i],
          n + "/2",
          i === 1 && retry ? "Retry" : n === 2 ? "Agreed" : "Testing",
          i === 1 && retry
            ? "B to C failed. Keep this run out of the final report."
            : "Compare results with both other implementations.",
          i === 1 && retry,
        ),
      ),
      lane(
        "Report",
        total + "/6",
        round === 8 ? "Verified" : "Pending",
        "Require every direction to pass in a single run.",
      ),
    ],
  };
}
function website(choice: Choice, round: number) {
  const released = !!choice && round === 8;
  const verified = !!choice && round >= 6;
  const reviewing = !!choice && round >= 3;
  const selected = choice ? "Design " + choice : "";

  return {
    headline: !choice
      ? "Which design would you launch?"
      : released
        ? selected + " launched in simulation"
        : verified
          ? "Release checks passed"
          : reviewing
            ? "Check keyboard access and contrast"
            : selected + " selected for review",
    note: !choice
      ? "Compare the same brief before revealing either contributor."
      : released
        ? "The selected homepage passed its checks and reached the simulated release."
        : verified
          ? "The architect approves the release candidate."
          : "Check that visitors can reach the observatory schedule without a mouse.",
    summary: choice
      ? selected + (released ? " · Live in simulation" : " · Release review")
      : "Waiting for a human choice",
    lanes: [
      lane(
        "Design A",
        "A",
        choice === "A" ? "Selected" : "Editorial",
        "Lead with the observatory and its mission.",
      ),
      lane(
        "Design B",
        "B",
        choice === "B" ? "Selected" : "Immersive",
        "Lead with the night sky and visiting hours.",
      ),
      lane(
        "Access",
        verified ? "Pass" : reviewing ? "Test" : "Wait",
        verified ? "2 of 2" : "Keyboard",
        "Check keyboard navigation and contrast.",
      ),
      lane(
        "Release",
        released ? "Live" : "Fri",
        released ? "Simulated" : verified ? "Approved" : choice ? "Review" : "Pending",
        "Prepare the chosen version for launch review.",
      ),
    ],
  };
}
export function snapshot(scene: number, round: number, choice: Choice) {
  return scene === 0
    ? vacation(round)
    : scene === 1
      ? computer(round)
      : scene === 2
        ? interop(round)
        : website(choice, round);
}
