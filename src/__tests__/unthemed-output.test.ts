/**
 * With no theme configured, output is the legacy palette, unchanged: hosts
 * that never call `configureTheme()` must render exactly as they did before
 * the exports became theme-aware.
 *
 * Every string reachable from the web entry is hashed (see `collectStrings`).
 * The stored hash is the output of the release before the theme-coverage
 * work; if it changes, an un-themed host's rendering changed with it.
 * Vitest isolates modules per test file, so no theme is active here.
 */
import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import * as design from '../index';
import { getActiveTheme } from '../themes/configure';
import { collectStrings } from './_walk';

/**
 * Every string, and their hash, as the current release emits them. Rebaselined
 * when the `button.outline.*` variants dropped their palette fallback and became
 * semantic-only (`text-foreground`, `border-input`, `hover:bg-accent`,
 * `ring-ring`), so outline buttons follow the app theme with or without
 * `configureTheme()`. (Previously rebaselined when the dropdown `trigger`/`triggerBordered` variants gained `cursor-pointer`
 * so the dropdown control shows a pointer cursor like other clickable controls,
 * and before that when the default medium `button`/`input` variants gained an
 * explicit `h-10` for a shared control height.)
 */
const BASELINE_SIZE = 60179;
const BASELINE_HASH = '4a6e547643130d21b71bcde24b14767193b4ad3c11017a325bd82c53fdec0d61';

/** Changes the theme, or added with the theme-coverage work (not in the baseline). */
const SKIP = new Set(['configureTheme', 'getThemeColor', 'hslTokenToCss']);

describe('with no theme configured', () => {
  it('emits exactly the legacy output', () => {
    expect(getActiveTheme()).toBeNull();
    const strings = collectStrings(design as Record<string, unknown>, SKIP);
    const digest = createHash('sha256');
    for (const [path, value] of strings) digest.update(`${path}\u0000${value}\u0001`);
    expect(strings.size).toBe(BASELINE_SIZE);
    expect(digest.digest('hex')).toBe(BASELINE_HASH);
  });

  it('keeps the legacy palette in the helpers that became theme-aware', () => {
    expect(design.buttonVariant('primary')).toContain('bg-blue-600');
    expect(design.focusRing).toContain('focus:ring-blue-500');
    expect(design.textVariant()).toContain('text-gray-900');
    expect(design.GRADIENTS.buttons.primary).toContain('from-blue-600');
    expect(design.statusIndicatorColors.success).toBe('bg-green-500');
    expect(design.getThemeColor('primary')).toBeUndefined();
  });

  it('emits semantic classes for the outline button, theme or not', () => {
    for (const size of ['default', 'small', 'large', 'withIcon'] as const) {
      const classes = design.variants.button.outline[size]();
      expect(classes).toContain('text-foreground');
      expect(classes).toContain('border-input');
      expect(classes).toContain('focus-visible:ring-ring');
      expect(classes).not.toMatch(/\b(?:dark:)?\S*-(?:gray|blue)-\d{2,3}\b/);
    }
  });
});
