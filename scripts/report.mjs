import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const file = name => new URL("../" + name, import.meta.url);
const { info, runs } = JSON.parse(readFileSync(process.argv[2] ?? file("bench/scroll.json")));
const hash = createHash("sha256").update(readFileSync(file("themes/sixth-street-fm.json"))).digest("hex");
assert.equal(info.input.current.sha256, hash, "The measured theme differs from the shipped JSON");
assert.equal(runs.length, 18, "A full report needs six rounds of three themes");
const names = ["native", "previous", "current"];
const orders = new Set();
for (let i = 0; i < runs.length; i += 3) {
  const order = runs.slice(i, i + 3).map(run => run.name);
  assert.deepEqual(order.toSorted(), names.toSorted());
  orders.add(order.join());
}
assert.equal(orders.size, 6);
for (const run of runs) {
  assert.equal(run.frames.length, 240);
  assert.ok(run.frames.every(t => Number.isFinite(t) && t > 0));
  assert.ok(run.moved >= 236 && Math.abs(run.distance - 7200) <= 120);
  for (const segment of [run.idleMs, run.scrollMs]) {
    assert.ok(segment.Timestamp > 0 && segment.TaskDuration >= 0);
  }
}

// Each group has six independent runs. Pool frame intervals, but take
// medians across whole runs for activity and idle cost.
const median = xs => {
  const sorted = xs.toSorted((a, b) => a - b);
  return (sorted[2] + sorted[3]) / 2;
};
const fixed = n => n.toFixed(2);
console.log(info.platform, info.arch, info.browser, info.native, info.messages + " messages");
console.table(names.map(name => {
  const group = runs.filter(r => r.name === name);
  const frames = group.flatMap(r => r.frames).sort((a, b) => a - b);
  const pct = p => frames[Math.ceil(frames.length * p) - 1];
  const slow = frames.filter(t => t > 25).length;
  const medianMs = key => median(group.map(r => r.scrollMs[key]));
  return {
    name, samples: frames.length, p95: pct(0.95), p99: pct(0.99), max: frames.at(-1),
    ">25ms": slow, "slow %": fixed(100 * slow / frames.length),
    "task ms/run": fixed(medianMs("TaskDuration")),
    "task ms/step": fixed(medianMs("TaskDuration") / 240),
    "style ms/run": fixed(medianMs("RecalcStyleDuration")),
    "layout ms/run": fixed(medianMs("LayoutDuration")),
    "idle ms/s": fixed(median(group.map(r => r.idleMs.TaskDuration * 1000 / r.idleMs.Timestamp))),
  };
}));
