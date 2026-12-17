// Smoke test: opens the built app in Chrome at phone, iPad (both ways) and
// desktop sizes, goes through the main tasks, and checks the money shown.
// No extra dependency: it drives the Chrome already installed on the machine
// through its DevTools protocol.
//
// Run against a local production build with a placeholder database, so no
// real data is read or written:
//
//   1. Build and start (any AUTH_SECRET; the same value is needed in step 2):
//        UPSTASH_REDIS_REST_URL=https://placeholder.invalid UPSTASH_REDIS_REST_TOKEN=x \
//        AUTH_SECRET=smoke-only AUTH_TRUST_HOST=true npm run build
//        (same variables) npx next start -p 3920
//   2. AUTH_SECRET=smoke-only BASE=http://localhost:3920 npm run smoke
//
// Options (environment): BASE (default http://localhost:3920), CHROME_PATH,
// SHOTS=<folder> to save a screenshot of every page.
// Sign-in is skipped by minting a session cookie for a made-up address with
// AUTH_SECRET. For that reason the script refuses any BASE that is not this
// computer. Cloud sync fails against the placeholder; the app then keeps
// working from the browser's own copy, which is what is tested here.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { encode } from "next-auth/jwt";

const BASE = process.env.BASE ?? "http://localhost:3920";
const SECRET = process.env.AUTH_SECRET;
const SHOTS = process.env.SHOTS;

if (!["localhost", "127.0.0.1", "[::1]"].includes(new URL(BASE).hostname)) {
  console.error(`Refusing to run against ${BASE}: the smoke test only runs against this computer.`);
  process.exit(2);
}
if (!SECRET) {
  console.error("Set AUTH_SECRET to the value the local server was started with.");
  process.exit(2);
}
const CHROME = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((p) => p && existsSync(p));
if (!CHROME) {
  console.error("Chrome not found. Set CHROME_PATH.");
  process.exit(2);
}

// ---------- sample data (browser storage, as the app saves it) ----------
const o = (id, tm, name, color, number, top, tod, bot) => ({ id, tm, name, color, number, top, tod, bot, sum: 0 });
const orders = [
  o("1", 1, "สมชาย", "hsl(200, 70%, 60%)", "101", 10, 0, 0),
  o("2", 2, "สมชาย", "hsl(200, 70%, 60%)", "01", 10, 0, 0),
  o("3", 3, "มาลี", "hsl(330, 70%, 65%)", "123", 0, 20, 0),
  o("4", 4, "มาลี", "hsl(330, 70%, 65%)", "45", 0, 0, 20),
  o("5", 5, "ลุงทอง", "hsl(140, 60%, 50%)", "999", 0, 0, 5),
];
const emptyResults = { top2digit: "", bot2digit: "", top3digit: "", bot3digit1: "", bot3digit2: "" };
const closedRound = {
  id: "old", startedAt: Date.UTC(2026, 10, 17), closedAt: Date.UTC(2026, 11, 1),
  orders: [o("h1", 1, "สมชาย", "hsl(200, 70%, 60%)", "77", 40, 0, 40)],
  paidCustomers: ["สมชาย"], results: { ...emptyResults, top2digit: "77" }, halfPay: { threeDigit: "", twoDigit: "" },
};
// An older round still unpaid (2026-12-17): มาลี owes 60, ป้าแดง (no orders this round) owes 30
const unpaidRound = {
  id: "older", startedAt: Date.UTC(2026, 10, 2), closedAt: Date.UTC(2026, 10, 16),
  orders: [o("u1", 1, "มาลี", "hsl(330, 70%, 65%)", "12", 30, 0, 30), o("u2", 2, "ป้าแดง", "hsl(40, 80%, 60%)", "34", 0, 0, 30)],
  paidCustomers: [], results: { ...emptyResults }, halfPay: { threeDigit: "", twoDigit: "" },
};
const seed = {
  mainStore: { version: 1, state: { orders, paidCustomers: [], filterKeyword: "ทั้งหมด", stagedOrders: [], summaryOrders: [],
    newOrders: { id: "n", tm: 1, name: "", number: "", price: 10, setType: "บน", color: "hsl(200, 70%, 60%)" } } },
  "Reward&HPNumbers": { version: 1, state: {
    HPNumbers: { threeDigit: ["3 บน เต็ง โต๊ด", "", "/"], twoDigit: ["2 บน-ล่าง", "", "/"] },
    firstPrize: "", topTwoDigit: "", botTwoDigit: "", topThreeDigit: "", botThreeDigit1: "", botThreeDigit2: "" } },
  rounds: { version: 1, state: { roundId: "cur", startedAt: Date.UTC(2026, 11, 2), history: [closedRound, unpaidRound], base: null, rev: 0 } },
};

// ---------- Chrome ----------
const PORT = 9400 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(join(tmpdir(), "lotto-smoke-"));
const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "about:blank",
], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let ws;
const pending = new Map();
let nextId = 0;
const problems = []; // page errors since the last check
async function connect() {
  let url;
  for (let i = 0; i < 100 && !url; i++) {
    try { url = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === "page")?.webSocketDebuggerUrl; } catch { /* starting */ }
    if (!url) await sleep(100);
  }
  if (!url) throw new Error("Chrome did not start");
  ws = new WebSocket(url);
  await new Promise((r, j) => { ws.addEventListener("open", r); ws.addEventListener("error", j); });
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === "Runtime.exceptionThrown") problems.push(msg.params.exceptionDetails?.exception?.description ?? "exception");
    if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") problems.push(msg.params.args.map((a) => a.value ?? a.description).join(" "));
  });
}
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++nextId;
  pending.set(id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
  ws.send(JSON.stringify({ id, method, params }));
});
async function evaluate(expression) {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? "evaluate failed");
  return r.result?.value;
}
async function go(path) {
  await send("Page.navigate", { url: BASE + path });
  for (let i = 0; i < 100; i++) { await sleep(50); if ((await evaluate("document.readyState")) === "complete") break; }
  await sleep(1200);
}
/** Waits until `js` (an expression) is truthy; returns its value or null. */
async function waitFor(js, ms = 4000) {
  for (let t = 0; t < ms; t += 100) {
    const v = await evaluate(`(() => { try { const v = ${js}; return v instanceof Node ? true : v; } catch { return null; } })()`);
    if (v) return v;
    await sleep(100);
  }
  return null;
}
/** Taps the first visible element matching `js` (an expression giving an element or a list). */
async function tap(js) {
  const point = await evaluate(`(() => {
    const found = ${js};
    const list = found instanceof Element ? [found] : [...(found ?? [])];
    const el = list.find((e) => e && e.getClientRects().length > 0);
    if (!el) return null;
    el.scrollIntoView({ block: "center" });
    const b = el.getBoundingClientRect();
    return [b.x + b.width / 2, b.y + b.height / 2];
  })()`);
  if (!point) throw new Error(`nothing to tap: ${js}`);
  const [x, y] = point;
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await sleep(250);
}
const q = (sel) => `document.querySelectorAll(${JSON.stringify(sel)})`;
const button = (scope, text) => `[...document.querySelectorAll(${JSON.stringify(scope + " button")})].filter((b) => b.textContent.trim() === ${JSON.stringify(text)} || b.textContent.trim().startsWith(${JSON.stringify(text + " ")}))`;
const padKey = (scope, k) => button(`${scope} [aria-label='แป้นตัวเลข']`, k);
const text = (sel) => `[...document.querySelectorAll(${JSON.stringify(sel)})].filter((e) => e.getClientRects().length > 0).map((e) => e.textContent.replace(/\\s+/g, " ").trim()).join(" | ")`;

// ---------- checks ----------
const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? `  (${detail})` : ""}`);
}
async function pageChecks(label, path, heading) {
  problems.length = 0;
  await go(path);
  const info = JSON.parse(await evaluate(`JSON.stringify({ path: location.pathname, h1: document.querySelector("main h1")?.textContent ?? "", overflowX: document.documentElement.scrollWidth > innerWidth })`));
  check(`${label} ${path}: opens (not sent to sign-in)`, info.path === path, info.path);
  check(`${label} ${path}: heading "${heading}"`, info.h1.includes(heading), info.h1);
  check(`${label} ${path}: no sideways scrolling`, !info.overflowX);
  if (SHOTS) {
    const shot = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(SHOTS, `${label}${path === "/" ? "-home" : path.replaceAll("/", "-")}.png`), Buffer.from(shot.data, "base64"));
  }
  check(`${label} ${path}: no page errors`, problems.length === 0, problems.slice(0, 3).join("; "));
}

/** With SHOTS set: a screenshot of the screen as it is now. */
async function shot(name) {
  if (!SHOTS) return;
  await sleep(300);
  const img = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(SHOTS, `${name}.png`), Buffer.from(img.data, "base64"));
}

const VIEWPORTS = {
  phone: { width: 390, height: 844, deviceScaleFactor: 3, mobile: true },
  "ipad-portrait": { width: 820, height: 1180, deviceScaleFactor: 2, mobile: true },
  "ipad-landscape": { width: 1180, height: 820, deviceScaleFactor: 2, mobile: true },
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
};

try {
  await connect();
  await send("Page.enable"); await send("Runtime.enable");
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  const token = await encode({ token: { name: "Smoke test", email: "smoke@example.invalid", sub: "smoke" }, secret: SECRET, salt: "authjs.session-token" });

  for (const [label, viewport] of Object.entries(VIEWPORTS)) {
    await send("Emulation.setDeviceMetricsOverride", viewport);
    // fresh sample data, written while signed out so the app does not run yet
    await send("Network.enable");
    await send("Network.clearBrowserCookies");
    await go("/auth/error");
    await evaluate(`(() => { localStorage.clear(); const s = ${JSON.stringify(seed)}; for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)); })()`);
    await send("Network.setCookie", { name: "authjs.session-token", value: token, url: BASE, httpOnly: true });

    // every page opens cleanly
    await pageChecks(label, "/", "ตารางจัดการการซื้อขาย");
    await pageChecks(label, "/summary", "สรุปยอดการซื้อขาย");
    await pageChecks(label, "/payment", "ตรวจรางวัล");
    await pageChecks(label, "/rewards", "อัตราจ่ายและเลขอั้น");
    await pageChecks(label, "/history", "ประวัติงวดย้อนหลัง");

    // home: the customers and their numbers
    await go("/");
    const head = await waitFor(`document.querySelector("#customers-title")?.textContent.includes("3 คน · 5 รายการ") && document.querySelector("#customers-title").textContent`);
    check(`${label} home: lists 3 customers, 5 numbers`, head, await evaluate(text("#customers-title")));

    // add a number: มาลี 456 บน 10
    problems.length = 0;
    await tap(button("main", "เพิ่ม"));
    await tap(button("dialog[open]", "มาลี"));
    for (const k of ["4", "5", "6"]) await tap(padKey("dialog[open]", k));
    await tap(padKey("dialog[open]", "เพิ่ม"));
    await tap(button("dialog[open]", "บันทึก"));
    const added = await waitFor(`document.querySelector('[aria-label="แก้ไขเลข 456 ของ มาลี"]') && document.querySelector("#customers-title").textContent.includes("3 คน · 6 รายการ")`);
    check(`${label} home: adds มาลี 456 with the number pad`, added, await evaluate(text("#customers-title")));
    check(`${label} home: no page errors while adding`, problems.length === 0, problems.slice(0, 3).join("; "));

    // customer page: closing a sheet opened from it must leave the page as it was
    const customerPage = `document.querySelector('dialog[open][aria-label="ลูกค้า มาลี"] h2')?.textContent === "มาลี"`;
    await tap(q('section[aria-label="ลูกค้า มาลี"] button'));
    check(`${label} customer: opens มาลี`, await waitFor(customerPage));
    await tap(button("dialog[open]", "เพิ่ม/ลบเลข"));
    await waitFor(`document.querySelector('dialog[open][aria-label="แก้ไขรายการของ มาลี"]')`);
    await tap(button("dialog[open]", "เสร็จสิ้น"));
    check(`${label} customer: still shows มาลี after "เพิ่ม/ลบเลข" → "เสร็จสิ้น"`, await waitFor(customerPage, 1500), await evaluate(text("dialog[open] h2")));
    await tap(button("dialog[open]", "ลบรายการทั้งหมดของลูกค้านี้"));
    await tap(button("dialog[open]", "ยกเลิก"));
    check(`${label} customer: still shows มาลี after cancelling delete`, await waitFor(customerPage, 1500), await evaluate(text("dialog[open] h2")));
    await tap(q('dialog[open][aria-label="ลูกค้า มาลี"] button[aria-label="ปิด"]'));
    check(`${label} customer: closes`, await waitFor(`!document.querySelector("dialog[open]")`, 1500));

    // unpaid earlier rounds (2026-12-17)
    problems.length = 0;
    const maleeHead = text('section[aria-label="ลูกค้า มาลี"] header');
    check(`${label} debts: มาลี's card shows ค้างงวดก่อน 60`, await waitFor(`${maleeHead}.includes("ค้างงวดก่อน 60")`), await evaluate(maleeHead));
    const owing = text('section[aria-labelledby="owing-title"]');
    check(`${label} debts: ป้าแดง (no orders this round) listed as owing 30 บาท`, await waitFor(`${owing}.includes("ป้าแดง") && ${owing}.includes("30 บาท")`), await evaluate(owing));
    await evaluate(`document.querySelector("#owing-title")?.scrollIntoView({ block: "center" })`);
    await shot(`${label}-debts-home`);

    await tap(q('section[aria-label="ลูกค้า มาลี"] button'));
    await waitFor(customerPage);
    await shot(`${label}-debts-customer`);
    await tap(button("dialog[open]", "ดูบิล"));
    const bill = text('dialog[open][aria-label="บิลของ มาลี"]');
    check(`${label} debts: bill adds the 60 owed (50 + 60 = 110)`, await waitFor(`${bill}.includes("รวมยอดค้าง") && /110\\s*บาท/.test(${bill}) && ${bill}.includes("ค้างงวดก่อน (ปิด")`, 8000), await evaluate(bill));
    await shot(`${label}-debts-bill`);
    await tap(`[...document.querySelectorAll('dialog[open][aria-label="บิลของ มาลี"] label')].filter((l) => l.textContent.includes("รวมยอดค้างงวดก่อน"))`);
    check(`${label} debts: bill without the old balance is 50`, await waitFor(`!${bill}.includes("ค้างงวดก่อน (ปิด") && /ยอดที่ต้องชำระ\\s*50\\s*บาท/.test(${bill})`), await evaluate(bill));
    await tap(q('dialog[open][aria-label="บิลของ มาลี"] button[aria-label="ปิด"]'));
    await waitFor(`!document.querySelector('dialog[open][aria-label="บิลของ มาลี"]')`, 1500);
    await tap(q('dialog[open][aria-label="ลูกค้า มาลี"] button[aria-label="ปิด"]'));
    await waitFor(`!document.querySelector("dialog[open]")`, 1500);

    await tap(`[...document.querySelectorAll('section[aria-labelledby="owing-title"] button')].filter((b) => b.textContent.includes("ป้าแดง"))`);
    const dangPage = 'dialog[open][aria-label="ลูกค้า ป้าแดง"]';
    check(`${label} debts: ป้าแดง's page opens with no orders this round`, await waitFor(`${text(dangPage)}.includes("ไม่มีรายการในงวดนี้")`), await evaluate(text(dangPage)));
    await shot(`${label}-debts-owing-page`);
    await tap(q(`${dangPage} button[role="switch"]`));
    check(`${label} debts: old round ticked paid on ป้าแดง's page`, await waitFor(`document.querySelector('${dangPage} button[role="switch"]')?.getAttribute("aria-checked") === "true"`));
    await tap(q(`${dangPage} button[aria-label="ปิด"]`));
    check(`${label} debts: ป้าแดง no longer listed as owing`, await waitFor(`!document.querySelector("#owing-title")`, 2000));
    check(`${label} debts: no page errors`, problems.length === 0, problems.slice(0, 3).join("; "));

    // results: รางวัลที่ 1 000101 → 3 ตัวบน 101, 2 ตัวบน 01 → สมชาย wins 10×550 + 10×70
    await go("/payment");
    problems.length = 0;
    await tap(q('input[aria-label^="รางวัลที่ 1"]'));
    for (const k of ["0", "0", "0", "1", "0", "1"]) await tap(padKey("main", k));
    const winners = await waitFor(`document.querySelector("#winners-title")?.textContent.includes("1 คน · 2 รายการ")`);
    check(`${label} payment: 000101 gives 1 winner, 2 numbers`, winners, await evaluate(text("#winners-title")));
    const total = await evaluate(text('[aria-labelledby="winners-title"] .font-mono.text-xl'));
    check(`${label} payment: total prize 6,200 (101 บน 10 × 550 + 01 บน 10 × 70)`, total === "6,200", total);
    check(`${label} payment: no page errors while entering results`, problems.length === 0, problems.slice(0, 3).join("; "));

    // summary: mark มาลี paid; she still owes 60 from before, so the app asks (2026-12-17)
    await go("/summary");
    await waitFor(`document.querySelector('[aria-label="มาลี จ่ายเงินแล้ว"]')`);
    await tap(q('[aria-label="มาลี จ่ายเงินแล้ว"]'));
    const prompt = text('dialog[open][aria-label="รับเงินยอดค้างงวดก่อนด้วยไหม?"]');
    check(`${label} summary: asks about มาลี's 60 บาท from before`, await waitFor(`${prompt}.includes("60 บาท")`), await evaluate(prompt));
    await shot(`${label}-debts-prompt`);
    await tap(button("dialog[open]", "รับครบ รวมยอดค้างด้วย"));
    const paid = await waitFor(`document.querySelector("main")?.textContent.includes("จ่ายแล้ว 1/3 คน")`);
    check(`${label} summary: paid switch counts มาลี (1/3)`, paid);
    await go("/");
    check(`${label} debts: paying in full clears มาลี's old balance`, await waitFor(`document.querySelector('section[aria-label="ลูกค้า มาลี"]') && !${maleeHead}.includes("ค้างงวดก่อน")`), await evaluate(maleeHead));
  }
} catch (err) {
  check("smoke test ran to the end", false, err.message);
} finally {
  ws?.close();
  chrome.kill();
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* Chrome may still hold it */ }
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
