import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

import { afterAll, describe, expect, it } from 'vitest';
import { build } from 'vite';

const v4Root = fileURLToPath(new URL('../', import.meta.url));
const outputDir = mkdtempSync(path.join(tmpdir(), 'joseph-v4-build-'));

afterAll(() => {
  rmSync(outputDir, { recursive: true, force: true });
});

function listFiles(directory, prefix = '') {
  return readdirSync(directory).flatMap((entry) => {
    const absolute = path.join(directory, entry);
    const relative = path.join(prefix, entry);
    return statSync(absolute).isDirectory() ? listFiles(absolute, relative) : [relative];
  });
}

describe('v4 production output', () => {
  // This test builds the entire site and hashes every reader asset. Hosted
  // runners can exceed Vitest's five-second unit-test default during the build.
  it('ships fonts, licences, evidence, and statically rendered content', async () => {
    await build({
      configFile: path.join(v4Root, 'vite.config.js'),
      logLevel: 'silent',
      build: {
        outDir: outputDir,
        emptyOutDir: true,
      },
    });

    const files = listFiles(outputDir);
    [
      'favicon.svg',
      'favicon.ico',
      'apple-touch-icon.png',
      'fonts/outfit-latin-variable.woff2',
      'fonts/outfit-latin-ext-variable.woff2',
      'fonts/google-sans-flex-latin-variable.woff2',
      'fonts/google-sans-flex-latin-ext-variable.woff2',
      'fonts/google-sans-code-latin-variable.woff2',
      'fonts/google-sans-code-latin-ext-variable.woff2',
      'fonts/outfit-OFL.txt',
      'fonts/google-sans-flex-OFL.txt',
      'fonts/google-sans-code-OFL.txt',
      'fonts/mona-sans-variable.woff2',
      'fonts/inter-variable.woff2',
      'fonts/jetbrains-mono-variable.woff2',
      'fonts/LICENSE-MONA-SANS.txt',
      'fonts/LICENSE-INTER.txt',
      'fonts/LICENSE-JETBRAINS-MONO.txt',
      'fonts/source-serif-4-regular.ttf',
      'fonts/source-serif-4-semibold.ttf',
      'fonts/LICENSE-SOURCE-SERIF-4.txt',
      'case-explorer/index.html',
      'case-explorer/runs.html',
      'case-explorer/quick-data.js',
      'unfolding/index.html',
      'unfolding/long.html',
      'hidden-planet/index.html',
      'hidden-planet/long.html',
      'hidden-planet/data.json',
      'quick.css',
      'quick.js',
      'case-explorer/app.js',
      'case-explorer/lab.js',
      'case-explorer/trials.js',
      'case-explorer/course.js',
      'case-explorer/styles.css',
      '404.html',
      'agentabstain/index.html',
      'agentabstain/AgentAbstain_slides_Joseph_Bailey.pdf',
      'agentabstain/AgentAbstain_receipt_audit.zip',
      'learning/index.html',
      'learning/data/record.public.json',
      'learning/data/places.json',
      'learning/space/atlas.html',
      'learning/space/index.html',
      'about.html',
      'img/home/track-start.webp',
      'img/projects/splora-chart.webp',
      'img/projects/lord-model.webp',
      'img/projects/lord-architecture.svg',
      'img/projects/neutrino-video.webp',
      'img/projects/predict-own-success.webp',
      'img/projects/agentabstain-video.webp',
      'img/projects/agentabstain-thumbnail.webp',
      'audio/fugue.m4a',
      'audio/fugue-notes.json',
      'img/home/with-camera.jpg',
      'img/home/joseph-bailey.jpg',
      'img/home/share.jpg',
      'img/home/concept-space-planet-4.webp',
      'img/home/amcvn-fit.png',
      'img/share/unfolding.jpg',
      'img/share/case-explorer.jpg',
      'img/share/concept-space-3.jpg',
      'img/research/amcvn-clean.webp',
      'img/research/amcvn-dusty.webp',
      'img/research/amcvn-flat.webp',
      'img/research/amcvn.mp4',
      'img/research/amcvn-stars.webp',
      'img/share/am-cvn.jpg',
      'img/research/amcvn-tile.mp4',
      'img/research/amcvn-tile.webp',
      'research/am-cvn/index.html',
      'research/neutrinos/index.html',
      'projects/splora/index.html',
      'img/research/ligo-rings.webp',
      'img/unfolding/face2024.png',
      'img/unfolding/face2025.png',
      'data/acc-2025-400mh-splits.csv',
      'resume.pdf',
      'og-preview.jpg',
      'papers/neutrino-unfolding.pdf',
      'papers/xcc-pileup-poster.pdf',
      'papers/x17-bump-hunt-apsfws.pdf',
      'papers/am-cvn-report.pdf',
      'papers/ligo-caltech-report.pdf',
    ].forEach((asset) => expect(files, asset).toContain(asset));

    expect(files.filter((file) => file.startsWith('learning/')).sort()).toEqual([
      'learning/data/places.json',
      'learning/data/record.public.json',
      'learning/index.html',
      'learning/space/atlas.html',
      'learning/space/index.html',
    ]);
    const conceptChunks = files.filter((file) => /conceptSpace.*\.js$/.test(file));
    expect(conceptChunks).toHaveLength(1);
    for (const file of conceptChunks) {
      const script = readFileSync(path.join(outputDir, file), 'utf8');
      expect(script).not.toMatch(/sourceMappingURL|github_pat_|ghp_|sessions\/|api\.github\.com/);
    }
    const redirect = readFileSync(path.join(outputDir, 'learning/index.html'), 'utf8');
    expect(redirect).toContain('url=./space/');
    const atlas = readFileSync(path.join(outputDir, 'learning/space/atlas.html'), 'utf8');
    expect(atlas).toContain('url=./');

    const html = readFileSync(path.join(outputDir, 'index.html'), 'utf8');
    const about = readFileSync(path.join(outputDir, 'about.html'), 'utf8');
    expect(html).toContain('Coterm B.S. Physics');
    // The greeting only says "Joseph", so the full name has to be in the page's own text.
    expect(html.slice(html.indexOf('<body>'))).toMatch(/<p[^>]*>Joseph Bailey<\/p>/);
    const [, json] = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    const facts = JSON.parse(json);
    const types = facts['@graph'].map((node) => node['@type']);
    expect(types).toEqual(['WebSite', 'ProfilePage', 'Person']);
    expect(about).toContain('url=./#experience');
    expect(html).toContain('Measuring how neutrinos hit atoms');
    expect(html).toContain('competing tokenized funds');
    expect(html).toContain('BWV 847');
    expect(html).toContain('ry0rKeoQI0o');
    expect(html).toContain('youtu.be/Dt_AHK2O1kc?t=14');
    expect(html).not.toContain('<!-- RESEARCH_CONTENT -->');
    expect(html).not.toContain('<!-- HOME_CONTENT -->');
    expect(html).not.toContain('id="unfolding-machine"');
    expect(html).toContain('Which result would you trust?');
    for (const page of [html, about]) expect(page).not.toContain('eyebrow');
    expect(html).toContain('Watch the demo');
    expect(html).toContain('what we can’t see');
    // The project pages hold what the homepage leaves out, with links in their text as links.
    const page = (name) => readFileSync(path.join(outputDir, name, 'index.html'), 'utf8');
    const neutrinos = page('research/neutrinos');
    expect(neutrinos).toMatch(
      /<a href="https:\/\/lbnf-dune\.fnal\.gov\/"[^>]*>DUNE<\/a> \(Deep Under/,
    );
    expect(neutrinos).toContain('class paper on OmniFold');
    expect(neutrinos).toContain('class="cross-section"');
    for (const text of [html, neutrinos]) expect(text).not.toMatch(/\]\(https?:/);
    expect(page('projects/due-diligence')).toContain('href="/case-explorer/"');
    expect(html).not.toContain('Details and links');
    const conceptSpace = readFileSync(path.join(outputDir, 'learning/space/index.html'), 'utf8');
    for (const page of [html, about, redirect, conceptSpace]) {
      expect(page).toContain('href="/favicon.svg"');
      expect(page.match(/rel="icon"/g)).toHaveLength(2);
      expect(page).toContain('href="/favicon.ico"');
      expect(page).toContain('href="/apple-touch-icon.png"');
    }
    for (const removed of ['lab', 'notes']) {
      expect(existsSync(path.join(outputDir, removed))).toBe(false);
    }
    expect(existsSync(path.join(outputDir, 'assets'))).toBe(true);

    // Vite must copy the complete standalone reader unchanged beneath its public
    // subpath: bundling only its HTML would lose dynamic modules, fonts or the PDF.
    const snapshot = JSON.parse(
      readFileSync(path.join(v4Root, '../docs/probability-snapshot.json'), 'utf8'),
    );
    expect(snapshot.files.length).toBeGreaterThan(100);
    for (const { file, sha256 } of snapshot.files) {
      const shipped = readFileSync(path.join(outputDir, 'probability', file));
      expect(createHash('sha256').update(shipped).digest('hex'), file).toBe(sha256);
    }
    expect(html).toContain('href="./probability/"');
  }, 30_000);
});
