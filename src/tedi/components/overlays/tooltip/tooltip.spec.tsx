import { act, fireEvent, render, screen } from '@testing-library/react';
import { ComponentProps, createRef } from 'react';

import * as helpers from '../../../helpers';
import Tooltip, { TooltipProps } from './tooltip';

jest.mock('../../../helpers', () => ({
  ...jest.requireActual('../../../helpers'),
  useIsTouchDevice: jest.fn(),
}));

describe('Tooltip component', () => {
  const renderTooltip = (
    triggerProps: ComponentProps<typeof Tooltip.Trigger>,
    contentProps: ComponentProps<typeof Tooltip.Content>,
    tooltipProps?: Omit<TooltipProps, 'children'>
  ) => {
    return render(
      <Tooltip {...tooltipProps}>
        <Tooltip.Trigger {...triggerProps} />
        <Tooltip.Content {...contentProps} />
      </Tooltip>
    );
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (helpers.useIsTouchDevice as jest.Mock).mockReturnValue(false);
  });

  it('renders correct Trigger children', async () => {
    renderTooltip({ children: <span>Trigger content</span> }, { children: 'Tooltip content' });

    const trigger = screen.getByText('Trigger content');
    expect(trigger.tagName).toBe('SPAN');
    expect(trigger).toHaveAttribute('tabIndex', '0');
  });

  it('preserves a consumer ref on the trigger child (merged, not clobbered by the props spread)', () => {
    // Regression for #779: the merged floating-ui + consumer ref must be applied
    // after `...children.props`, so a trigger child that carries its own ref still
    // receives the DOM node (and floating-ui keeps its reference).
    const ref = createRef<HTMLButtonElement>();
    render(
      <Tooltip>
        <Tooltip.Trigger>
          <button type="button" ref={ref}>
            Open
          </button>
        </Tooltip.Trigger>
        <Tooltip.Content>Tip</Tooltip.Content>
      </Tooltip>
    );

    expect(ref.current).toBe(screen.getByRole('button', { name: 'Open' }));
  });

  it('shows tooltip content on hover', async () => {
    renderTooltip({ children: 'Trigger content' }, { children: 'Tooltip content' });

    const trigger = screen.getByText('Trigger content');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    fireEvent.mouseEnter(trigger);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Tooltip content');

    fireEvent.mouseLeave(trigger);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('shows tooltip content on click', () => {
    renderTooltip({ children: 'Trigger content' }, { children: 'Tooltip content' }, { openWith: 'click' });

    const trigger = screen.getByText('Trigger content');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(trigger).toHaveClass('tedi-overlay__trigger--click');

    fireEvent.mouseEnter(trigger);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Tooltip content');

    fireEvent.click(trigger);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('defers to the touch-aware default on touch devices: opens via tap, not stuck via focus (mobile regression)', () => {
    (helpers.useIsTouchDevice as jest.Mock).mockReturnValue(true);

    renderTooltip({ children: 'Trigger content' }, { children: 'Tooltip content' });

    const trigger = screen.getByText('Trigger content');
    expect(trigger).toHaveClass('tedi-overlay__trigger--click');

    // A tap focuses the trigger natively; in click mode this must not open the tooltip on its own,
    // otherwise there is no reliable way to close it again on a touch device (no real blur/hover-out).
    fireEvent.focus(trigger);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Tooltip content');

    // Click mode dismisses on 'mousedown' (see overlay.tsx's outsidePressEvent).
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('clones element children with correct props', () => {
    renderTooltip({ children: <button className="custom-class">Click me</button> }, { children: 'Tooltip content' });

    const button = screen.getByText('Click me');
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveClass('custom-class');
    expect(button).toHaveAttribute('tabIndex', '0');
  });

  it('passes through additional props on element children', () => {
    renderTooltip(
      {
        children: (
          <button aria-label="test button" data-testid="test-button">
            Tooltip trigger
          </button>
        ),
      },
      { children: 'Tooltip content' }
    );

    const button = screen.getByTestId('test-button');
    expect(button).toHaveAttribute('aria-label', 'test button');
  });

  it('describes the trigger with the tooltip text before it is ever opened', () => {
    renderTooltip({ children: 'Trigger content' }, { children: 'Tooltip content' });

    const trigger = screen.getByText('Trigger content');

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(trigger).toHaveAccessibleDescription('Tooltip content');
  });

  it('keeps one hidden description, which is no stop in the reading order', () => {
    renderTooltip({ children: 'Trigger content' }, { children: 'Tooltip content' });

    const trigger = screen.getByText('Trigger content');
    const description = document.getElementById(trigger.getAttribute('aria-describedby') ?? '');

    expect(description).toHaveAttribute('hidden');
    expect(description).toHaveTextContent('Tooltip content');
    expect(screen.getAllByText('Tooltip content')).toHaveLength(1);

    fireEvent.mouseEnter(trigger);

    expect(screen.getByRole('tooltip')).toHaveTextContent('Tooltip content');
    expect(document.getElementById(trigger.getAttribute('aria-describedby') ?? '')).toBe(description);
    expect(trigger).toHaveAccessibleDescription('Tooltip content');
  });

  it('adds no description for a trigger without content, and drops it when the content goes', () => {
    const { rerender } = render(
      <Tooltip>
        <Tooltip.Trigger>
          <button>Trigger content</button>
        </Tooltip.Trigger>
      </Tooltip>
    );
    const trigger = screen.getByRole('button', { name: 'Trigger content' });

    expect(trigger).not.toHaveAttribute('aria-describedby');

    rerender(
      <Tooltip>
        <Tooltip.Trigger>
          <button>Trigger content</button>
        </Tooltip.Trigger>
        <Tooltip.Content>Tooltip content</Tooltip.Content>
      </Tooltip>
    );
    expect(trigger).toHaveAccessibleDescription('Tooltip content');

    rerender(
      <Tooltip>
        <Tooltip.Trigger>
          <button>Trigger content</button>
        </Tooltip.Trigger>
      </Tooltip>
    );
    expect(trigger).not.toHaveAttribute('aria-describedby');
  });

  it('renders no hidden copy for a visual-only tooltip', () => {
    render(
      <Tooltip ariaHidden>
        <Tooltip.Trigger>
          <button>Trigger content</button>
        </Tooltip.Trigger>
        <Tooltip.Content>Tooltip content</Tooltip.Content>
      </Tooltip>
    );

    expect(screen.queryByText('Tooltip content')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Trigger content' })).not.toHaveAttribute('aria-describedby');
  });

  it('keeps a description the trigger already has', () => {
    render(
      <>
        <span id="own">Own description</span>
        <Tooltip>
          <Tooltip.Trigger>
            <button aria-describedby="own">Trigger content</button>
          </Tooltip.Trigger>
          <Tooltip.Content>Tooltip content</Tooltip.Content>
        </Tooltip>
      </>
    );

    expect(screen.getByRole('button', { name: 'Trigger content' })).toHaveAccessibleDescription(
      'Own description Tooltip content'
    );
  });

  it('is visual-only when ariaHidden: no aria-describedby on the trigger, content is aria-hidden', () => {
    renderTooltip({ children: 'Trigger content' }, { children: 'Tooltip content' }, { ariaHidden: true });

    const trigger = screen.getByText('Trigger content');
    fireEvent.mouseEnter(trigger);

    const content = screen.getByText('Tooltip content');
    expect(content).toBeInTheDocument();
    expect(trigger).not.toHaveAttribute('aria-describedby');
    expect(content.closest('[data-testid="overlay-content"]')).toHaveAttribute('aria-hidden', 'true');
  });

  describe('delay prop', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('shows the tooltip on hover only after the delay has passed', () => {
      renderTooltip({ children: 'Trigger content' }, { children: 'Tooltip content' }, { delay: 200 });

      fireEvent.mouseEnter(screen.getByText('Trigger content'));
      act(() => jest.advanceTimersByTime(199));
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

      act(() => jest.advanceTimersByTime(1));
      expect(screen.getByRole('tooltip')).toHaveTextContent('Tooltip content');
    });
  });
});
