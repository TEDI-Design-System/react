import { DEFAULT_DROPDOWN_GUTTER, getDropdownGutter, resolveDropdownWidth } from './dropdown-helpers';

describe('resolveDropdownWidth', () => {
  it.each([
    ['full', 640],
    ['trigger', undefined],
    ['auto', undefined],
    [240, '240px'],
    ['15rem', '15rem'],
  ] as const)('resolves %p to %p', (width, expected) => {
    expect(resolveDropdownWidth(width, 640)).toBe(expected);
  });
});

describe('getDropdownGutter', () => {
  let panel: HTMLElement;

  beforeEach(() => {
    panel = document.body.appendChild(document.createElement('div'));
  });

  afterEach(() => panel.remove());

  it.each([
    ['0.5rem', 8],
    ['6px', 6],
    ['0', 0],
  ])('converts %p to px', (value, px) => {
    panel.style.setProperty('--_tedi-dropdown-gutter', value);

    expect(getDropdownGutter(panel)).toBe(px);
  });

  it.each([[''], ['var(--tedi-dimensions-03)'], ['1em']])('falls back to the default for %p', (value) => {
    panel.style.setProperty('--_tedi-dropdown-gutter', value);

    expect(getDropdownGutter(panel)).toBe(DEFAULT_DROPDOWN_GUTTER);
  });

  it('assumes 16px per rem when the root font size cannot be read', () => {
    panel.style.setProperty('--_tedi-dropdown-gutter', '0.25rem');
    const getComputedStyle = window.getComputedStyle.bind(window);
    const spy = jest
      .spyOn(window, 'getComputedStyle')
      .mockImplementation((element) =>
        element === document.documentElement ? ({} as CSSStyleDeclaration) : getComputedStyle(element)
      );

    expect(getDropdownGutter(panel)).toBe(4);
    spy.mockRestore();
  });

  it('falls back to the default outside a window', () => {
    const detached = document.implementation.createHTMLDocument('').createElement('div');

    expect(getDropdownGutter(detached)).toBe(DEFAULT_DROPDOWN_GUTTER);
  });
});
