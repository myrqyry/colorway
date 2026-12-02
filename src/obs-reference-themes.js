// Deliberately small native calibration set, not a second theme catalog.
import { THEMES } from './theme-catalog.js';

export const OBS_REFERENCE_FILES = Object.freeze([
  'Colorway-CatppuccinLatte-Blue.ovt',
  'Colorway-Monokai.ovt',
  'Colorway-Pokemon-Espeon.ovt',
  'Colorway-Pokemon-Suicune.ovt',
]);

export const OBS_REFERENCE_THEMES = Object.freeze(OBS_REFERENCE_FILES.map(file => {
  const theme = THEMES.find(theme => theme.file === file);
  if (!theme) throw Error('Missing native reference theme: ' + file);
  return theme;
}));
