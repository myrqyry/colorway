import {siteAsset} from './site-assets.js';
import { OBS_REFERENCE_THEMES } from './obs-reference-themes.js';

export function mountObsScreenshot(root) {
  const panel = root.querySelector('[data-obs-capture]');
  if (!panel) return;
  const picker = panel.querySelector('select');
  const image = panel.querySelector('[data-obs-capture-image]');
  const full = panel.querySelector('[data-obs-capture-full]');
  const status = panel.querySelector('[data-obs-capture-status]');
  let generation = 0;

  picker.replaceChildren(...OBS_REFERENCE_THEMES.map(t => new Option(t.name, t.file)));
  panel.querySelector('[data-obs-capture-count]').textContent = '· ' + OBS_REFERENCE_THEMES.length + ' examples';

  function clear() {
    image.hidden = true;
    image.removeAttribute('src');
    delete image.dataset.file;
    full.hidden = true;
    full.removeAttribute('href');
  }

  async function present() {
    const request = ++generation;
    clear();
    if (!panel.open) return;
    const theme = OBS_REFERENCE_THEMES.find(t => t.file === picker.value);
    if (!theme) return;
    status.textContent = 'Loading ' + theme.name + '…';
    const url = siteAsset('obs-renders/' + encodeURIComponent(theme.file) + '.webp');
    try {
      const decoded = new Image();
      decoded.src = url;
      await decoded.decode();
      if (request !== generation || !panel.open) return;
      if (decoded.naturalWidth !== 1280 || decoded.naturalHeight !== 960) throw Error('Unexpected screenshot dimensions');
      image.src = url;
      image.alt = 'Actual OBS Studio window rendered with ' + theme.name;
      image.dataset.file = theme.file;
      image.hidden = false;
      full.href = url;
      full.hidden = false;
      status.textContent = theme.name + ' · Actual OBS capture · default pattern and density';
    } catch {
      if (request === generation && panel.open) status.textContent = 'Reference capture could not be loaded for ' + theme.name + '.';
    }
  }
  panel.addEventListener('toggle', () => void present());
  picker.addEventListener('change', () => void present());
}
