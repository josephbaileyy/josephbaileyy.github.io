import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const baseUrl = process.env.SITE_URL || 'http://127.0.0.1:4177/';
const shotsDir = process.env.SHOTS_DIR || 'test-results/course-atlas';
const browser = await chromium.launch({ headless: true });
await mkdir(shotsDir, { recursive: true });

try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  await page.goto(new URL('#education', baseUrl).href, { waitUntil: 'networkidle' });
  const atlas = page.locator('[data-course-atlas]');
  const dots = atlas.locator('[data-course-code]');
  assert.equal(await dots.count(), 63, 'One dot per course');
  assert.equal(await atlas.locator('[data-status="upcoming"]').count(), 6);
  assert.equal(await atlas.locator('[data-status="in-progress"]').count(), 0);
  const codes = await dots.evaluateAll((items) => items.map((item) => item.dataset.courseCode));
  assert.equal(new Set(codes).size, 63, 'No duplicate courses');
  for (const [area, count] of [
    ['ai', 8],
    ['physics', 22],
    ['math', 12],
    ['systems', 7],
    ['beyond', 14],
  ])
    assert.equal(
      await atlas.locator(`[data-atlas-group="${area}"] [data-course-code]`).count(),
      count,
    );
  assert.equal(await atlas.locator('.course-card:visible').count(), 0, 'Cards start closed');

  // Hover opens a card with the full title and a link that highlights the course.
  const agents = atlas.locator('[data-course-code="CS 329Z"]');
  await agents.locator('.course-dot-mark').hover();
  const card = agents.locator('.course-card');
  assert.ok(await card.isVisible());
  assert.match(await card.innerText(), /Engineering AI Agents[\s\S]*Autumn 2026/);
  assert.equal(
    await card.locator('.course-card-map').getAttribute('href'),
    './learning/space/?course=2026-Autumn-CS329Z',
  );
  await atlas.screenshot({ path: `${shotsDir}/atlas-hover-1280.png` });

  // Winter courses have no concepts yet, so they offer no map link.
  const battle = atlas.locator('[data-course-code="HISTORY 206C"]');
  await battle.locator('.course-dot-mark').hover();
  assert.match(await battle.locator('.course-card').innerText(), /Starts Winter 2027/);
  assert.equal(await battle.locator('.course-card-map').count(), 0);

  // Keyboard: focus opens, Tab reaches the link, Escape closes.
  const research = atlas.locator('[data-course-code="PHYSICS 190"]');
  await page.mouse.move(0, 0);
  await research.locator('.course-dot-mark').focus();
  assert.ok(await research.locator('.course-card').isVisible());
  assert.match(await research.locator('.course-card').innerText(), /4 quarters/);
  await page.keyboard.press('Tab');
  assert.ok(
    await page.evaluate(() => document.activeElement.classList.contains('course-card-related')),
  );
  assert.ok(await research.locator('.course-card').isVisible(), 'Card stays open while tabbing');
  await page.keyboard.press('Escape');
  assert.equal(await research.locator('.course-card').isVisible(), false);

  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `Overflow at ${width}px`,
    );
  }
  // Tap pins a card on small screens, and the card stays inside the viewport.
  await page.setViewportSize({ width: 390, height: 900 });
  const last = atlas.locator('[data-atlas-group="beyond"] .course-dot').last();
  await last.locator('.course-dot-mark').click();
  const bounds = await last.locator('.course-card').boundingBox();
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 390, 'Card fits the viewport');
  await atlas.screenshot({ path: `${shotsDir}/atlas-390.png` });
  assert.deepEqual(errors, []);
  await context.close();

  const noJs = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 900 },
  });
  const plain = await noJs.newPage();
  await plain.goto(new URL('#education', baseUrl).href);
  assert.equal(await plain.locator('[data-course-code]:visible').count(), 63);
  const plainDot = plain.locator('[data-course-code="MUSIC 181"]');
  await plainDot.locator('.course-dot-mark').focus();
  assert.ok(await plainDot.locator('.course-card').isVisible(), 'Cards work without JavaScript');
  assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await noJs.close();
  console.log(
    'PASS: 63 course dots in five areas, hover/focus/tap cards, Concept Space links, Winter 2027 marked upcoming, mobile, and no-JavaScript fallback.',
  );
} finally {
  await browser.close();
}
