import { MathUtils, Vector3 } from "three";

const { randFloat: between, randInt: integer } = MathUtils;

export type Work = {
  point: Vector3;
  parent?: Work;
  born: number;
  retired: number;
  start: number;
  end: number;
};

export type Person = {
  architect: boolean;
  side: number;
  attention: { task: Work; at: number; angle: number }[];
};

export type Exchange = {
  from: Work | Person;
  to: Work | Person;
  start: number;
  end: number;
  curve: number;
};

// Times are relative to this goal. A single schedule drives focus, communication
// and completion so an exchange is tied to the work it changes.
export function teamScene(first = false) {
  const work: Work[] = [];
  const people: Person[] = [];
  const exchanges: Exchange[] = [];
  const size = first ? 6 : integer(3, 7);
  const lanes = size >= 5 && (first || size === 7 || Math.random() < .62) ? 3 : 2;
  const revise = size > 3 && (first || Math.random() < .6);
  const mirror = Math.random() < .5 ? 1 : -1;

  function node(x: number, y: number, born: number, parent?: Work): Work {
    const task = { point: new Vector3(x * mirror, y, between(-.22, .22)), parent,
      born, retired: Infinity, start: Infinity, end: Infinity };
    work.push(task);
    return task;
  }
  function person(architect: boolean, side: number): Person {
    const agent = { architect, side, attention: [] };
    people.push(agent);
    return agent;
  }
  function focus(agent: Person, task: Work, at: number, angle: number) {
    agent.attention.push({ task, at, angle });
  }
  function assign(task: Work, angle: number) {
    const worker = person(false, Math.sign(task.point.x));
    focus(worker, task, task.born + .46, angle);
    return worker;
  }
  function send(from: Exchange["from"], to: Exchange["to"], start: number, duration = between(.52, .86)) {
    exchanges.push({ from, to, start, end: start + duration, curve: between(.15, .32) });
  }

  const goal = node(between(-.18, .18), between(-.61, -.51), 0);
  const lead = person(true, -1);
  const partner = lanes === 3 && (first || Math.random() < .55) ? person(true, 1) : lead;
  focus(lead, goal, 0, -2.85);
  if (partner !== lead) {
    focus(partner, goal, 0, -.92);
    send(lead, partner, .14, .55);
  }

  const branches = Array.from({ length: lanes }, (_, i) => {
    const side = i * 2 / (lanes - 1) - 1;
    const x = side * between(.5, .76) + between(-.1, .1);
    const task = node(x, between(-.22, .1) + (side === 0 ? .13 : 0), .53 + i * .19, goal);
    const worker = assign(task, side * mirror < 0 ? -2.85 : -.29);
    const owner = side > 0 ? partner : lead;
    send(owner, task, task.born, .48);
    return { task, worker, owner, side, x, children: [] as Work[] };
  });

  // Give each branch its own space. Reserve a free spot on another branch
  // for the alternate approach when the original one is abandoned.
  const blocked = branches[integer(0, lanes - 1)];
  const alternate = branches[(branches.indexOf(blocked) + 1) % lanes];
  function extend(branch: typeof blocked, born: number) {
    const offset = branch.children.length ? .22 : -.18;
    const child = node(branch.x + offset + between(-.1, .1), between(.43, .67), born, branch.task);
    branch.children.push(child);
    return child;
  }
  for (let i = 0; i < size - lanes - 1; i++) {
    const open = branches.filter(b => b.children.length < (revise && b === alternate ? 1 : 2));
    const branch = i === 0 ? blocked : open[integer(0, open.length - 1)];
    const child = extend(branch, 1.4 + i * .16);
    send(branch.worker, child, child.born, .46);
  }

  const rethink = between(3.65, 4.3);
  if (revise) {
    const old = blocked.children[0];
    old.start = 2.25;
    old.retired = rethink + 1.25;
    const worker = assign(old, 1.3);
    send(worker, old, 2.35);
    send(worker, blocked.owner, rethink - .75, .75);
    focus(blocked.owner, blocked.task, rethink, -1.35);
    send(blocked.owner, old, rethink + .42, .83);
    const replacement = extend(alternate, old.retired + .68);
    focus(blocked.owner, alternate.task, old.retired, -1.8);
    send(blocked.owner, replacement, old.retired + .24, .92);
    send(blocked.owner, alternate.worker, replacement.born + .28);
    focus(blocked.owner, goal, replacement.born + 1, blocked.owner === lead ? -2.85 : -.92);
  }

  let reviewed = 0;
  for (const branch of branches) {
    const { task, worker, owner, children, side } = branch;
    const affected = revise && (branch === blocked || branch === alternate);
    let next = revise && branch === blocked ? rethink + 1.25 : between(1.95, 2.45);
    send(owner, worker, task.born + between(.63, .89));
    for (const child of children) {
      if (child.retired !== Infinity) continue;
      child.start = Math.max(next, child.born + .55);
      child.end = child.start + between(1.45, 2.35);
      const childWorker = assign(child, 1.55 - side * mirror * .42);
      send(childWorker, child, child.start + .16, .54);
      send(child, childWorker, child.end - .55, .55);
      next = child.end + .55;
    }
    task.start = Math.max(next, affected ? rethink + 2.7 : 0);
    task.end = task.start + between(1.55, 2.45);
    send(worker, task, task.start + .12);
    send(worker, owner, task.end - .1);
    reviewed = Math.max(reviewed, task.end + .8);
  }
  goal.start = reviewed;
  goal.end = reviewed + 1.55;
  if (partner !== lead) send(partner, lead, reviewed - .25);
  send(lead, goal, goal.end - .85, .85);
  return { work, people, exchanges, goal, duration: goal.end + 2.1 };
}
