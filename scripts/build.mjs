import { strict as assert } from "node:assert";
import { readFileSync, writeFileSync } from "node:fs";

const file = path => new URL("../" + path, import.meta.url);
const { colors, syntax } = JSON.parse(readFileSync(file("src/palette.json"), "utf8"));
const css = readFileSync(file("src/theme.css"), "utf8").trim()
  .replace(/url\("([a-z]+\.svg)"\)/g, (_, name) => {
    const svg = readFileSync(file("src/" + name), "utf8").trim().replace(/>\s+</g, "><");
    const encoded = encodeURIComponent(svg).replaceAll("(", "%28").replaceAll(")", "%29");
    return 'url("data:image/svg+xml,' + encoded + '")';
  });

function select(pairs, side, style = false) {
  return Object.fromEntries(Object.entries(pairs).map(([key, pair]) => {
    assert.equal(pair.length, 2, key);
    const color = pair[side];
    assert.match(color, /^#[a-f0-9]{6}$/i, key);
    if (!style) return [key, color];
    const rule = { color };
    if (key === "comment" || key === "emphasis") rule.font_style = "italic";
    if (key === "title" || key === "emphasis.strong") rule.font_weight = 700;
    return [key, rule];
  }));
}

const theme = {
  version: 1,
  id: "sixth-street-fm",
  name: "Sixth Street FM",
  appearance: "dark",
  author: "Q-xuan",
  description: "A late shift on Sixth Street. Carbon black, acid lime and orange tape, with a warm paper day mode. An unofficial Zenless Zone Zero theme.",
  colors: select(colors, 0),
  variants: { light: select(colors, 1) },
  syntax: { dark: select(syntax, 0, true), light: select(syntax, 1, true) },
  css,
};

const output = file("themes/" + theme.id + ".json");
const json = JSON.stringify(theme, null, 2) + "\n";
if (process.argv.includes("--check")) {
  assert.ok(readFileSync(output, "utf8") === json, "Theme is out of date. Run node scripts/build.mjs");
} else {
  writeFileSync(output, json);
}
