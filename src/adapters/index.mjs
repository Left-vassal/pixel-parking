import { createAntigravityDesktopAdapter } from './antigravity-desktop.mjs';
import { createDshAdapter } from './dsh.mjs';
import { createUniversalAdapter } from './universal.mjs';

export const SUPPORTED_MODES = ['auto', 'antigravity-desktop', 'dsh', 'universal'];

export function createAdapter(mode = 'auto', options = {}) {
  const req = String(mode || 'auto').trim().toLowerCase();
  const agy = createAntigravityDesktopAdapter(options);
  const dsh = createDshAdapter(options);
  const universal = createUniversalAdapter(options);

  if (req === 'antigravity-desktop') return agy;
  if (req === 'dsh') return dsh;
  if (req === 'universal') return universal;

  if (agy.available) return agy;
  if (dsh.available) return dsh;
  return universal;
}
