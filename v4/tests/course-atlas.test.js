// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from 'vitest';

import { mountCourseAtlas } from '../js/components/course-atlas.js';

const dot = (code) =>
  `<li class="course-dot"><button type="button" class="course-dot-mark">${code}</button><div class="course-card"></div></li>`;
const column = (codes) =>
  `<li class="atlas-quarter"><ul class="atlas-dots">${codes.map(dot).join('')}</ul></li>`;

function press(key) {
  document.activeElement.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
  );
  return document.activeElement.textContent;
}

describe('course chart keyboard use', () => {
  beforeEach(() => {
    document.body.innerHTML = `<div data-course-atlas><ol class="atlas-quarters">${column(['A1', 'A2', 'A3'])}${column(['B1'])}${column(['C1', 'C2'])}</ol></div>`;
    mountCourseAtlas(document.querySelector('[data-course-atlas]'));
  });

  const stops = () =>
    [...document.querySelectorAll('.course-dot-mark')]
      .filter((mark) => mark.tabIndex === 0)
      .map((mark) => mark.textContent);

  it('is one Tab stop, which follows the focus', () => {
    expect(stops()).toEqual(['A1']);
    document.querySelectorAll('.course-dot-mark')[4].focus();
    expect(stops()).toEqual(['C1']);
  });

  it('moves between dots with the arrow keys, Home and End', () => {
    document.querySelector('.course-dot-mark').focus();
    expect(press('ArrowDown')).toBe('A1');
    expect(press('ArrowLeft')).toBe('A1');
    expect(press('ArrowUp')).toBe('A2');
    expect(press('ArrowRight')).toBe('B1');
    expect(press('ArrowRight')).toBe('C1');
    expect(press('End')).toBe('C2');
    expect(press('Home')).toBe('A1');
    expect(stops()).toEqual(['A1']);
  });
});

describe('course cards on narrow screens', () => {
  it('moves a card inside the screen, even when the card has widened the window', () => {
    document.body.innerHTML = `<div data-course-atlas><ol class="atlas-quarters">${column(['A1'])}</ol></div>`;
    mountCourseAtlas(document.querySelector('[data-course-atlas]'));
    const card = document.querySelector('.course-card');
    card.getBoundingClientRect = () => ({ left: 118, right: 402 });
    Object.defineProperty(document.documentElement, 'clientWidth', {
      value: 375,
      configurable: true,
    });
    Object.defineProperty(window, 'innerWidth', { value: 402, configurable: true });
    document.querySelector('.course-dot-mark').click();
    expect(card.style.getPropertyValue('--card-shift')).toBe('-39px');
  });
});
