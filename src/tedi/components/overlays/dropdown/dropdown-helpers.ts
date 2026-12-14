export const resolveDropdownWidth = (
  width: 'auto' | 'trigger' | 'full' | number | string,
  containerWidth?: number
): string | number | undefined => {
  if (width === 'full') return containerWidth;
  // `trigger` is set by the size middleware, as it follows the trigger's measured width.
  if (width === 'trigger' || width === 'auto') return undefined;
  if (typeof width === 'number') return `${width}px`;
  return width;
};

/** Used when the gutter token can't be read (no styles, e.g. in tests). */
export const DEFAULT_DROPDOWN_GUTTER = 4;

/** Converts a computed `px` or `rem` length to px; `null` for anything else. */
const lengthToPx = (value: string, doc: Document): number | null => {
  const length = value.trim();
  const n = parseFloat(length);
  if (Number.isNaN(n)) return null;
  if (n === 0 || length.endsWith('px')) return n;
  if (length.endsWith('rem')) {
    const root = doc.defaultView?.getComputedStyle(doc.documentElement);
    return n * (parseFloat(root?.fontSize ?? '') || 16);
  }
  return null;
};

/** The gap between the trigger and the panel in px, read from the panel's gutter token. */
export const getDropdownGutter = (panel: Element): number => {
  const view = panel.ownerDocument.defaultView;
  if (!view) return DEFAULT_DROPDOWN_GUTTER;
  const value = view.getComputedStyle(panel).getPropertyValue('--_tedi-dropdown-gutter');
  return lengthToPx(value, panel.ownerDocument) ?? DEFAULT_DROPDOWN_GUTTER;
};
