// The corner button that plays a figure's animation again. It is added by the figure's
// own script once the animation has played, so it appears only where there was motion.
export function replayButton(name) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'figure-replay';
  button.title = 'Replay';
  button.setAttribute('aria-label', `Replay the ${name} animation`);
  button.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 8.5A7.5 7.5 0 1 1 4.5 12.5M5 4v5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  return button;
}
