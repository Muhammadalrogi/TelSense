#!/usr/bin/env node
/**
 * TelSense — build tokens.css (+ contrast report + generated Markdown tables) from tokens.json.
 * No dependencies. Usage (from project root):  node design-system/source/build-tokens.mjs
 *
 * tokens.json is the single source of truth. Never edit tokens.css by hand.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const T = JSON.parse(readFileSync(join(ROOT, "tokens.json"), "utf8"));
const P = T.meta.cssPrefix; // "ts"

/* ---------- helpers ---------- */
const isToken = (o) => o && typeof o === "object" && "$value" in o;
function walk(obj, path = [], out = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith("$")) continue;
    if (isToken(v)) out.push({ path: [...path, k], token: v });
    else if (v && typeof v === "object") walk(v, [...path, k], out);
  }
  return out;
}
function get(path) {
  return path.split(".").reduce((o, k) => (o ? o[k] : undefined), T);
}
/** resolve {a.b.c} aliases to a raw value */
function resolve(value, seen = new Set()) {
  if (typeof value === "string" && /^\{[^}]+\}$/.test(value)) {
    const ref = value.slice(1, -1);
    if (seen.has(ref)) throw new Error("Circular alias " + ref);
    seen.add(ref);
    const t = get(ref);
    if (!isToken(t)) throw new Error("Unknown alias " + ref);
    return resolve(t.$value, seen);
  }
  return value;
}
const aliasVar = (value) => {
  const ref = value.slice(1, -1); // color.purple.700
  return `var(--${P}-${ref.split(".").join("-")})`;
};
const cssValue = (t) => {
  const v = t.$value;
  if (typeof v === "string" && /^\{[^}]+\}$/.test(v)) return aliasVar(v);
  if (t.$type === "cubicBezier") return `cubic-bezier(${v.join(", ")})`;
  if (typeof v === "number") return String(v);
  return v;
};

/* ---------- contrast ---------- */
function hexToRgb(hex) {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}
function lum(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/* ---------- CSS ---------- */
const lines = [];
const L = (s = "") => lines.push(s);
L(`/**`);
L(` * TelSense Design System — tokens.css  (v${T.meta.version}, ${T.meta.status})`);
L(` * GENERATED from tokens.json by design-system/source/build-tokens.mjs — do not edit by hand.`);
L(` * Theme: set data-theme="light" | "dark" on <html>. Without it, the OS preference is used.`);
L(` * Direction: set dir="rtl" lang="ar" or dir="ltr" lang="en" on <html>.`);
L(` */`);
L(`@import url("https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Sans+Arabic:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap");`);
L();
L(`:root {`);
L(`  /* ===== Primitive colors (do not use directly in components; use theme tokens) ===== */`);
for (const { path, token } of walk(T.color)) L(`  --${P}-color-${path.join("-")}: ${cssValue(token)};`);
L();
L(`  /* ===== Typography ===== */`);
for (const { path, token } of walk(T.font)) L(`  --${P}-font-${path.join("-")}: ${cssValue(token)};`);
L(`  --${P}-font-family-base: var(--${P}-font-family-sans);`);
for (const { path, token } of walk(T.typography)) {
  const n = path.join("-");
  const v = token.$value;
  L(`  --${P}-type-${n}-size: ${v.fontSize};`);
  L(`  --${P}-type-${n}-line-height: ${v.lineHeight};`);
  L(`  --${P}-type-${n}-line-height-ar: ${v.lineHeightAr};`);
  L(`  --${P}-type-${n}-weight: ${v.fontWeight};`);
  L(`  --${P}-type-${n}-letter-spacing: ${v.letterSpacing};`);
}
L();
const simpleGroups = [
  ["space", "space"], ["radius", "radius"], ["border-width", "border-width"], ["focus", "focus"],
  ["size", "size"], ["breakpoint", "breakpoint"], ["layout", "layout"], ["z-index", "z"],
];
for (const [group, name] of simpleGroups) {
  L(`  /* ===== ${group} ===== */`);
  for (const { path, token } of walk(T[group])) L(`  --${P}-${name}-${path.join("-")}: ${cssValue(token)};`);
  L();
}
L(`  /* ===== Icons ===== */`);
L(`  --${P}-icon-stroke-width: ${T.icon["stroke-width"].$value};`);
L();
L(`  /* ===== Motion ===== */`);
for (const { path, token } of walk(T.motion.duration)) L(`  --${P}-duration-${path.join("-")}: ${cssValue(token)};`);
for (const { path, token } of walk(T.motion.easing)) L(`  --${P}-easing-${path.join("-")}: ${cssValue(token)};`);
L(`}`);
L();

function themeBlock(mode) {
  const out = [];
  out.push(`  color-scheme: ${mode};`);
  for (const { path, token } of walk(T.theme[mode])) out.push(`  --${P}-${path.join("-")}: ${cssValue(token)};`);
  for (const { path, token } of walk(T.shadow[mode])) out.push(`  --${P}-shadow-${path.join("-")}: ${cssValue(token)};`);
  out.push(`  --${P}-focus-ring: 0 0 0 var(--${P}-focus-ring-offset) var(--${P}-bg-surface), 0 0 0 calc(var(--${P}-focus-ring-offset) + var(--${P}-focus-ring-width)) var(--${P}-border-focus);`);
  return out;
}
L(`/* ===== Light theme (default) ===== */`);
L(`:root,`);
L(`[data-theme="light"] {`);
themeBlock("light").forEach((l) => L(l));
L(`}`);
L();
L(`/* ===== Dark theme ===== */`);
L(`[data-theme="dark"] {`);
themeBlock("dark").forEach((l) => L(l));
L(`}`);
L(`@media (prefers-color-scheme: dark) {`);
L(`  :root:not([data-theme="light"]) {`);
themeBlock("dark").forEach((l) => L("  " + l));
L(`  }`);
L(`}`);
L();
L(`/* ===== Direction & script ===== */`);
L(`:lang(ar) {`);
L(`  --${P}-font-family-base: var(--${P}-font-family-arabic);`);
L(`}`);
L(`html {`);
L(`  font-family: var(--${P}-font-family-base);`);
L(`  font-size: var(--${P}-type-body-md-size);`);
L(`  line-height: var(--${P}-type-body-md-line-height);`);
L(`  color: var(--${P}-text-primary);`);
L(`  background: var(--${P}-bg-canvas);`);
L(`  -webkit-font-smoothing: antialiased;`);
L(`}`);
L();
L(`/* ===== Typography helper classes (Arabic line-heights applied automatically) ===== */`);
for (const { path, token } of walk(T.typography)) {
  const n = path.join("-");
  const v = token.$value;
  const fam = n === "code" ? `var(--${P}-font-family-mono)` : "inherit";
  L(`.${P}-type-${n} { font-family: ${fam}; font-size: var(--${P}-type-${n}-size); line-height: var(--${P}-type-${n}-line-height); font-weight: var(--${P}-type-${n}-weight); letter-spacing: var(--${P}-type-${n}-letter-spacing);${v.fontVariantNumeric ? ` font-variant-numeric: ${v.fontVariantNumeric};` : ""}${n === "overline" ? " text-transform: uppercase;" : ""} }`);
  L(`:lang(ar) .${P}-type-${n}, .${P}-type-${n}:lang(ar) { line-height: var(--${P}-type-${n}-line-height-ar); letter-spacing: 0;${n === "overline" ? " text-transform: none;" : ""} }`);
}
L();
L(`/* ===== Reduced motion ===== */`);
L(`@media (prefers-reduced-motion: reduce) {`);
L(`  :root { --${P}-duration-fast: 0ms; --${P}-duration-base: 0ms; --${P}-duration-moderate: 0ms; --${P}-duration-slow: 0ms; --${P}-duration-shimmer: 0ms; }`);
L(`}`);
writeFileSync(join(ROOT, "tokens.css"), lines.join("\n") + "\n");

/* ---------- Contrast report ---------- */
const checks = [];
function check(mode, fg, bg, min, kind) {
  const f = resolve(get(`theme.${mode}.${fg}`)?.$value ?? `{${fg}}`);
  const b = resolve(get(`theme.${mode}.${bg}`)?.$value ?? `{${bg}}`);
  const ratio = contrast(f, b);
  checks.push({ mode, fg, bg, fgHex: f, bgHex: b, ratio: +ratio.toFixed(2), min, kind, pass: ratio >= min });
}
for (const mode of ["light", "dark"]) {
  const bgs = ["bg.canvas", "bg.surface", "bg.raised", "bg.sunken", "bg.hover", "bg.selected"];
  for (const bg of bgs) { check(mode, "text.primary", bg, 4.5, "text"); check(mode, "text.secondary", bg, 4.5, "text"); }
  for (const bg of ["bg.canvas", "bg.surface", "bg.selected", "bg.hover"]) check(mode, "text.brand", bg, 4.5, "text");
  for (const bg of ["action.primary", "action.primary-hover", "action.primary-active"]) check(mode, "text.on-brand", bg, 4.5, "text");
  for (const bg of ["action.danger", "action.danger-hover"]) check(mode, "action.on-danger", bg, 4.5, "text");
  check(mode, "text.on-highlight", "bg.highlight", 4.5, "text");
  check(mode, "text.inverse", "bg.inverse", 4.5, "text");
  for (const tone of ["neutral", "brand", "success", "warning", "error", "info"]) {
    check(mode, `status.${tone}-fg`, `status.${tone}-bg`, 4.5, "text");
    check(mode, `status.${tone}-fg`, "bg.surface", 4.5, "text");
    check(mode, `status.${tone}-fg`, "bg.canvas", 4.5, "text");
  }
  for (const bg of ["bg.surface", "bg.canvas"]) {
    check(mode, "border.strong", bg, 3, "ui");
    check(mode, "border.focus", bg, 3, "ui");
    check(mode, "action.primary", bg, 3, "ui");
  }
  for (let i = 1; i <= 6; i++) { check(mode, `chart.series-${i}`, "bg.surface", 3, "graphic"); }
  check(mode, "chart.seq-5", "bg.surface", 3, "graphic");
  check(mode, "text.disabled", "bg.surface", 0, "exempt (disabled)");
}
writeFileSync(join(ROOT, "source", "contrast-report.json"), JSON.stringify(checks, null, 2));
writeFileSync(join(ROOT, "source", "contrast-report.js"), "window.TS_CONTRAST = " + JSON.stringify(checks) + ";\n");
const fails = checks.filter((c) => !c.pass);

/* ---------- Generated Markdown blocks (injected into DESIGN_SYSTEM.md) ---------- */
const md = {};
{
  const rows = walk(T.color).map(({ path, token }) => {
    const e = token.$extensions?.telsense ?? {};
    return `| \`--${P}-color-${path.join("-")}\` | \`${token.$value}\` | ${e.origin ?? "data-viz"}${e.name ? ` (${e.name})` : ""} | ${e.use ?? ""} |`;
  });
  md["color-primitives"] = ["| CSS variable | Value | Origin | Use |", "|---|---|---|---|", ...rows].join("\n");
}
{
  const light = walk(T.theme.light);
  const rows = light.map(({ path, token }) => {
    const dk = get(`theme.dark.${path.join(".")}`);
    const fmt = (t) => `\`${resolve(t.$value)}\`` + (String(t.$value).startsWith("{") ? ` ← \`${t.$value}\`` : "");
    return `| \`--${P}-${path.join("-")}\` | ${fmt(token)} | ${fmt(dk)} |`;
  });
  md["theme-colors"] = ["| CSS variable | Light | Dark |", "|---|---|---|", ...rows].join("\n");
}
{
  const rows = walk(T.typography).map(({ path, token }) => {
    const v = token.$value;
    return `| \`${path.join("-")}\` | ${v.fontSize} | ${v.lineHeight} | ${v.lineHeightAr} | ${v.fontWeight} | ${v.letterSpacing} | ${v.fontVariantNumeric ?? ""}${v.textTransform ?? ""} |`;
  });
  md["typography"] = ["| Style (`--ts-type-<style>-*`) | Size | Line height (LTR) | Line height (Arabic) | Weight | Letter spacing | Notes |", "|---|---|---|---|---|---|---|", ...rows].join("\n");
}
{
  const g = (group, name) => walk(T[group]).map(({ path, token }) => `| \`--${P}-${name}-${path.join("-")}\` | \`${cssValue(token)}\` | ${token.$extensions?.telsense?.use ?? ""} |`);
  md["scales"] = [
    "| Token | Value | Use |", "|---|---|---|",
    ...g("space", "space"), ...g("radius", "radius"), ...g("border-width", "border-width"), ...g("focus", "focus"),
    ...g("size", "size"), ...g("breakpoint", "breakpoint"), ...g("layout", "layout"), ...g("z-index", "z"),
    ...walk(T.motion.duration).map(({ path, token }) => `| \`--${P}-duration-${path.join("-")}\` | \`${cssValue(token)}\` | |`),
    ...walk(T.motion.easing).map(({ path, token }) => `| \`--${P}-easing-${path.join("-")}\` | \`${cssValue(token)}\` | |`),
  ].join("\n");
}
{
  const rows = ["light", "dark"].flatMap((m) => walk(T.shadow[m]).map(({ path, token }) => `| \`--${P}-shadow-${path.join("-")}\` | ${m} | \`${token.$value}\` |`));
  md["shadows"] = ["| CSS variable | Theme | Value |", "|---|---|---|", ...rows].join("\n");
}
{
  const rows = checks.map((c) => `| ${c.mode} | \`${c.fg}\` ${c.fgHex} | \`${c.bg}\` ${c.bgHex} | **${c.ratio}:1** | ${c.min ? c.min + ":1" : "—"} (${c.kind}) | ${c.pass ? "✅ Pass" : "❌ Fail"} |`);
  md["contrast"] = [`Computed by \`build-tokens.mjs\` (WCAG 2.x relative luminance). ${checks.length} pairs checked, ${fails.length} failing.`, "", "| Theme | Foreground | Background | Ratio | Required | Result |", "|---|---|---|---|---|---|", ...rows].join("\n");
}
{
  const M = T.mapping; const out = [];
  for (const [family, entries] of Object.entries(M)) {
    if (family.startsWith("$")) continue;
    const shape = entries.$shape ? ` · shape: \`${entries.$shape}\`` : "";
    const prov = entries.$provisional ? " · **provisional**" : "";
    out.push(`#### \`${family}\`${shape}${prov}`, "");
    if (entries.$description) out.push(entries.$description, "");
    out.push("| Value | Tone / color | Icon / glyph | EN | AR | Notes |", "|---|---|---|---|---|---|");
    for (const [k, e] of Object.entries(entries)) {
      if (k.startsWith("$")) continue;
      const tone = e.tone ? `\`${e.tone}\` → \`--ts-status-${e.tone}-fg/-bg/-border\`` : e.chartSeries ? `\`--ts-chart-series-${e.chartSeries}\`` : e.costTier ? `cost tier ${"$".repeat(e.costTier)}` : "—";
      const ic = e.icon ?? e.glyph ?? (e.bars ? `${e.bars} bars` : e.model ? e.model.en : "—");
      const notes = [e.provisional ? "provisional" : "", e.borderStyle ? `border: ${e.borderStyle}` : "", e.model ? `model: ${e.model.en}` : ""].filter(Boolean).join("; ");
      out.push(`| \`${k}\` | ${tone} | \`${ic}\` | ${e.label.en} | ${e.label.ar} | ${notes} |`);
    }
    out.push("");
  }
  md["mappings"] = out.join("\n").trim();
}
writeFileSync(join(ROOT, "source", "generated-md.json"), JSON.stringify(md, null, 2));

const mdPath = join(ROOT, "DESIGN_SYSTEM.md");
if (existsSync(mdPath)) {
  let doc = readFileSync(mdPath, "utf8");
  for (const [key, body] of Object.entries(md)) {
    const re = new RegExp(`(<!-- GENERATED:${key} -->)[\\s\\S]*?(<!-- /GENERATED:${key} -->)`);
    doc = doc.replace(re, `$1\n${body}\n$2`);
  }
  writeFileSync(mdPath, doc);
}

console.log(`tokens.css written. Contrast: ${checks.length} pairs, ${fails.length} failing.`);
for (const f of fails) console.log(`  FAIL ${f.mode} ${f.fg} on ${f.bg}: ${f.ratio} < ${f.min}`);
process.exitCode = fails.length ? 1 : 0;
