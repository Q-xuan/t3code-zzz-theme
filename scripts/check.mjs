import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const file = readFileSync(new URL("../themes/sixth-street-fm.json", import.meta.url));
const theme = JSON.parse(file);
assert.ok(file.length <= 24 * 1024, "Keep the complete theme within 24 KiB");
assert.equal(theme.version, 1);
assert.equal(theme.id, "sixth-street-fm");
assert.equal(theme.appearance, "dark");
assert.deepEqual(Object.keys(theme.variants), ["light"]);
assert.ok(theme.css.length > 0 && theme.css.length <= 100_000);
assert.doesNotMatch(theme.css, /@import|image-set\s*\(|url\s*\((?!["']?data:image\/svg\+xml)/i);
// Keep the two illustrations static, with no ambient motion or filtered layers.
assert.doesNotMatch(theme.css, /@(?:-webkit-)?keyframes|\b(?:(?:backdrop-)?filter|mask(?:-image)?|will-change|animation[\w-]*|transition[\w-]*)\s*:/i);
const images = [...theme.css.matchAll(/url\("data:image\/svg\+xml;base64,([\w+/=]+)"\)/g)];
assert.equal(images.length, 2);
for (const [, encoded] of images) {
  const svg = Buffer.from(encoded, "base64").toString("utf8");
  assert.match(svg, /^<svg\b[\s\S]*<\/svg>$/);
  assert.doesNotMatch(svg, /<(?:animate\w*|set|filter|image|script|foreignObject)\b/i);
}
console.log(file.length + " bytes, " + images.length + " static SVGs");

function luminance(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/i);
  const linear = hex.slice(1).match(/../g).map(part => {
    const c = parseInt(part, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

// Semantic foregrounds sit on the corresponding *Surface tokens in T3 Code.
const pairs = {
  text: ["canvas", "surface", "surfaceRaised", "surfaceOverlay", "muted"],
  textMuted: ["canvas", "surface", "surfaceRaised", "surfaceOverlay"],
  mutedForeground: ["muted", "canvas", "surface"],
  secondaryForeground: ["secondary"],
  secondaryLabel: ["canvas", "surface", "sidebar"],
  placeholder: ["canvas", "surface", "surfaceRaised"],
  toolbarForeground: ["toolbar"],
  toolbarControlForeground: ["toolbarControl", "toolbarControlHover"],
  accent: ["canvas", "surface"],
  accentForeground: ["accent"],
  accentSurfaceForeground: ["accentSurface"],
  messageForeground: ["messageSurface"],
  messageActionForeground: ["messageAction", "messageActionHover"],
  codeForeground: ["codeBackground"],
  searchMatchForeground: ["searchMatchBackground"],
  searchMatchActiveForeground: ["searchMatchActiveBackground"],
  sidebarForeground: ["sidebar", "sidebarControlSurface", "sidebarRowActive", "sidebarRowSelected", "sidebarRowHover"],
  sidebarMutedForeground: ["sidebar", "sidebarRowActive", "sidebarRowHover", "sidebarRowSelected"],
  errorForeground: ["errorSurface", "canvas"],
  warningForeground: ["warningSurface", "canvas"],
  updateForeground: ["updateSurface", "canvas"],
  terminalForeground: ["terminalBackground", "terminalSelection"],
  terminalCursor: ["terminalBackground"],
};
for (const [mode, colors] of Object.entries({ dark: theme.colors, light: theme.variants.light })) {
  assert.equal(Object.keys(colors).length, 61);
  assert.equal(Object.keys(theme.syntax[mode]).length, 29);
  assert.deepEqual(Object.keys(colors), Object.keys(theme.colors));
  Object.values(colors).forEach(luminance);
  let n = 0, min = Infinity;
  function check(label, fg, bg) {
    const a = luminance(fg), b = luminance(colors[bg] ?? bg);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    assert.ok(ratio >= 4.5, [mode, label, bg, ratio.toFixed(2)].join(" / "));
    n++;
    min = Math.min(min, ratio);
  }
  for (const [fg, surfaces] of Object.entries(pairs)) {
    for (const bg of surfaces) check(fg, colors[fg], bg);
  }
  for (const [token, style] of Object.entries(theme.syntax[mode])) {
    check(token, style.color, "codeBackground");
  }
  // The active card can inherit either text variable, depending on the T3 build.
  // A white title on the lime gradient passed the base palette tests alone.
  const active = theme.css.match(/\[data-thread-item\] \[aria-current\]:not\([^{}]+\)\s*\{([^}]+)\}/)?.[1];
  assert.ok(active, "Missing active thread CSS");
  for (const variable of ["--contrast-foreground", "--contrast-sidebar-foreground"]) {
    assert.ok(active.includes(variable + ": var(--fm-ink)"), variable);
  }
  assert.match(theme.css, /\[aria-current="page"\] span\[dir\]\s*\{\s*color: var\(--fm-ink\)/);
  const ink = theme.css.match(/--fm-ink:\s*(#[a-f0-9]{6})/i)?.[1];
  const stops = active.match(/linear-gradient\(110deg, ([^)]+)\)/)?.[1].split(", ");
  assert.equal(stops?.length, 2);
  for (const stop of stops) check("selected thread title", ink, stop);
  console.log(mode, n, "contrast checks passed. Minimum", min.toFixed(2));
}
