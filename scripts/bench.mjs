// Run from a T3 Themes checkout with its sidebar-demo built. See bench/README.md.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { resolve, sep, extname } from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(resolve("package.json"));
const { chromium } = require("playwright");
const { T3_CHAT_THEME, parseThemeFile } = await import(
  pathToFileURL(resolve("src/vendor/t3code/themePalette.ts"))
);
const [previous, current, output] = process.argv.slice(2);
assert.ok(previous && current && output, "Pass old.json, new.json and a results file");
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const sources = { previous: readFileSync(previous), current: readFileSync(current) };
const themes = {
  native: T3_CHAT_THEME,
  previous: parseThemeFile(JSON.parse(sources.previous)),
  current: parseThemeFile(JSON.parse(sources.current)),
};
const root = resolve("public/sidebar-demo");
const index = readFileSync(resolve(root, "demo.html"), "utf8");
const entry = index.match(/src="\.\/(assets\/demo-[\w-]+\.js)"/)?.[1];
assert.ok(entry, "Missing T3 Themes demo entry");
const script = readFileSync(resolve(root, entry), "utf8");

// Repeat demo data before T3 assigns IDs. The app still builds its own rows,
// highlighting and virtual scroll behavior. Never modify the on-disk bundle.
const start = script.indexOf('[{role:`user`,text:`Can themes carry their own CSS?');
const tail = 'only apply to one of them."}]';
const end = script.indexOf(tail, start) + tail.length;
assert.ok(start >= 0 && end > start, "Demo fixture changed, review the four sample messages");
const items = script.slice(start, end);
assert.equal(items.split("{role:").length, 5);
assert.equal(script.split("itemCount:4}").length, 2);
const fixture = (script.slice(0, start) + "Array(12).fill(" + items + ").flat()" +
  script.slice(end)).replace("itemCount:4}", "itemCount:48}");
const mime = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css",
  ".woff2": "font/woff2", ".svg": "image/svg+xml", ".wasm": "application/wasm" };
const missing = new Set();
const server = createServer((req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const file = resolve(root, "." + path);
  try {
    assert.ok(file.startsWith(root + sep));
    const data = path === "/" + entry ? fixture : readFileSync(file);
    res.writeHead(200, { "content-type": mime[extname(file)] || "application/octet-stream" });
    res.end(data);
  } catch {
    missing.add(path);
    res.writeHead(404).end();
  }
});
const viewport = { width: 1440, height: 900 };
const order = ["native", "previous", "current"];
const orders = [[0,1,2], [1,2,0], [2,0,1], [2,1,0], [1,0,2], [0,2,1]];
const runs = [];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
await new Promise(ok => server.listen(0, "127.0.0.1", ok));
const origin = "http://127.0.0.1:" + server.address().port;

async function run(name) {
  const theme = themes[name];
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, colorScheme: "dark" });
  try {
    await context.addInitScript(({ id, custom }) => {
      localStorage.setItem("t3code:themes:v1", JSON.stringify(custom));
      localStorage.setItem("t3code:theme", id);
      localStorage.setItem("t3code:theme-follow-system", "false");
      localStorage.setItem("t3code:theme-appearance-mode", "dark");
    }, { id: theme.id, custom: name === "native" ? [] : [theme] });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", err => errors.push(err.message));
    await page.goto(origin + "/demo.html", { waitUntil: "networkidle" });
    await page.waitForFunction(id => document.documentElement.dataset.themeId === id &&
      document.documentElement.classList.contains("dark") &&
      document.querySelector(".chat-markdown-codeblock"), theme.id, { timeout: 10000 });
    const scroller = page.locator(".messages-timeline-scroll");
    const metrics = await page.context().newCDPSession(page);
    await metrics.send("Performance.enable");
    const get = async () => Object.fromEntries((await metrics.send("Performance.getMetrics"))
      .metrics.map(m => [m.name, m.value]));
    const loop = count => scroller.evaluate(async (el, n) => {
      const frames = [];
      let prev = 0, distance = 0, last = el.scrollTop, moved = 0;
      for (let i = 0; i <= n; i++) {
        const ts = await new Promise(requestAnimationFrame);
        if (i) {
          frames.push(+(ts - prev).toFixed(2));
          const step = Math.abs(el.scrollTop - last);
          distance += step;
          if (step > 0) moved++;
        }
        last = el.scrollTop;
        prev = ts;
        if (i < n) el.scrollTop = 600 + 30 * (60 - Math.abs(60 - ((i + 1) % 120)));
      }
      return { frames, distance, moved };
    }, count);
    const range = await scroller.evaluate(async el => {
      await document.fonts.ready;
      el.scrollTop = 600;
      return el.scrollHeight - el.clientHeight;
    });
    assert.ok(range >= 3000, "Insufficient scroll range " + range);
    await loop(120);
    await page.waitForTimeout(300);
    const a = await get();
    await page.waitForTimeout(1200);
    const b = await get();
    const { frames, distance, moved } = await loop(240);
    const c = await get();
    assert.ok(moved >= 236 && Math.abs(distance - 7200) <= 120, JSON.stringify({ moved, distance }));
    assert.deepEqual(errors, []);
    const delta = (from, to) => Object.fromEntries(
      ["Timestamp", "TaskDuration", "LayoutDuration", "RecalcStyleDuration", "ScriptDuration"]
        .map(k => [k, +((to[k] - from[k]) * 1000).toFixed(3)]));
    return { name, range, distance, moved, idleMs: delta(a, b), scrollMs: delta(b, c), frames };
  } finally { await context.close(); }
}
const info = {
  browser: browser.version(), platform: process.platform, arch: process.arch,
  playwright: require("playwright/package.json").version, viewport, dpr: 1,
  entry, demoHash: sha256(script), messages: 48, native: themes.native.id,
  input: Object.fromEntries(Object.entries(sources).map(([id, raw]) =>
    [id, { bytes: raw.length, sha256: sha256(raw) }])),
};
try {
  // Discard first-use costs before the counterbalanced measured blocks.
  if (!process.env.SMOKE) {
    for (const id of order) await run(id);
    console.log("All three warm-up runs passed.");
  }
  for (const indices of orders.slice(0, process.env.SMOKE ? 1 : orders.length)) {
    for (const i of indices) {
      const result = await run(order[i]);
      assert.equal(missing.size, 0, "Missing demo assets " + [...missing].join(", "));
      runs.push(result);
      writeFileSync(output, JSON.stringify({ info, runs }) + "\n");
      const slow = result.frames.filter(t => t > 25).length;
      console.log(runs.length, result.name, "scroll task ms", result.scrollMs.TaskDuration,
        "idle task ms", result.idleMs.TaskDuration, "intervals >25ms", slow);
    }
  }
} finally {
  await browser.close();
  server.close();
}
