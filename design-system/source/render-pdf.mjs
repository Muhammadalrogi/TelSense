#!/usr/bin/env node
/**
 * Render the specimen HTML to TelSense_Design_System_V0.1.pdf with a local headless Chromium
 * via the DevTools protocol (no npm dependencies). Also runs the overflow QA and, with --shots,
 * saves a PNG per page for visual inspection.
 *
 * Usage: CHROME=/path/to/chrome-headless-shell node design-system/source/render-pdf.mjs [--shots <dir>]
 */
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { homedir } from "node:os";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const HTML = join(ROOT, "source", "TelSense_Design_System_V0.1.html");
const OUT = join(ROOT, "TelSense_Design_System_V0.1.pdf");
const shotsIdx = process.argv.indexOf("--shots");
const SHOTS = shotsIdx > -1 ? process.argv[shotsIdx + 1] : null;

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const base = join(homedir(), "Library/Caches/ms-playwright");
  if (existsSync(base)) {
    for (const d of readdirSync(base).filter((d) => d.startsWith("chromium_headless_shell"))) {
      const p = join(base, d, "chrome-headless-shell-mac-arm64", "chrome-headless-shell");
      if (existsSync(p)) return p;
    }
  }
  return "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
}

const port = 9333 + Math.floor(Math.random() * 400);
const proc = spawn(findChrome(), [`--remote-debugging-port=${port}`, "--headless", "--no-first-run", "--hide-scrollbars", "--allow-file-access-from-files", `--user-data-dir=${join(process.env.TMPDIR || "/tmp", "ts-ds-chrome-" + port)}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let targets;
for (let i = 0; i < 50; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.length) break; } catch {}
  await sleep(200);
}
const page = targets.find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, (m) => (m.error ? rej(new Error(method + ": " + m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result.value;

try {
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1123, height: 794, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: pathToFileURL(HTML).href });
  for (let i = 0; i < 100; i++) { if ((await evaluate("document.readyState")) === "complete") break; await sleep(100); }
  await evaluate("document.fonts.ready.then(() => true)");
  await sleep(800);
  const fonts = await evaluate("[...new Set([...document.fonts].filter(f => f.status === 'loaded').map(f => f.family))]");
  console.log("Fonts loaded:", fonts.join(", ") || "NONE (check network)");
  const qa = await evaluate("window.TS_QA ? TS_QA() : ['QA hook missing']");
  console.log(`QA issues: ${qa.length}`); qa.slice(0, 80).forEach((q) => console.log("  " + q));

  if (SHOTS) {
    mkdirSync(SHOTS, { recursive: true });
    const n = await evaluate("document.querySelectorAll('.page').length");
    await send("Emulation.setDeviceMetricsOverride", { width: 1123, height: 794, deviceScaleFactor: 1.4, mobile: false });
    for (let i = 0; i < n; i++) {
      const r = await evaluate(`(() => { const b = document.querySelectorAll('.page')[${i}].getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; })()`);
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 } });
      writeFileSync(join(SHOTS, `page-${String(i + 1).padStart(2, "0")}.png`), Buffer.from(shot.data, "base64"));
    }
    console.log(`Saved ${n} page screenshots to ${SHOTS}`);
  }

  await send("Emulation.clearDeviceMetricsOverride");
  const pdf = await send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true, displayHeaderFooter: false, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0 });
  writeFileSync(OUT, Buffer.from(pdf.data, "base64"));
  console.log("PDF written:", OUT);
} finally {
  ws.close(); proc.kill();
}
