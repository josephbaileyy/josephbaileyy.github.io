import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { projectPages, renderProjectPage } from '../content/project-pages.js';

const v4Root = fileURLToPath(new URL('../', import.meta.url));
const shipped = (href) => path.join(v4Root, 'public', href);
const sitemap = readFileSync(shipped('sitemap.xml'), 'utf8');

describe.each(projectPages.map((page) => [page.path, page]))('project page %s', (name, page) => {
  const html = renderProjectPage(name);
  const url = `https://josephrbailey.com/${name}/`;

  it('has its file, its line in the sitemap and its share picture', () => {
    expect(readFileSync(path.join(v4Root, name, 'index.html'), 'utf8')).toContain(
      `<!-- PROJECT_PAGE ${name} -->`,
    );
    expect(sitemap).toContain(`<loc>${url}</loc>`);
    expect(existsSync(shipped(page.share.image)), page.share.image).toBe(true);
  });

  it('names itself, its author and its own address', () => {
    expect(html).toContain(`<link rel="canonical" href="${url}" />`);
    expect(html).toMatch(/<title>.+ \| Joseph Bailey<\/title>/);
    expect(html.match(/<h1>/g)).toHaveLength(1);
    expect(page.description.length).toBeLessThanOrEqual(160);
    const [, json] = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    const [webPage, trail] = JSON.parse(json)['@graph'];
    expect(webPage.author['@id']).toBe('https://josephrbailey.com/#joseph');
    expect(trail.itemListElement).toHaveLength(3);
  });

  it('links home, and every local link and picture is there from any depth', () => {
    expect(html).toContain('<a href="/">Joseph Bailey</a>');
    expect(html).not.toMatch(/(?:href|src)="\.\//);
    // Mission control (/status/) is a site of its own on the same domain.
    const local = [...html.matchAll(/(?:href|src)="(\/[^"#]+)/g)]
      .map(([, href]) => href)
      .filter((href) => href !== '/status/');
    expect(local.length).toBeGreaterThan(0);
    for (const href of local) {
      const there = existsSync(shipped(href)) || existsSync(path.join(v4Root, href));
      expect(there, href).toBe(true);
    }
  });

  // Visitors come for the pictures: each gets one short line, and longer text stays folded.
  it('keeps its open text short', () => {
    const [, open] = html.match(/<article[^>]*>([\s\S]*?)<details/);
    const words = open
      .replace(/<svg[\s\S]*?<\/svg>/g, ' ')
      .replace(/<span class="visually-hidden">[\s\S]*?<\/span>/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .split(/\s+/)
      .filter((word) => /[\p{L}\p{N}]/u.test(word));
    expect(words.length).toBeLessThanOrEqual(150);
    for (const { line, pictures } of page.scenes) {
      expect(line.split(' ').length, line).toBeLessThanOrEqual(10);
      expect(pictures.length).toBeGreaterThan(0);
    }
  });
});
