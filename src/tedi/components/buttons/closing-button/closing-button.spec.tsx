import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';

import Tooltip from '../../overlays/tooltip/tooltip';
import { ClosingButton } from './closing-button';

jest.mock('../../../providers/label-provider', () => ({
  useLabels: () => ({
    getLabel: jest.fn().mockReturnValue('Close'),
  }),
}));

describe('ClosingButton component', () => {
  it('renders the ClosingButton with default props', () => {
    render(<ClosingButton />);

    const button = screen.getByRole('button', { name: /close/i });
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass('tedi-closing-button tedi-closing-button--default tedi-closing-button--color-primary');

    const icon = button.querySelector('span[data-name="icon"]');
    expect(icon).toBeInTheDocument();
    expect(icon).toHaveClass('tedi-icon--size-24');
  });

  it('renders with the correct small size class and icon size', () => {
    render(<ClosingButton size="small" />);

    const button = screen.getByRole('button', { name: /close/i });
    expect(button).toHaveClass('tedi-closing-button tedi-closing-button--small tedi-closing-button--color-primary');
    render(
      <ClosingButton
        onClick={() => {
          console.log('Button pressed');
        }}
      />
    );

    expect(button).toBeInTheDocument();
    expect(button).toHaveClass('tedi-closing-button');
    expect(button).toHaveClass('tedi-closing-button--small');

    const icon = button.querySelector('span[data-name="icon"]');
    expect(icon).toHaveClass('tedi-icon--size-24');
  });

  it('forces small size when iconSize is 18', () => {
    render(<ClosingButton iconSize={18} />);

    const button = screen.getByRole('button', { name: /close/i });
    expect(button).toHaveClass('tedi-closing-button--small');

    const icon = button.querySelector('span[data-name="icon"]');
    expect(icon).toBeInTheDocument();
    expect(icon).toHaveClass('tedi-icon--size-18');
  });

  it('applies custom class names', () => {
    render(<ClosingButton className="custom-class" />);

    const button = screen.getByRole('button', { name: /close/i });
    expect(button).toHaveClass(
      'tedi-closing-button tedi-closing-button--default tedi-closing-button--color-primary custom-class'
    );
    const customButton = screen.getByRole('button', { name: /Close/i });
    expect(customButton).toHaveClass('tedi-closing-button');
    expect(customButton).toHaveClass('tedi-closing-button--default');
    expect(customButton).toHaveClass('custom-class');
  });

  it('triggers onClick handler when clicked', () => {
    const onClickMock = jest.fn();
    render(<ClosingButton onClick={onClickMock} />);

    const button = screen.getByRole('button', { name: /close/i });
    fireEvent.click(button);
    expect(onClickMock).toHaveBeenCalledTimes(1);
  });

  it('uses the translated label without a native title', () => {
    render(<ClosingButton />);

    const button = screen.getByRole('button', { name: 'Close' });
    expect(button).toHaveAttribute('aria-label', 'Close');
    expect(button).not.toHaveAttribute('title');
  });

  it('keeps a legacy title as the accessible name', () => {
    render(<ClosingButton title="Custom Close" />);

    const button = screen.getByRole('button', { name: 'Custom Close' });
    expect(button).toHaveAttribute('aria-label', 'Custom Close');
    expect(button).not.toHaveAttribute('title');
  });

  it('prefers a consumer aria-label over a legacy title', () => {
    render(<ClosingButton aria-label="Remove" title="Custom Close" />);

    const button = screen.getByRole('button', { name: 'Remove' });
    expect(button).not.toHaveAttribute('title');
    expect(button).not.toHaveAccessibleDescription();
  });

  it('keeps the translated name as a fallback without describing a labelled button', () => {
    render(
      <>
        <span id="tag-1">Tallinn</span>
        <ClosingButton aria-labelledby="tag-1" />
      </>
    );

    const button = screen.getByRole('button', { name: 'Tallinn' });
    expect(button).toHaveAttribute('aria-label', 'Close');
    expect(button).not.toHaveAccessibleDescription();
  });

  it('opens a visual-only tooltip on keyboard focus without repeating the name', async () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Tooltip ariaHidden openWith="hover">
        <Tooltip.Trigger>
          <ClosingButton ref={ref} />
        </Tooltip.Trigger>
        <Tooltip.Content>Close</Tooltip.Content>
      </Tooltip>
    );

    await userEvent.tab();
    const button = screen.getByRole('button', { name: 'Close' });
    expect(ref.current).toBe(button);
    expect(button).toHaveFocus();
    expect(await screen.findByText('Close')).toBeVisible();
    expect(button).not.toHaveAccessibleDescription();
  });

  it('keeps a consumer aria-describedby as the description', () => {
    render(
      <>
        <span id="alert-title">Saved</span>
        <ClosingButton aria-describedby="alert-title" />
      </>
    );

    expect(screen.getByRole('button', { name: 'Close' })).toHaveAccessibleDescription('Saved');
  });

  it('applies the correct color classes', () => {
    const colors: Array<'primary' | 'brand' | 'white'> = ['primary', 'brand', 'white'];

    colors.forEach((color) => {
      const { container } = render(<ClosingButton color={color} />);
      const button = container.querySelector('button[data-name="closing-button"]');
      expect(button).toHaveClass(`tedi-closing-button--color-${color}`);
    });
  });
});
