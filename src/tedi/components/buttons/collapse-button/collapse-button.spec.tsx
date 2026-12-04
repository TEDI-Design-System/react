import { render, screen } from '@testing-library/react';

import { CollapseButton, CollapseButtonSize } from './collapse-button';

import '@testing-library/jest-dom';

const iconOf = (button: HTMLElement): HTMLElement => button.querySelector('[data-name="icon"]') as HTMLElement;
const iconName = (): string | null | undefined => iconOf(screen.getByRole('button')).textContent;

describe('CollapseButton', () => {
  describe('icon size', () => {
    it.each<[CollapseButtonSize, number]>([
      ['default', 24],
      ['small', 24],
    ])('keeps the icon-only arrow at 24px in size %s', (size, iconSize) => {
      render(<CollapseButton hideText size={size} aria-label="Näita" />);

      expect(iconOf(screen.getByRole('button'))).toHaveClass(`tedi-icon--size-${iconSize}`);
    });

    it.each<[CollapseButtonSize, number]>([
      ['default', 18],
      ['small', 16],
    ])('sizes the arrow next to the text by the button size (%s: %ipx)', (size, iconSize) => {
      render(<CollapseButton size={size} />);

      expect(iconOf(screen.getByRole('button'))).toHaveClass(`tedi-icon--size-${iconSize}`);
    });

    it('draws the secondary arrow at 24px', () => {
      render(<CollapseButton hideText arrowType="secondary" aria-label="Näita" />);

      expect(iconOf(screen.getByRole('button'))).toHaveClass('tedi-icon--size-24');
    });
  });

  describe('expandDirection', () => {
    it('points the chevron down by default', () => {
      render(<CollapseButton open={false} />);
      expect(iconName()).toBe('expand_more');
    });

    it('points the chevron up when it expands upwards', () => {
      render(<CollapseButton open={false} expandDirection="up" />);
      expect(iconName()).toBe('expand_less');
    });

    it.each([
      ['icon with text', {}],
      ['icon only', { hideText: true }],
      ['secondary icon only', { hideText: true, arrowType: 'secondary' as const }],
    ])('uses the direction in the %s layout', (_, props) => {
      render(<CollapseButton open={false} expandDirection="up" {...props} />);
      expect(iconName()).toBe('expand_less');
    });

    it('flips the chevron with the open class, so an upward button points down when open', () => {
      const { rerender } = render(<CollapseButton open={false} expandDirection="up" />);
      expect(screen.getByRole('button').className).not.toMatch(/--open/);

      rerender(<CollapseButton open expandDirection="up" />);
      expect(screen.getByRole('button').className).toMatch(/--open/);
      expect(iconName()).toBe('expand_less');
    });
  });
});
