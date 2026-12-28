/**
 * Walks the real app in Chrome as a parent would, against the mock Sarvam server.
 *   npm run build && npm run e2e
 * Screenshots land in e2e-shots/. The three walks run side by side.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { chromium, type Page } from "playwright-core";
import { startMock } from "./mock-sarvam";

const LIMIT_S = 60;
const env = (i: number) => ({ app: `http://localhost:${3210 + i}`, mock: `http://localhost:${4020 + i}` });

/** An app server and a mock of its own, so walks can't disturb each other. */
async function serve(i: number) {
  const mock = await startMock(4020 + i);
  const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(3210 + i)], {
    env: { ...process.env, SARVAM_BASE_URL: env(i).mock, SARVAM_API_KEY: "mock" }, stdio: ["ignore", "ignore", "inherit"],
  });
  process.on("exit", () => app.kill());
  for (let n = 0; !(await fetch(env(i).app, { signal: AbortSignal.timeout(2000) }).catch(() => null))?.ok; n++) {
    if (n > 60) throw new Error("app did not start");
    await new Promise((r) => setTimeout(r, 250));
  }
  return { ...env(i), stop: () => { app.kill(); mock.close(); } };
}

async function shot(page: Page, name: string) {
  await page.waitForTimeout(350);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow <= 0, `${name} scrolls sideways by ${overflow}px`);
  await page.screenshot({ path: `e2e-shots/${name}.png` });
}
const screen = (page: Page, name: string) => page.waitForSelector(`main[data-screen="${name}"]`, { timeout: 10_000 });

const queue = (mock: string, body: unknown) => fetch(`${mock}/__mock`, { method: "POST", body: JSON.stringify(body) });

async function childSays(page: Page, mock: string, transcript: string, then: string) {
  await queue(mock, { transcripts: [transcript] });
  await page.getByLabel("Record my child's answer").click();
  await page.waitForSelector(".mic.live");
  await page.waitForTimeout(700);
  await page.getByLabel("Stop, the answer is finished").click();
  await screen(page, then);
}

await mkdir("e2e-shots", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--autoplay-policy=user-gesture-required"], timeout: 15_000 });
setTimeout(() => { console.error(`FAIL  not finished after ${LIMIT_S} s`); process.exit(1); }, LIMIT_S * 1000).unref();

const open = async (url: string, lang: string, permissions = ["microphone"]) => {
  const context = await browser.newContext({ viewport: { width: 375, height: 700 }, hasTouch: true, isMobile: true, permissions });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  // Automated Chrome on macOS can hang waiting for a real mic, so hum into a
  // generated stream. The app's own MediaRecorder still does the recording.
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const audio = new AudioContext();
      const out = audio.createMediaStreamDestination();
      const hum = audio.createOscillator();
      hum.connect(out);
      hum.start();
      return out.stream;
    };
  });
  const errors: string[] = [];
  const spoken: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => { if (r.url().endsWith("/api/speak")) spoken.push(r.postDataJSON().text); });
  await page.goto(`${url}/?debug`);
  assert.equal(await page.locator(".language-grid .language-tile").count(), 11);
  assert.match(await page.locator(".language-grid").innerText(), /ಕನ್ನಡ\s+Kannada/);
  const lastLanguageBottom = await page.locator(".language-grid .language-tile").last().evaluate((tile) => tile.getBoundingClientRect().bottom);
  assert.ok(lastLanguageBottom <= 700, "all language choices should fit the standard phone viewport");
  if (lang === "हिन्दी") await shot(page, "1-language");
  await page.getByRole("button", { name: lang }).click();
  await screen(page, "pick");
  return { page, errors, spoken, close: () => context.close() };
};

async function sampleStory(app: string, mock: string) {
  const { page, errors, spoken, close } = await open(app, "हिन्दी");
  assert.equal(await page.locator(".stories").last().locator(".story").count(), 1);
  await shot(page, "2-pick");
  await page.getByRole("button", { name: "प्यासी चिड़िया" }).click();
  await screen(page, "intro");
  await shot(page, "3-intro");
  await page.getByLabel("My child has read the page").click();
  await screen(page, "ask");
  await shot(page, "4-ask");
  await childSays(page, mock, "there was no water in the tap", "settled");
  assert.equal(await page.locator(".praise").count(), 1);
  await shot(page, "5-praise");

  await page.getByLabel("Next").click();
  await childSays(page, mock, "wrong", "ask");
  assert.equal(await page.locator(".yellow").innerText(), "रानी ने आँगन में मिट्टी के कटोरे में पानी रखा।");
  await shot(page, "6-reread");
  await childSays(page, mock, "in a clay bowl", "settled");

  await page.getByLabel("Next").click();
  await childSays(page, mock, "mumble", "ask");
  assert.equal(await page.locator(".yellow").count(), 0, "unclear must not look like a wrong answer");
  await shot(page, "7-explain");
  // Our own outage must not use up the child's try.
  await queue(mock, { fail: 500 });
  await childSays(page, mock, "mumble", "problem");
  await shot(page, "8-problem");
  await page.getByLabel("Try again").click();
  await childSays(page, mock, "", "settled");
  await shot(page, "9-reveal");
  await page.getByLabel("Next").click();
  await screen(page, "finish");
  assert.equal(await page.locator(".stars .on").count(), 2);
  await shot(page, "10-finish");
  assert.ok(spoken.some((t) => t.includes("शाबाशी")), "praise was spoken");
  assert.deepEqual(errors, []);
  await close();
  console.log("PASS  sample story in Hindi: praise, re-read, re-explain, outage, reveal, summary");
}
async function photoPage(app: string, mock: string) {
  const { page, errors, close } = await open(app, "ಕನ್ನಡ");
  assert.equal(await page.locator(".stories").last().locator(".story").count(), 1);
  assert.equal(await page.getByRole("button", { name: "ಅಜ್ಜಿಯ ತೋಟ" }).count(), 1);
  assert.equal(await page.getByRole("button", { name: "प्यासी चिड़िया" }).count(), 0);
  await page.getByLabel("Take a photo of a page").click();
  await screen(page, "letters");
  await shot(page, "11-letters");
  await page.locator('input[type="file"]').first().setInputFiles("tests/fixtures/page.png");
  await screen(page, "preparing");
  await shot(page, "12-preparing");
  await screen(page, "intro");
  assert.match(await page.locator(".page").innerText(), /Sita planted a small seed/);
  await shot(page, "13-photo-lesson");
  await page.getByLabel("My child has read the page").click();
  await childSays(page, mock, "a seed", "settled");
  assert.equal(await page.locator(".praise").count(), 1);
  assert.deepEqual(errors, []);
  await close();
  console.log("PASS  photographed page in Kannada");
}
async function micRefused(app: string, mock: string) {
  const { page, close } = await open(app, "English");
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("no", "NotAllowedError"));
  });
  await page.getByRole("button", { name: "The Red Kite" }).click();
  await page.getByLabel("My child has read the page").click();
  await page.getByLabel("Record my child's answer").click();
  await screen(page, "problem");
  assert.match(await page.locator(".caption").innerText(), /microphone/);
  await close();
  console.log("PASS  microphone refused");
}

async function tamilLibrary(app: string, mock: string) {
  const { page, errors, close } = await open(app, "தமிழ்");
  assert.equal(await page.locator(".stories").first().locator(".story").count(), 6);
  assert.equal(await page.locator(".stories").first().locator(".book-cover img").count(), 6, "all library topics should have cover art");
  assert.equal(await page.locator(".stories svg").count(), 0, "library covers should not use cartoon art");
  await page.waitForFunction(() => {
    const image = document.querySelector<HTMLImageElement>(".book-cover img");
    return Boolean(image?.complete && image.naturalWidth > 0);
  }, null, { timeout: 20_000 });
  const coverRatio = await page.locator(".book-cover").first().evaluate((cover) => {
    const rect = cover.getBoundingClientRect();
    return rect.width / rect.height;
  });
  assert.ok(Math.abs(coverRatio - 2 / 3) < 0.02, "lesson covers should use a portrait book ratio");
  await shot(page, "14-tamil-library");
  await page.getByRole("button", { name: /Bird Migration/ }).click();
  await screen(page, "intro");
  assert.equal(await page.locator(".page p").count(), 10);
  for (const viewport of [{ width: 375, height: 700 }, { width: 720, height: 800 }, { width: 375, height: 568 }]) {
    await page.setViewportSize(viewport);
    const position = await page.getByLabel("My child has read the page").evaluate((button) => {
      const rect = button.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, viewportHeight: window.innerHeight };
    });
    assert.ok(position.top >= 0 && position.bottom <= position.viewportHeight, `green button is outside ${viewport.width}x${viewport.height} viewport`);
  }
  await page.getByLabel("My child has read the page").click();
  await screen(page, "ask");
  await childSays(page, mock, "migration", "settled");
  assert.equal(await page.locator(".praise").count(), 1);
  assert.deepEqual(errors, []);
  await close();
  console.log("PASS  Tamil language selection and full translated library lesson");
}

const results = await Promise.allSettled([sampleStory, photoPage, micRefused, tamilLibrary].map(async (walk, i) => {
  const servers = await serve(i);
  try {
    await walk(servers.app, servers.mock);
  } catch (e) {
    console.error(`FAIL  ${walk.name}`, e);
    throw e;
  } finally {
    servers.stop();
  }
}));
await browser.close();
process.exit(results.every((r) => r.status === "fulfilled") ? 0 : 1);
