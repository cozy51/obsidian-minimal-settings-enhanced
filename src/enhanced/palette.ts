const PALETTE_CLASS = 'minimal-palette';

/**
 * The color scheme classes stay on the body with any theme, but the fixes in
 * styles.css need the colors of Minimal. This class tells them when those exist.
 */
export function updatePaletteClass() {
  const { body } = document;
  const available = getComputedStyle(body).getPropertyValue('--bg1').trim() !== '';
  body.classList.toggle(PALETTE_CLASS, available);
}

export function removePaletteClass() {
  document.body.classList.remove(PALETTE_CLASS);
}
