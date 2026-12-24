/* Independent of course content and annotations. Apply before first paint. */
(() => {
  const key = 'probability-notebook-appearance-v1';
  const choices = {
    theme: ['original', 'minimal', 'paper', 'studio', 'night'],
    font: ['default', 'georgia', 'palatino', 'sans'],
    buttons: ['default', 'outlined', 'soft']
  };
  const defaults = { theme: 'original', font: 'default', buttons: 'default' };
  let settings = { ...defaults };
  let chosen = false; // Without a saved choice, follow the system's light or dark setting.
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    for (const name of Object.keys(choices)) {
      if (choices[name].includes(saved?.[name])) { settings[name] = saved[name]; chosen = true; }
    }
  } catch { /* Appearance still works when storage is unavailable. */ }
  const dark = window.matchMedia?.('(prefers-color-scheme: dark)');
  if (!chosen && dark?.matches) settings.theme = 'night';
  // Explicit links preview a complete scheme, independently of saved preferences.
  const params = new URLSearchParams(location.search);
  if (choices.theme.includes(params.get('theme'))) {
    chosen = true;
    settings = { ...defaults, theme: params.get('theme') };
    for (const name of ['font', 'buttons']) {
      if (choices[name].includes(params.get(name))) settings[name] = params.get(name);
    }
  }
  function apply() {
    for (const name of Object.keys(choices)) {
      document.documentElement.dataset[name] = params.has('print') ? defaults[name] : settings[name];
    }
  }
  apply();
  dark?.addEventListener?.('change', event => {
    if (chosen) return;
    settings.theme = event.matches ? 'night' : 'original';
    apply();
    document.querySelectorAll('#appearance-menu [name="theme"]').forEach(input => input.checked = input.value === settings.theme);
  });
  const themes = [['original', 'Original'], ['minimal', 'Minimal'], ['paper', 'Paper'], ['studio', 'Studio'], ['night', 'Night']];
  const panel = `<section class="appearance-panel" aria-label="Reading settings"><h2>Reading</h2><fieldset><legend>Theme</legend><div class="scheme-grid">${themes.map(([value, label]) => `<label class="scheme-choice"><input type="radio" name="theme" value="${value}" aria-label="${label}"><span class="scheme-card ${value}"><strong aria-hidden="true">Aa ∑</strong><b>${label}</b></span></label>`).join('')}</div></fieldset><details class="reading-customize"><summary>Customize font &amp; buttons</summary><label class="appearance-field" for="appearance-font">Reading font<select id="appearance-font" name="font"><option value="default">Scheme default</option><option value="georgia">Georgia · classic serif</option><option value="palatino">Palatino · book serif</option><option value="sans">System sans · clean &amp; familiar</option></select></label><label class="appearance-field" for="appearance-buttons">Buttons<select id="appearance-buttons" name="buttons"><option value="default">Scheme default</option><option value="outlined">Outlined · crisp edges</option><option value="soft">Soft · rounded &amp; tinted</option></select></label><p class="appearance-note">Changing the theme resets these choices.</p></details><div class="appearance-footer"><button id="appearance-reset" type="button">Reset to original</button><button id="appearance-done" type="button">Done</button></div><p id="appearance-status" role="status"></p></section>`;
  // Small header menus close the way the Reading menu does.
  document.addEventListener('keydown', event => {
    const open = event.key === 'Escape' && document.querySelector('.page-menu[open]');
    if (open) { open.open = false; open.querySelector('summary').focus(); event.preventDefault(); }
  });
  document.addEventListener('pointerdown', event => {
    document.querySelectorAll('.page-menu[open]').forEach(menu => { if (!menu.contains(event.target)) menu.open = false; });
  });
  // The panel hangs below the header, whose height depends on how it wraps.
  addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('.site-header');
    if (header) new ResizeObserver(() => document.body.style.setProperty('--toolbar-height', `${header.offsetHeight}px`)).observe(header);
  });
  document.addEventListener('DOMContentLoaded', () => {
    const menu = document.getElementById('appearance-menu');
    if (!menu) return;
    // The notebook writes this menu into its page with its layout controls; the
    // other pages leave it empty and get the same themes here.
    if (!menu.querySelector('.appearance-panel')) menu.insertAdjacentHTML('beforeend', panel);
    const status = document.getElementById('appearance-status');
    function sync() {
      menu.querySelectorAll('[name="theme"]').forEach(input => input.checked = input.value === settings.theme);
      for (const name of ['font', 'buttons']) document.getElementById(`appearance-${name}`).value = settings[name];
    }
    function update() {
      apply();
      sync();
      // Retain the current entry, view, history state, and all other URL parameters.
      const url = new URL(location.href);
      for (const name of Object.keys(choices)) url.searchParams.delete(name);
      if (settings.theme !== 'original' || settings.font !== 'default' || settings.buttons !== 'default') {
        url.searchParams.set('theme', settings.theme);
      }
      for (const name of ['font', 'buttons']) {
        if (settings[name] !== 'default') url.searchParams.set(name, settings[name]);
      }
      history.replaceState(history.state, '', url);
      try {
        localStorage.setItem(key, JSON.stringify(settings));
        status.textContent = 'Saved for this browser.';
      } catch {
        status.textContent = 'Applied for this visit; browser storage is unavailable.';
      }
    }
    menu.addEventListener('change', event => {
      const { name, value } = event.target;
      if (!choices[name]?.includes(value)) return;
      // A preset starts with its intended font and controls; then fine-tune below.
      if (name === 'theme') settings = { ...defaults, theme: value };
      else settings[name] = value;
      chosen = true;
      update();
    });
    document.getElementById('appearance-reset').addEventListener('click', () => {
      settings = { ...defaults };
      chosen = true;
      update();
    });
    function close(returnFocus = false) {
      menu.open = false;
      if (returnFocus) menu.querySelector('summary').focus();
    }
    document.getElementById('appearance-done').addEventListener('click', () => close(true));
    for (const id of ['view-toggle', 'fullscreen']) {
      document.getElementById(id)?.addEventListener('click', () => close(true));
    }
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) { close(true); event.preventDefault(); }
    });
    document.addEventListener('pointerdown', event => {
      if (menu.open && !menu.contains(event.target)) close();
    });
    menu.addEventListener('focusout', event => {
      if (event.relatedTarget && !menu.contains(event.relatedTarget)) close();
    });
    document.getElementById('open-about')?.addEventListener('click', () => {
      menu.open = true;
      const about = document.getElementById('reader-about');
      about.open = true;
      about.querySelector('summary').focus();
    });
    sync();
  });
})();
