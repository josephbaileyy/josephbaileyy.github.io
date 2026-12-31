import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

import { chromium } from 'playwright';

const baseUrl = process.env.SITE_URL || 'http://127.0.0.1:4177/';
const shotsDir = process.env.SHOTS_DIR || 'test-results/home';
const browser = await chromium.launch({ headless: true });
await mkdir(shotsDir, { recursive: true });

try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
  const page = await context.newPage();
  const errors = [];
  const requests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => requests.push(request.url()));
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  // The first visit opens on the greeting, the photos and the question alone.
  assert.equal(await page.getByRole('heading', { name: 'Hi, I’m Joseph.' }).count(), 1);
  assert.equal(await page.locator('#research').isVisible(), false);
  // "30 sec" plays the film over the page; skipping it leaves the whole page.
  await page.getByRole('button', { name: '30 sec' }).click();
  await page.getByRole('dialog', { name: 'Joseph’s 30-second introduction' }).waitFor();
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.locator('#research').waitFor();
  await page.locator('.film').waitFor({ state: 'detached' });
  await page.getByRole('button', { name: /^All of it, \d+ min$/ }).click();
  await page.locator('#research').waitFor();
  assert.equal(await page.locator('.glance').isVisible(), false);
  const instagram = page.locator('[data-instagram]');
  assert.equal(await page.locator('.introduction [data-instagram]').count(), 1);
  assert.equal(
    await page
      .locator('img[src*="/img/instagram/"]')
      .evaluateAll((images) => images.every((image) => image.closest('[data-instagram]'))),
    true,
    'Instagram images should stay inside the widget',
  );
  assert.equal(await page.locator('.photo-roll, .intro-portrait').count(), 0);
  assert.equal(
    await page.locator('.track-card img').getAttribute('src'),
    './img/home/track-start.webp',
  );
  const trackLink = page.locator('.intro-personal .track-link');
  const musicLink = page.locator('.intro-personal .music-link');
  assert.equal(await trackLink.innerText(), '400-meter hurdler');
  assert.equal(await trackLink.getAttribute('href'), '#athletics');
  assert.equal(await musicLink.innerText(), 'variety of ensembles');
  assert.notEqual(
    await trackLink.evaluate((link) => getComputedStyle(link).color),
    await musicLink.evaluate((link) => getComputedStyle(link).color),
  );
  for (const link of [trackLink, musicLink]) {
    assert.equal(
      await link.evaluate((element) => getComputedStyle(element).textDecorationLine),
      'none',
    );
    await link.hover();
    assert.equal(
      await link.evaluate((element) => getComputedStyle(element).textDecorationLine),
      'underline',
    );
    await page.mouse.move(0, 0);
  }
  // The stack keeps every post in the page; the top print has depth 0.
  const topPost = instagram.locator('[data-instagram-slide][data-depth="0"]');
  const postCount = await instagram.locator('[data-instagram-slide]').count();
  assert.equal(await topPost.count(), 1);
  const firstPost = await topPost.getAttribute('href');
  // The pinned post opens the stack; the rest follow, newest first.
  assert.match(firstPost, /\/p\/DQpyhiIkhyK\/$/);
  // The handle comes in once the photos have landed again after the film.
  await instagram.locator('.ig-profile').waitFor();
  await instagram.getByRole('button', { name: 'Next Instagram post' }).click();
  assert.match(await topPost.getAttribute('href'), /DhN2C5eIJBM/);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await topPost.getAttribute('href'), firstPost);
  await instagram.getByRole('button', { name: 'Previous Instagram post' }).click();
  assert.match(await topPost.getAttribute('href'), /DMVm3ckxOOf/);
  await page.keyboard.press('ArrowRight');
  assert.equal(await topPost.getAttribute('href'), firstPost);
  for (let index = 0; index < postCount; index++) {
    await page.waitForFunction(() => {
      const img = document.querySelector('[data-instagram-slide][data-depth="0"] img');
      return img?.complete && img.naturalWidth > 0;
    });
    assert.equal(await topPost.getAttribute('target'), '_blank');
    await instagram.getByRole('button', { name: 'Next Instagram post' }).click();
  }
  assert.equal(await page.locator('#music audio').getAttribute('preload'), 'none');
  assert.equal(await page.locator('#music audio').getAttribute('autoplay'), null);
  assert.equal(
    requests.some((url) => url.includes('/audio/fugue.m4a')),
    false,
    'Audio fetched before play',
  );
  assert.equal(
    requests.some((url) => url.includes('/audio/fugue-notes.json')),
    false,
    'Piano notes fetched before play',
  );
  assert.equal(await page.locator('#music .piano-keys [data-pitch]').count(), 49);
  assert.equal(await page.locator('#music .piano-roll').isHidden(), true);
  const audioResponse = await context.request.get(new URL('audio/fugue.m4a', baseUrl).href);
  assert.equal(audioResponse.ok(), true);
  assert.match(audioResponse.headers()['content-type'], /audio\/(?:mp4|x-m4a)/);
  assert.equal(await page.locator('#research article').count(), 1);
  assert.equal(await page.locator('#research .tile').count(), 4);
  assert.equal(await page.locator('#projects .tile').count(), 6);
  const statusLink = page.getByRole('link', { name: 'Open mission control' });
  assert.equal(await statusLink.getAttribute('href'), '/status/');
  assert.equal(await statusLink.getAttribute('target'), null);
  assert.equal(await page.locator('#unfolding-machine').count(), 0);
  assert.equal(
    requests.some((url) =>
      /(?:three-|rapier-|\/unfolding-(?!motion)|\/img\/unfolding\/)/.test(url),
    ),
    false,
  );
  // Research and projects show the same things, with nothing folded away.
  for (const tile of await page.locator('.tile').all()) assert.equal(await tile.isVisible(), true);
  assert.equal(await page.locator(':is(#research, #projects) details').count(), 0);
  // The two stars move, and can be stopped.
  await page.locator('[data-tile-film]').scrollIntoViewIfNeeded();
  const pause = page.getByRole('button', { name: 'Pause the film of the two stars' });
  if (await page.evaluate(() => document.createElement('video').canPlayType('video/mp4'))) {
    await pause.click();
    assert.equal(await page.locator('.tile video').evaluate((film) => film.paused), true);
  }
  assert.equal(await page.locator('.record-details').count(), 0);

  // The last photo turned may still be on its way back to the pile, past the page's edge.
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.ig-card')].every((card) => !card.getAnimations().length),
  );
  for (const width of [320, 390, 768, 1280, 1920]) {
    await page.setViewportSize({ width, height: 1000 });
    const result = await page.evaluate(() => {
      const dates = [...document.querySelectorAll('#research .entry-date')].map((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      });
      return {
        width: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
        dates,
      };
    });
    assert.ok(result.scroll <= result.width, `Horizontal overflow at ${width}px`);
    assert.equal(result.dates.every(Boolean), true, `Hidden dates at ${width}px`);
    if ([390, 1280].includes(width))
      await page.screenshot({ path: `${shotsDir}/home-${width}.png`, fullPage: true });
  }

  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.locator('.personal-grid').screenshot({ path: `${shotsDir}/personal-preview.png` });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: `${shotsDir}/instagram-preview.png`,
    clip: { x: 140, y: 40, width: 1000, height: 480 },
  });
  // The unfolding explanation is now its own page, linked from the lead research entry.
  assert.equal(
    await page.locator('#minerva-omnifold a.unfolding-link').getAttribute('href'),
    './unfolding/',
  );
  await page.setViewportSize({ width: 320, height: 900 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: `${shotsDir}/race-320.png`, fullPage: true });

  await page.goto(new URL('#lol-match-prediction', baseUrl).href);
  assert.equal(await page.locator('#lol-match-prediction').isVisible(), true);
  await page.goto(new URL('#experience', baseUrl).href);
  assert.equal(new URL(page.url()).pathname, '/');
  assert.equal(await page.locator('#experience article').count(), 2);
  await page.reload();
  assert.equal(await page.locator('#experience article').count(), 2);
  assert.deepEqual(errors, []);
  console.log(
    'PASS: initial page has visible evidence and dates, no physics-engine requests, responsive layouts, keyboard disclosure, fixed synthetic data, and persistent controls.',
  );
  await context.close();

  const noJs = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const plain = await noJs.newPage();
  await plain.goto(baseUrl, { waitUntil: 'networkidle' });
  assert.equal(await plain.locator('.length').isVisible(), false);
  assert.equal(await plain.locator('.intro-lead').isVisible(), true);
  assert.equal(await plain.locator('#research .tile').count(), 4);
  assert.equal(await plain.locator('#projects .tile').count(), 6);
  assert.equal(await plain.locator('#experience article').count(), 2);
  assert.match(
    await plain.locator('[data-instagram] [data-instagram-slide]').first().getAttribute('href'),
    /DQpyhiIkhyK/,
  );
  assert.equal(await plain.getByRole('button', { name: 'Next Instagram post' }).isVisible(), false);
  assert.equal(await plain.locator('.ig-profile').isVisible(), true);
  assert.match(
    await plain.locator('#minerva-omnifold > .observatory-card a[href="/status/"]').innerText(),
    /^Open\s→$/,
  );
  assert.equal(await plain.locator('a.unfolding-link').isVisible(), true);
  const localLinks = await plain.locator('a').evaluateAll((anchors) => [
    ...new Set(
      anchors
        .map((a) => a.href)
        .filter(
          (href) =>
            href.startsWith(location.origin) &&
            !href.includes('#') &&
            // Published by the separate status Pages project, not this build.
            href !== `${location.origin}/status/`,
        ),
    ),
  ]);
  for (const url of localLinks) {
    const response = await noJs.request.get(url);
    assert.equal(response.ok(), true, `${url} returned ${response.status()}`);
    if (url.endsWith('.pdf')) assert.match(response.headers()['content-type'], /pdf/);
  }
  await plain.goto(new URL('about.html#education', baseUrl).href);
  await plain.waitForURL('**/#experience');
  assert.equal(await plain.locator('#experience article').count(), 2);
  assert.match(await plain.locator('#education').innerText(), /Expected June 2027/);
  console.log(
    `PASS: no-JavaScript research, disclosures, and ${localLinks.length} local evidence links.`,
  );
  await noJs.close();
} finally {
  await browser.close();
}
