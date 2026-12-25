import {siteAsset} from './site-assets.js';
import './obs-preview-actions.css';
import { applyTheme, loadTheme, loadColorwayParent, materialPreviewState, parseOVT } from './theme-loader.js';
import { THEMES } from './theme-catalog.js';
import { resolveExportPalette, toOpenCodeTui, toOpenCodeDesktop, toChatterinoTheme, toBrowserSourceCSS, toChromeTheme, toAmbientWallpaper, createChromeThemeExtension, createNativeBuildKit, exportSlug } from './theme-conversions.js';
import {EDITABLE_ROLES,readPaletteRoles,editPalette,paletteContrast,createPaletteHistory} from './palette-editor.js';
import { fromPhotoFile } from './photo-palette.js';
import {openThemeCollection} from './theme-collection-dialog.js';
import { downloadThemePackage, downloadCustomThemePackage, supportsCustomPackage } from './theme-package.js';
import {
  downloadThemeText,
  importThemeFile,
  previewThemeTokens,
  serializeOVT,
  toYamiOVT,
} from './theme-workbench.js';

let appliedExternalTheme = null;
let stagedImportedTheme = null;
let stagedImportedGeneration = 0;
let stagedGeneratedTheme = null;
let settingsImportGeneration = 0;

function activeThemeName() {
  return document.querySelector('#active-theme-name')?.textContent?.trim()
    || document.querySelector('#theme-list .theme-row.active .theme-name')?.textContent?.trim()
    || 'Current theme';
}

function activeThemeFile() {
  return document.querySelector('#theme-list .theme-row.active')?.dataset.file || null;
}

function themeStatus() {
  return document.querySelector('#theme-status')?.textContent?.trim() || '';
}

function isImportedTheme() {
  return /^Imported\b/i.test(themeStatus());
}

function isGeneratedTheme() {
  return /^Generated\b/i.test(themeStatus());
}

function externalThemeIsActive() {
  return isImportedTheme() || isGeneratedTheme();
}

function downloadBuiltInColorway() {
  const file = activeThemeFile();
  if (!file) return false;

  const existing = Array.from(document.querySelectorAll('#workbench-export-list a[download]'))
    .find((link) => link.getAttribute('download') === file);
  if (existing) {
    existing.click();
    return true;
  }

  const link = document.createElement('a');
  link.href = siteAsset(`themes/${encodeURIComponent(file)}`);
  link.download = file;
  document.body.append(link);
  link.click();
  link.remove();
  return true;
}

function downloadBuiltInYami() {
  const file = activeThemeFile();
  if (!file) return false;

  const button = Array.from(document.querySelectorAll('[data-yami-for]'))
    .find((control) => control.dataset.yamiFor === file);
  if (!button) return false;
  button.click();
  return true;
}

function safeFilenameStem(theme) {
  return String(theme?.id || theme?.name || 'colorway-theme')
    .replace(/[^a-z0-9._-]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    || 'colorway-theme';
}

function downloadAppliedExternal(kind = 'colorway') {
  const theme = appliedExternalTheme?.theme;
  if (!theme) return false;

  const text = kind === 'yami' ? toYamiOVT(theme) : serializeOVT(theme);
  const stem = safeFilenameStem(theme);
  downloadThemeText(text, kind === 'yami' ? `${stem}-yami.ovt` : `${stem}.ovt`);
  return true;
}

async function resolvedAppliedPalette() {
  if (!externalThemeIsActive()) {
    const file = activeThemeFile();
    if (!file) throw new Error('Select a theme before exporting.');
    return { source: await loadTheme(file), sourceOVT: null, file };
  }
  const theme = appliedExternalTheme?.theme;
  if (!theme) throw new Error('Apply an imported or generated theme before exporting.');
  const base = theme.previewTokens || (theme.extendsId ? await loadColorwayParent(theme.extendsId) : {});
  return {
    source: { ...base, ...theme.tokens, _name: theme.name, _dark: theme.dark },
    sourceOVT: serializeOVT(theme),
    file: null,
  };
}

async function downloadConvertedTheme(kind) {
  const { source, sourceOVT, file } = await resolvedAppliedPalette();
  const palette = resolveExportPalette(source);
  const slug = exportSlug(palette.name);
  if (kind === 'browser-source') {
    downloadThemeText(toBrowserSourceCSS(palette), `colorway-${slug}-browser-source.css`);
    return;
  }
  if (kind === 'chatterino') {
    downloadThemeText(JSON.stringify(toChatterinoTheme(palette), null, 2) + '\n', `colorway-${slug}.json`);
    return;
  }
  if (kind === 'chrome') {
    downloadThemeText(toChromeTheme(palette), `colorway-${slug}-chrome.css`);
    return;
  }
  if (kind === 'chrome-extension') {
    const bytes = createChromeThemeExtension(palette);
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `colorway-${slug}-chrome-extension.zip`;
    document.body.append(link);
    try { link.click(); }
    finally {
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    return;
  }
  if (kind === 'ambient-wallpaper') {
    downloadThemeText(JSON.stringify(toAmbientWallpaper(palette), null, 2) + '\n', `colorway-${slug}-ambient-wallpaper.json`);
    return;
  }
  if (kind === 'opencode-tui' || kind === 'opencode-desktop') {
    const theme = kind === 'opencode-tui' ? toOpenCodeTui(palette) : toOpenCodeDesktop(palette);
    downloadThemeText(JSON.stringify(theme, null, 2) + '\n', `colorway-${slug}-${kind}.json`);
    return;
  }
  if (!['orchis', 'bibata'].includes(kind)) throw new Error('Unknown export format');
  if (kind === 'orchis' && !palette.dark) {
    throw new Error('Orchis Compact currently supports dark themes only.');
  }
  let original = sourceOVT;
  if (!original) {
    const response = await fetch(siteAsset(`themes/${encodeURIComponent(file)}`));
    if (!response.ok) throw new Error('Could not read source Colorway theme: HTTP ' + response.status);
    original = await response.text();
  }
  const bytes = createNativeBuildKit(kind, palette, original);
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `colorway-${slug}-${kind}-build-kit.zip`;
  document.body.append(link);
  try { link.click(); }
  finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

function downloadCurrent(kind = 'colorway') {
  if (kind === 'package' || kind === 'chromatic-package') {
    const finish = materialPreviewState().finish;
    if (externalThemeIsActive()) {
      return downloadCustomThemePackage(appliedExternalTheme?.theme,{finish,chromatic:kind==='chromatic-package'});
    }
    const file = activeThemeFile();
    if (!file) throw new Error('Select a catalog theme to download its package.');
    if (kind === 'chromatic-package') return downloadThemePackage(file, true, {chromatic:true,finish});
    if (finish !== 'standard') return downloadThemePackage(file, true, {finish});
    return downloadThemePackage(file);
  }
  if (externalThemeIsActive()) return downloadAppliedExternal(kind);
  return kind === 'yami' ? downloadBuiltInYami() : downloadBuiltInColorway();
}

function syncBrand(root) {
  if (!externalThemeIsActive()) appliedExternalTheme = null;

  const name = activeThemeName();
  const brandTheme = root.querySelector('[data-colorway-brand-theme]');
  const actionTheme = root.querySelector('[data-colorway-action-theme]');
  if (brandTheme && brandTheme.textContent !== name) brandTheme.textContent = name;
  if (actionTheme && actionTheme.textContent !== name) actionTheme.textContent = name;
  const download = root.querySelector('[data-colorway-download-main]');
  const finish = materialPreviewState().finish;
  const material = finish !== 'standard';
  const canPackage = !externalThemeIsActive() || supportsCustomPackage(appliedExternalTheme?.theme);
  const label = material && canPackage ? 'Download finish ZIP' : externalThemeIsActive() ? 'Download .ovt' : 'Download ZIP';
  if (download && download.textContent !== label) download.textContent = label;
  const busy = root.dataset.colorwayDownloadBusy === 'true';
  const packageOption = root.querySelector('[data-colorway-download-kind="package"]');
  if (packageOption) {
    packageOption.disabled = !canPackage || busy;
    packageOption.querySelector('small').textContent = material ? 'Selected material finish, base and assets' : 'Base, variant, icons, patterns, font';
  }
  const chromaticOption = root.querySelector('[data-colorway-download-kind="chromatic-package"]');
  if (chromaticOption) {
    chromaticOption.disabled = !canPackage || busy;
    chromaticOption.querySelector('small').textContent = material ? 'Selected finish + palette-matched icons' : 'Palette-matched native icon variant';
  }
  const orchisOption = root.querySelector('[data-colorway-download-kind="orchis"]');
  if (orchisOption) {
    const isLight = externalThemeIsActive()
      ? appliedExternalTheme?.theme?.dark === false
      : /^Light variant/i.test(themeStatus());
    orchisOption.disabled = isLight || busy;
    orchisOption.title = isLight ? 'Orchis Compact supports dark palettes only' : '';
  }
  document.title = `${name} · Colorway OBS Theme`;
}

function ensureBrand(root) {
  const titlebar = root.querySelector('.obs-sim-dialog-titlebar');
  if (!titlebar) return;

  let brand = titlebar.querySelector('[data-colorway-dialog-brand]');
  if (!brand) {
    titlebar.replaceChildren();
    brand = document.createElement('div');
    brand.id = 'obs-settings-title';
    brand.className = 'colorway-dialog-brand';
    brand.dataset.colorwayDialogBrand = 'true';
    brand.innerHTML = `
      <span class="colorway-brand-mark" aria-hidden="true">
        <i></i><i></i><i></i>
      </span>
      <span class="colorway-brand-copy">
        <strong>Colorway</strong>
        <small data-colorway-brand-theme></small>
      </span>
      <span class="colorway-brand-context">OBS theme preview</span>
    `;
    titlebar.append(brand);
  }

  syncBrand(root);
}

function closeDownloadMenu(root) {
  const menu = root.querySelector('[data-colorway-download-menu]');
  const toggle = root.querySelector('[data-colorway-download-toggle]');
  if (menu) menu.hidden = true;
  toggle?.setAttribute('aria-expanded', 'false');
}

async function triggerDownload(root, kind) {
  const status = root.querySelector('[data-colorway-download-status]');
  const buttons = [...root.querySelectorAll('[data-colorway-download-main], [data-colorway-download-kind]')];
  if (root.dataset.colorwayDownloadBusy === 'true') return;
  root.dataset.colorwayDownloadBusy = 'true';
  buttons.forEach((button) => { button.disabled = true; });
  status.textContent = ['package','chromatic-package'].includes(kind) ? 'Preparing ZIP…' : '';
  try {
    if (['opencode-tui', 'opencode-desktop', 'chatterino', 'browser-source', 'chrome', 'chrome-extension', 'ambient-wallpaper', 'orchis', 'bibata'].includes(kind)) {
      await downloadConvertedTheme(kind);
    } else {
      await downloadCurrent(kind);
    }
    status.textContent = '';
    closeDownloadMenu(root);
  } catch (error) {
    status.textContent = error.message;
  } finally {
    root.dataset.colorwayDownloadBusy = 'false';
    buttons.forEach((button) => { button.disabled = false; });
    syncBrand(root);
  }
}

function clearCatalogSelection() {
  document.querySelectorAll('#theme-list .theme-row.active').forEach((row) => {
    row.classList.remove('active');
    row.setAttribute('aria-selected', 'false');
  });
}

function refreshPaletteGrid() {
  const styles = getComputedStyle(document.documentElement);
  document.querySelectorAll('#palette-grid .palette-chip').forEach((chip) => {
    const variable = chip.title?.split(':')[0]?.trim();
    if (!variable?.startsWith('--')) return;
    const value = styles.getPropertyValue(variable).trim();
    if (!value) return;
    const swatch = chip.querySelector('.palette-swatch');
    const label = chip.querySelector('.palette-hex');
    if (swatch) swatch.style.background = value;
    if (label) label.textContent = value;
    chip.title = `${variable}: ${value}`;
  });
}

function applyExternalTheme(theme, kind = 'imported') {
  applyTheme(previewThemeTokens(theme));
  appliedExternalTheme = { kind, theme };
  clearCatalogSelection();

  const name = document.querySelector('#active-theme-name');
  const status = document.querySelector('#theme-status');
  if (name) name.textContent = theme.name;
  if (status) {
    const label = kind === 'generated' ? 'Generated' : 'Imported';
    status.textContent = `${label} — ${Object.keys(theme.tokens).length} vars`;
  }
  refreshPaletteGrid();
}

async function stageImportedFile(file) {
  if (!file) return;
  const generation = ++stagedImportedGeneration;
  try {
    const theme = await importThemeFile(file);
    if (generation === stagedImportedGeneration) stagedImportedTheme = theme;
  } catch {
    if (generation === stagedImportedGeneration) stagedImportedTheme = null;
  }
}

function generatedId(name) {
  const slug = String(name || 'lospec')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'lospec';
  return `com.myrqyry.Colorway.${slug}`;
}

function parseGeneratedPreview() {
  const preview = document.querySelector('#workbench-lospec-preview');
  const text = preview?.textContent || '';
  const name = text.match(/^Palette:\s*(.+)$/m)?.[1]?.trim();
  const darkRaw = text.match(/^Dark mode:\s*(true|false)$/mi)?.[1];
  if (!name || darkRaw == null) return null;

  const tokens = {};
  for (const line of text.split('\n')) {
    const match = line.match(/^\s*(--[\w-]+):\s*(.+)$/);
    if (match) tokens[match[1]] = match[2].trim();
  }
  if (!Object.keys(tokens).length) return null;

  return {
    id: generatedId(name),
    name,
    author: 'Lospec',
    dark: darkRaw.toLowerCase() === 'true',
    extendsId: 'com.myrqyry.Colorway',
    tokens,
    sourceFormat: 'external',
  };
}

function wireWorkbenchSnapshots() {
  const input = document.querySelector('#workbench-file');
  if (input && input.dataset.colorwaySnapshotWired !== 'true') {
    input.dataset.colorwaySnapshotWired = 'true';
    input.addEventListener('change', () => stageImportedFile(input.files?.[0]));
  }

  const drop = document.querySelector('#workbench-drop');
  if (drop && drop.dataset.colorwaySnapshotWired !== 'true') {
    drop.dataset.colorwaySnapshotWired = 'true';
    drop.addEventListener('drop', (event) => stageImportedFile(event.dataTransfer?.files?.[0]));
  }

  const applyImport = document.querySelector('#workbench-apply');
  if (applyImport && applyImport.dataset.colorwaySnapshotWired !== 'true') {
    applyImport.dataset.colorwaySnapshotWired = 'true';
    applyImport.addEventListener('click', () => {
      if (stagedImportedTheme) appliedExternalTheme = { kind: 'imported', theme: stagedImportedTheme };
    });
  }

  const lospecPreview = document.querySelector('#workbench-lospec-preview');
  if (lospecPreview && lospecPreview.dataset.colorwaySnapshotWired !== 'true') {
    lospecPreview.dataset.colorwaySnapshotWired = 'true';
    const update = () => {
      const parsed = parseGeneratedPreview();
      if (parsed) stagedGeneratedTheme = parsed;
    };
    new MutationObserver(update).observe(lospecPreview, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    update();
  }

  const applyGenerated = document.querySelector('#workbench-lospec-apply');
  if (applyGenerated && applyGenerated.dataset.colorwaySnapshotWired !== 'true') {
    applyGenerated.dataset.colorwaySnapshotWired = 'true';
    applyGenerated.addEventListener('click', () => {
      if (stagedGeneratedTheme) appliedExternalTheme = { kind: 'generated', theme: stagedGeneratedTheme };
    });
  }
}

async function importFromSettings(root, file) {
  if (!file) return;
  const generation = ++settingsImportGeneration;
  const button = root.querySelector('[data-colorway-import]');
  const status = root.querySelector('[data-colorway-download-status]');
  if (status) status.textContent = '';
  if (button) {
    button.disabled = true;
    button.textContent = 'Importing…';
  }

  try {
    const photo = file.type.startsWith('image/') ? await fromPhotoFile(file) : null;
    const theme = photo?.theme ?? await importThemeFile(file);
    if (generation !== settingsImportGeneration) return;
    if (photo) applyExternalTheme(theme, 'generated');
    else applyExternalTheme(theme, 'imported');
    syncBrand(root);
    if (status && photo) status.textContent = 'Photo colors: ' + photo.colors.join(' · ') +
      (photo.anchor ? ' · generated contrast anchor ' + photo.anchor : '');
  } catch (error) {
    if (generation === settingsImportGeneration) {
      const status = root.querySelector('[data-colorway-download-status]');
      if (status) status.textContent = 'Import failed: ' + error.message;
    }
  } finally {
    if (generation === settingsImportGeneration && button) {
      button.disabled = false;
      button.textContent = 'Import / photo';
    }
  }
}

function triggerImport(root) {
  const input = root.querySelector('[data-colorway-settings-file]');
  if (!input) return;
  input.value = '';
  input.click();
}

function ensureActions(root) {
  const dialog = root.querySelector('.obs-sim-dialog');
  if (!dialog) return;

  let actions = dialog.querySelector('[data-colorway-dialog-actions]');
  if (!actions) {
    actions = document.createElement('div');
    actions.className = 'obs-sim-dialog-actions colorway-dialog-actions';
    actions.dataset.colorwayDialogActions = 'true';
    actions.innerHTML = `
      <div class="colorway-action-current">
        <span>Current</span>
        <strong data-colorway-action-theme></strong>
      </div>
      <div class="colorway-action-spacer"></div>
      <input type="file" accept=".ovt,text/plain,image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp" data-colorway-settings-file hidden>
      <button type="button" class="colorway-settings-action" data-colorway-import title="Import an OBS theme or generate a palette from a local photo (up to 25 MB)">
        Import / photo
      </button>
      <div class="colorway-download-split">
        <button type="button" class="colorway-settings-action primary" data-colorway-download-main>
          Download
        </button>
        <button
          type="button"
          class="colorway-settings-action primary colorway-download-toggle"
          data-colorway-download-toggle
          aria-haspopup="menu"
          aria-expanded="false"
          aria-label="Export theme formats"
        >Export ▾</button>
        <div class="colorway-download-menu" data-colorway-download-menu role="menu" hidden>
          <button type="button" role="menuitem" data-colorway-download-kind="package">
            <span><strong>Colorway ZIP package</strong><small>Base, variant, icons, patterns, font</small></span>
            <span aria-hidden="true">↓</span>
          </button>
          <button type="button" role="menuitem" data-colorway-download-kind="chromatic-package">
            <span><strong>Chromatic icons ZIP</strong><small>Palette-matched native icon variant</small></span>
            <span aria-hidden="true">↓</span>
          </button>
          <button type="button" role="menuitem" data-colorway-download-kind="collection">
            <span><strong>Build collection ZIP</strong><small>Choose several palettes and shared finish</small></span>
            <span aria-hidden="true">↗</span>
          </button>
          <button type="button" role="menuitem" data-colorway-download-kind="colorway">
            <span><strong>Colorway .ovt</strong><small>Native variant</small></span>
            <span aria-hidden="true">↓</span>
          </button>
          <button type="button" role="menuitem" data-colorway-download-kind="yami">
            <span><strong>Yami-compatible .ovt</strong><small>Compatibility export</small></span>
            <span aria-hidden="true">↗</span>
          </button>
          <div class="colorway-download-menu-label" role="presentation">OpenCode</div>
          <button type="button" role="menuitem" data-colorway-download-kind="opencode-tui">
            <span><strong>OpenCode Terminal .json</strong><small>Complete TUI theme</small></span>
            <span aria-hidden="true">↓</span>
          </button>
          <button type="button" role="menuitem" data-colorway-download-kind="opencode-desktop">
            <span><strong>OpenCode Desktop .json</strong><small>Light + dark theme</small></span>
            <span aria-hidden="true">↓</span>
          </button>
          <div class="colorway-download-menu-label" role="presentation">Chatterino</div>
          <button type="button" role="menuitem" data-colorway-download-kind="chatterino">
            <span><strong>Chatterino / Chatterino7 .json</strong><small>Native chat theme</small></span>
            <span aria-hidden="true">↓</span>
          </button>
          <div class="colorway-download-menu-label" role="presentation">Chrome / Chromium</div>
          <button type="button" role="menuitem" data-colorway-download-kind="chrome-extension">
            <span><strong>Chrome Theme Extension .zip</strong><small>Ready to load unpacked</small></span>
            <span aria-hidden="true">↓</span>
          </button>
          <button type="button" role="menuitem" data-colorway-download-kind="chrome">
            <span><strong>Chrome Material You .css</strong><small>Browser theme colors</small></span>
            <span aria-hidden="true">↓</span>
          </button>
          <div class="colorway-download-menu-label" role="presentation">Wallpapers</div>
          <button type="button" role="menuitem" data-colorway-download-kind="ambient-wallpaper">
            <span><strong>Ambient Wallpaper .json</strong><small>Live wallpaper palette</small></span>
            <span aria-hidden="true">↓</span>
          </button>
          <div class="colorway-download-menu-label" role="presentation">Broadcast overlays</div>
          <button type="button" role="menuitem" data-colorway-download-kind="browser-source">
            <span><strong>Browser Source palette .css</strong><small>Shared colors for chat, alerts and overlays</small></span>
            <span aria-hidden="true">↓</span>
          </button>
          <div class="colorway-download-menu-label" role="presentation">Linux · local build required</div>
          <button type="button" role="menuitem" data-colorway-download-kind="orchis">
            <span><strong>Orchis Compact kit .zip</strong><small>GTK / Cinnamon · dark palettes</small></span>
            <span aria-hidden="true">↓</span>
          </button>
          <button type="button" role="menuitem" data-colorway-download-kind="bibata">
            <span><strong>Bibata cursors kit .zip</strong><small>XCursor · locally compiled</small></span>
            <span aria-hidden="true">↓</span>
          </button>
        </div>
      </div>
      <span data-colorway-download-status role="status" aria-live="polite"></span>
    `;
    dialog.append(actions);

    const settingsFile = actions.querySelector('[data-colorway-settings-file]');
    settingsFile?.addEventListener('change', () => importFromSettings(root, settingsFile.files?.[0]));
    actions.querySelector('[data-colorway-import]')?.addEventListener('click', () => triggerImport(root));
    actions.querySelector('[data-colorway-download-main]')?.addEventListener('click', () => {
      if (materialPreviewState().finish !== 'standard' && supportsCustomPackage(appliedExternalTheme?.theme))
        triggerDownload(root,'package');
      else triggerDownload(root, externalThemeIsActive() ? 'colorway' : 'package');
    });

    const toggle = actions.querySelector('[data-colorway-download-toggle]');
    const menu = actions.querySelector('[data-colorway-download-menu]');
    toggle?.addEventListener('click', (event) => {
      event.stopPropagation();
      const opening = menu.hidden;
      menu.hidden = !opening;
      toggle.setAttribute('aria-expanded', opening ? 'true' : 'false');
    });

    actions.querySelectorAll('[data-colorway-download-kind]').forEach((button) => {
      button.addEventListener('click', () => {
        if(button.dataset.colorwayDownloadKind==='collection'){
          closeDownloadMenu(root);
          openThemeCollection({file:externalThemeIsActive()?null:activeThemeFile(),
            theme:externalThemeIsActive()?appliedExternalTheme?.theme:null,finish:materialPreviewState().finish});
        }else triggerDownload(root, button.dataset.colorwayDownloadKind);
      });
    });
  }

  syncBrand(root);
}

// Editing is deliberately a separate, reversible authoring session. A
// catalog selection or another import invalidates it instead of leaking edits.
let paletteSession=null;
let paletteEditBusy=false;
const paletteSource=()=>externalThemeIsActive()?appliedExternalTheme?.theme:activeThemeFile();
function ensurePaletteEditor(root){
  const card=root.querySelector('.obs-sim-appearance-card');
  if(!card||card.querySelector('[data-palette-editor]'))return;
  const editor=document.createElement('details');
  editor.className='colorway-palette-editor';
  editor.dataset.paletteEditor='true';
  editor.innerHTML=`
    <summary>Customize palette</summary>
    <div class="colorway-palette-edit-grid">
      <label for="cw-edit-role">Color role</label>
      <select id="cw-edit-role" class="obs-sim-select" data-edit-role></select>
      <label for="cw-edit-hex">Color</label>
      <div class="colorway-palette-edit-color">
        <input type="color" data-edit-color aria-label="Choose role color">
        <input id="cw-edit-hex" type="text" data-edit-hex maxlength="7" spellcheck="false" aria-label="Hex color">
      </div>
      <div class="colorway-palette-edit-buttons">
        <button type="button" data-edit-apply>Apply color</button>
        <button type="button" data-edit-repair>Repair contrast</button>
        <button type="button" data-edit-undo>Undo</button>
        <button type="button" data-edit-reset>Reset</button>
      </div>
      <small data-edit-note role="status" aria-live="polite"></small>
    </div>`;
  editor.querySelector('[data-edit-role]').replaceChildren(...EDITABLE_ROLES.map(([key,label])=>new Option(label,key)));
  card.append(editor);
  editor.addEventListener('toggle',()=>{if(editor.open)refreshPaletteEditor(root);});
  editor.querySelector('[data-edit-role]').addEventListener('change',()=>refreshPaletteEditor(root));
  editor.querySelector('[data-edit-color]').addEventListener('input',event=>{
    editor.querySelector('[data-edit-hex]').value=event.target.value;
  });
  editor.querySelector('[data-edit-hex]').addEventListener('input',event=>{
    if(/^#[0-9a-f]{6}$/i.test(event.target.value))editor.querySelector('[data-edit-color]').value=event.target.value;
  });
  for(const action of ['apply','repair','undo','reset'])
    editor.querySelector('[data-edit-'+action+']').addEventListener('click',()=>performPaletteEdit(root,action));
}
async function refreshPaletteEditor(root){
  const editor=root.querySelector('[data-palette-editor]');
  if(!editor?.open)return;
  const source=paletteSource();
  if(paletteSession&&paletteSession.source!==source)paletteSession=null;
  const note=editor.querySelector('[data-edit-note]');
  const supported=typeof source==='string'||supportsCustomPackage(source);
  editor.querySelectorAll('input, select, button').forEach(el=>el.disabled=!supported||paletteEditBusy);
  for(const action of ['undo','reset'])
    editor.querySelector('[data-edit-'+action+']').disabled=paletteEditBusy||!paletteSession?.history.canUndo;
  if(!supported){note.textContent='Select a Colorway palette to customize.';return;}
  try{
    const tokens=typeof source==='string'?await loadTheme(source):source.previewTokens;
    if(paletteSource()!==source||!editor.open)return;
    const roles=readPaletteRoles(tokens);
    const color=roles[editor.querySelector('[data-edit-role]').value];
    editor.querySelector('[data-edit-color]').value=color;
    editor.querySelector('[data-edit-hex]').value=color;
    note.textContent='Minimum core text contrast: '+paletteContrast(tokens).toFixed(2)+':1 · edits affect downloads.';
  }catch(error){note.textContent=error.message;}
}
async function performPaletteEdit(root,action){
  const editor=root.querySelector('[data-palette-editor]');
  if(!editor||paletteEditBusy)return;
  const note=editor.querySelector('[data-edit-note]');
  const source=paletteSource();
  const patch=action==='apply'?{[editor.querySelector('[data-edit-role]').value]:editor.querySelector('[data-edit-hex]').value.trim()}: {};
  if(paletteSession?.source!==source)paletteSession=null;
  paletteEditBusy=true;
  editor.querySelectorAll('input,select,button').forEach(el=>el.disabled=true);
  let errorMessage='';
  try{
    if(!paletteSession){
      if(action==='undo'||action==='reset')return;
      let baseline,parent,catalogFile=null,kind;
      if(typeof source==='string'){
        const response=await fetch(siteAsset('themes/'+encodeURIComponent(source)));
        if(!response.ok)throw Error('Could not load selected palette');
        const meta=parseOVT(await response.text()).meta;
        parent=await loadTheme(source);
        catalogFile=source;
        kind='generated';
        baseline={id:meta._id,name:meta._name,dark:meta._dark,extendsId:meta._id,tokens:{},previewTokens:parent};
      }else{
        if(!supportsCustomPackage(source))throw Error('Select a resolved Colorway palette');
        baseline=source;kind=appliedExternalTheme.kind;
        parent=await loadColorwayParent(source.extendsId);
      }
      const response=await fetch(siteAsset('theme-assets.json'));
      if(!response.ok)throw Error('Could not load palette assets');
      const assets=new Set(await response.json());
      if(paletteSource()!==source)return;
      paletteSession={source,catalogFile,kind,parent,assets,history:createPaletteHistory(baseline),
        id:'com.myrqyry.Colorway.Edited.'+crypto.randomUUID().replaceAll('-','')};
    }
    const session=paletteSession;
    let next;
    if(action==='undo'||action==='reset'){
      next=action==='undo'?session.history.undo():session.history.reset();
      if(!session.history.canUndo&&session.catalogFile){
        const file=session.catalogFile;
        paletteSession=null;
        Array.from(document.querySelectorAll('#theme-list .theme-row')).find(row=>row.dataset.file===file)?.click();
        return;
      }
    }else{
      const current=session.history.current;
      const edited=editPalette(current,session.parent,patch,session.assets);
      next={...edited,id:session.id,name:session.catalogFile?session.history.current.name.replace(/ — Custom$/,'')+' — Custom':current.name};
      session.history.push(next);
    }
    if(paletteSource()!==source)return;
    session.source=next;
    applyExternalTheme(next,session.kind);
    syncBrand(root);
  }catch(error){errorMessage=error.message;}
  finally{
    paletteEditBusy=false;
    await refreshPaletteEditor(root);
    if(errorMessage&&paletteSource()===source)note.textContent='Edit not applied: '+errorMessage;
  }
}

function wireRoot(root) {
  if (root.dataset.colorwayProductWired === 'true') return;
  root.dataset.colorwayProductWired = 'true';

  ensureBrand(root);
  ensureActions(root);
  wireWorkbenchSnapshots();
  ensurePaletteEditor(root);
  const panel=root.querySelector('[data-settings-panel]');
  if(panel)new MutationObserver(()=>ensurePaletteEditor(root)).observe(panel,{childList:true});

  const dialog = root.querySelector('.obs-sim-dialog');
  if (dialog) {
    // Restore our direct product row if older preview code replaces dialog children.
    new MutationObserver(() => {
      ensureBrand(root);
      ensureActions(root);
      wireWorkbenchSnapshots();
    }).observe(dialog, { childList: true });
  }

  const themeName = document.querySelector('#active-theme-name');
  if (themeName) {
    new MutationObserver(() => {syncBrand(root);refreshPaletteEditor(root);})
      .observe(themeName, { childList: true, subtree: true, characterData: true });
  }

  root.addEventListener('click', (event) => {
    if (!event.target.closest('.colorway-download-split')) closeDownloadMenu(root);
  });

  root.addEventListener('change',event=>{
    if (event.target.matches('[data-material-preview]')) syncBrand(root);
  });

  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeDownloadMenu(root);
  });
}

function boot() {
  const root = document.querySelector('.obs-real-preview');
  if (!root?.querySelector('.obs-sim-dialog')) return false;
  wireRoot(root);
  return true;
}

if (!boot()) {
  const observer = new MutationObserver(() => {
    if (boot()) observer.disconnect();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
}
