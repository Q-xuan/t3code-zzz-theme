// Run from a built T3 Themes checkout with its demo assets. See README.md.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(resolve("package.json"));
const { preview } = await import(pathToFileURL(require.resolve("astro")));
const { chromium } = require("playwright");
const sharp = require("sharp");

// A computed outer shadow can exist but be clipped by T3's paint containment.
// Sample the actual straight edges, away from the rounded corners.
async function checkRing(card, rgb, label) {
  const png = await card.screenshot();
  const { data, info: { width, height } } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  // T3's focus tooltip casts a faint shadow over the right edge.
  const matches = (x, y) => rgb.every((c, i) => Math.abs(data[3 * (y * width + x) + i] - c) < 20);
  for (const t of [0.35, 0.5, 0.65]) {
    const x = Math.floor(t * width), y = Math.floor(t * height);
    for (const [side, found] of Object.entries({
      left: matches(1, y), right: matches(width - 2, y),
      top: matches(x, 1), bottom: matches(x, height - 2),
    })) assert.ok(found, label + " missing " + side + " edge at " + t);
  }
}

async function checkPage(browser, url, colorScheme, deviceScaleFactor) {
  const viewport = { width: 1280, height: 900 };
  const page = await browser.newPage({ viewport, colorScheme, deviceScaleFactor });
  const label = colorScheme + " @" + deviceScaleFactor;
  try {
    await page.goto(url);
    const preview = page.locator('iframe[src*="sidebar-demo"]');
    const frame = preview.contentFrame();
    const card = frame.locator('[data-thread-item] [data-sidebar-row][aria-current="page"]');
    await card.waitFor({ state: "visible" });
    const centerPreview = () => preview.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await centerPreview();
    await card.evaluate(async el => { await el.ownerDocument.fonts.ready; });
    const rect = await card.boundingBox();
    const yellow = [231, 245, 48];
    await checkRing(card, yellow, label);
    await card.hover();
    const button = card.getByRole("button", { name: "Settle thread", exact: true });
    await button.waitFor({ state: "visible" });
    await checkRing(card, yellow, label + " hover");
    const action = await button.boundingBox();
    assert.ok(rect.x + rect.width - action.x - action.width >= 8, label + " button against rim");
    await page.mouse.move(0, 0);
    await page.keyboard.press("Tab");
    await card.focus();
    await centerPreview();
    assert.ok(await card.evaluate(el => el.matches(":focus-visible")));
    await checkRing(card, [255, 112, 38], label + " focus");
    const final = await card.boundingBox();
    assert.equal(final.width, rect.width);
    assert.equal(final.height, rect.height);
    console.log(label, "idle / hover / focus passed");
  } finally { await page.close(); }
}

const server = await preview({ server: { host: "127.0.0.1", port: 4321 }, logLevel: "error" });
try {
  const url = "http://127.0.0.1:" + server.server.address().port + "/themes/sixth-street-fm/";
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    for (const mode of ["dark", "light"]) {
      for (const dpr of [1, 1.25, 2]) await checkPage(browser, url, mode, dpr);
    }
  } finally { await browser.close(); }
} finally { await server.stop(); }
