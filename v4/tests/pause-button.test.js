// @vitest-environment jsdom

import { expect, it, vi } from 'vitest';

import { pauseButton } from '../js/components/pause-button.js';

it('switches between pause and play, and says which', () => {
  const onChange = vi.fn();
  const button = pauseButton('turning globe', onChange);
  expect(button.getAttribute('aria-label')).toBe('Pause the turning globe');
  button.click();
  expect(onChange).toHaveBeenLastCalledWith(true);
  expect(button.getAttribute('aria-label')).toBe('Play the turning globe');
  button.click();
  expect(onChange).toHaveBeenLastCalledWith(false);
});
