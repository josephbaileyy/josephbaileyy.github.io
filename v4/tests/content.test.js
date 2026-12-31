import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { education } from '../content/education.js';
import { areaColors, courseSubjects } from '../content/course-colors.js';
import { courseAreas, courses, courseQuarters } from '../content/coursework.js';
import { experience } from '../content/experience.js';
import { renderHome } from '../content/home.js';
import { manifest } from '../content/manifest.js';
import { profile } from '../content/profile.js';
import { projectPages } from '../content/project-pages.js';
import { projects } from '../content/projects.js';
import { research } from '../content/research.js';

const v4Root = fileURLToPath(new URL('../', import.meta.url));

describe('v4 content integrity', () => {
  it('keeps the profile in first person', () => {
    expect(profile.statement).toMatch(/\bI\b/);
    expect(profile.statement).not.toMatch(/\b(?:he|him|his)\b/i);
  });

  it('keeps MINERvA claims within what has been validated', () => {
    const claims = [
      ...research.map((item) => [item.question, item.method, item.result].join(' ')),
      ...projects.map((item) => item.evidence),
    ];
    const fiveObservable = claims.filter((claim) => /five-observable/i.test(claim));

    expect(fiveObservable.length).toBeGreaterThan(0);
    fiveObservable.forEach((claim) => {
      expect(claim).toMatch(/before it can be quoted as a measurement/i);
    });
    claims.forEach((claim) => {
      expect(claim).not.toMatch(/\b(?:reduced|lowered|eliminated) structural model bias\b/i);
      expect(claim).not.toMatch(/five-(?:dimensional|observable) measurement\b/i);
    });
  });

  it('contains complete, unique content records', () => {
    expect(research).toHaveLength(5);
    expect(projects).toHaveLength(12);
    expect(experience).toHaveLength(2);
    expect(education.coursework.length).toBeGreaterThanOrEqual(10);
    expect(education.honors).toHaveLength(6);

    const ids = [...research, ...projects, ...experience].map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('reconciles coursework with the transcript and Winter 2027 enrollment', () => {
    // October 2026 transcript: 140 undergraduate + 41 graduate units completed before
    // autumn, plus 23 autumn units now finished. Winter 2027 adds 21 enrolled units.
    // AP credit is separate from these courses.
    const offerings = courses.flatMap((course) => course.offerings);
    expect(new Set(courses.map((course) => course.code)).size).toBe(63);
    expect(offerings).toHaveLength(67);
    const unitsFor = (status) =>
      offerings
        .filter(({ quarter }) => courseQuarters[quarter].status === status)
        .reduce((total, { units }) => total + units, 0);
    expect(unitsFor('completed')).toBe(204);
    expect(unitsFor('in-progress')).toBe(0);
    expect(unitsFor('upcoming')).toBe(21);
  });

  it('names each section the same in its link and its heading', () => {
    const html = renderHome();
    const words = (part) => part.replace(/<[^>]+>/g, '');
    const [, row] = html.match(/<nav class="page-index"[^>]*>([\s\S]*?)<\/nav>/);
    const links = [...row.matchAll(/<a href="#([^"]+)">([\s\S]*?)<\/a>/g)];
    expect(links.map(([, , name]) => words(name))).toContain('Work experience');
    for (const [, id, name] of links) {
      const [, heading] = html.match(new RegExp(`<h2 id="${id}-heading">([\\s\\S]*?)</h2>`));
      expect(words(heading)).toBe(words(name));
    }
  });

  it('keeps the CV in the pinned section row, apart from the section links', () => {
    const [, row] = renderHome().match(/<div class="page-index-bar">([\s\S]*?)<\/div>/);
    expect(row).toMatch(/<\/nav><a class="page-index-cv" href="\.\/resume\.pdf"/);
  });

  it('shows each tile as one link with a picture, a title and one short line', () => {
    const tiles = [...renderHome().matchAll(/<li[^>]*><a class="tile"[\s\S]*?<\/li>/g)];
    expect(tiles.length).toBe(10);
    for (const [tile] of tiles) {
      const [, title, line] = tile.match(/<strong>([^<]+)<\/strong><span>([^<]+)<\/span>/);
      expect(tile.match(/<a /g), title).toHaveLength(1);
      expect(tile, title).toMatch(/<span class="tile-picture"><(?:img|svg)/);
      expect(line.split(' ').length, line).toBeLessThanOrEqual(15);
    }
  });

  it('gives every project page a way in from the homepage', () => {
    const html = renderHome();
    for (const { path: page } of projectPages) expect(html, page).toContain(`href="./${page}/"`);
  });

  it('ends each demo on another one, in a loop', () => {
    const demos = ['unfolding', 'hidden-planet', 'case-explorer'];
    demos.forEach((demo, i) => {
      const html = readFileSync(new URL(`../public/${demo}/index.html`, import.meta.url), 'utf8');
      const next = [...html.matchAll(/<a class="next"[^>]* href="([^"]+)"/g)].map(
        ([, href]) => href,
      );
      expect(next).toEqual([`/${demos[(i + 1) % demos.length]}/`]);
    });
  });

  it('gives every area a color, and every subject one of its own within its area, all visible on the page', () => {
    const light = (hex) => {
      const [r, g, b] = [1, 3, 5].map((at) => {
        const value = parseInt(hex.slice(at, at + 2), 16) / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const page = light('#f9f8f3');
    expect(Object.keys(areaColors)).toEqual(courseAreas.map(({ id }) => id));
    expect(new Set(Object.values(areaColors)).size).toBe(courseAreas.length);
    const subjectColors = new Map(courseSubjects.map(([id, , color]) => [id, color]));
    for (const color of [...Object.values(areaColors), ...subjectColors.values()])
      expect((page + 0.05) / (light(color) + 0.05)).toBeGreaterThanOrEqual(3);
    for (const { code, subject } of courses) expect(subjectColors.has(subject), code).toBe(true);
    for (const { id } of courseAreas) {
      const subjects = new Set(courses.filter(({ area }) => area === id).map((c) => c.subject));
      const colors = [...subjects].map((subject) => subjectColors.get(subject));
      expect(new Set(colors).size, id).toBe(colors.length);
    }
  });

  it('resolves every local paper and resume link inside v4/public', () => {
    const links = [
      ...profile.links,
      ...research.flatMap((item) => item.links),
      ...projects.flatMap((item) => item.links),
    ];
    const localLinks = links.filter((link) => link.href.startsWith('./'));
    expect(localLinks.length).toBeGreaterThan(0);
    localLinks.forEach((link) => {
      expect(existsSync(path.join(v4Root, 'public', link.href.slice(2))), link.href).toBe(true);
    });
  });
});

describe('shared chamber manifest', () => {
  const labelled = manifest.bodies.filter((body) => body.id);

  it('provides the exact shared shape and a dense authored composition', () => {
    expect(manifest).toEqual({ bodies: expect.any(Array) });
    expect(manifest.bodies.length).toBeGreaterThanOrEqual(60);
    expect(manifest.bodies.length).toBeLessThanOrEqual(100);
    expect(labelled).toHaveLength(15);

    manifest.bodies.forEach((body) => {
      expect(body).toEqual({
        id: body.id,
        label: expect.any(String),
        massClass: expect.stringMatching(/^(?:heavy|mid|light)$/),
        slot: {
          x: expect.any(Number),
          y: expect.any(Number),
        },
        kind: expect.stringMatching(/^(?:research|project|link)$/),
        href: body.href,
      });
      expect(body.slot.x).toBeGreaterThanOrEqual(-1);
      expect(body.slot.x).toBeLessThanOrEqual(1);
      expect(body.slot.y).toBeGreaterThanOrEqual(-1);
      expect(body.slot.y).toBeLessThanOrEqual(1);
    });
  });

  it('resolves every manifest id to a real content item', () => {
    const resolvable = new Set([
      ...research.map((item) => item.id),
      ...projects.map((item) => item.id),
      ...profile.links.map((item) => item.id),
    ]);
    const ids = labelled.map((body) => body.id);

    expect(new Set(ids).size).toBe(ids.length);
    ids.forEach((id) => expect(resolvable.has(id), id).toBe(true));
  });

  it('assigns real items to the contracted mass classes', () => {
    const byKind = Object.groupBy(labelled, (body) => body.kind);
    expect(byKind.research).toHaveLength(5);
    expect(byKind.research.every((body) => body.massClass === 'heavy')).toBe(true);
    expect(byKind.project).toHaveLength(7);
    expect(byKind.project.every((body) => body.massClass === 'mid')).toBe(true);
    expect(byKind.link).toHaveLength(3);
    expect(byKind.link.every((body) => body.massClass === 'light' && body.href)).toBe(true);
    expect(
      labelled.every((body) => body.label.length <= 10 && body.label === body.label.toUpperCase()),
    ).toBe(true);
  });
});
