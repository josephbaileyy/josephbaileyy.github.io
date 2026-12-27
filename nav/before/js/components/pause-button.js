// A small pause button for a figure that keeps turning while it is on screen (the Concept Space globe). It is added
// by the figure's own script, so it appears only when there is motion to stop.
const icon = (path) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" fill="currentColor"/></svg>`;
const PAUSE = icon('M7 5h3.4v14H7zM13.6 5H17v14h-3.4z');
const PLAY = icon('M8 5l11 7-11 7z');

export function pauseButton(name, onChange) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'figure-pause';
  let paused = false;
  const show = () => {
    button.innerHTML = paused ? PLAY : PAUSE;
    button.title = paused ? 'Play' : 'Pause';
    button.setAttribute('aria-label', `${button.title} the ${name}`);
  };
  button.addEventListener('click', () => {
    paused = !paused;
    show();
    onChange(paused);
  });
  show();
  return button;
}
