/* eslint-disable react/display-name */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { PropsWithChildren } from 'react';

import { TableOfContents } from '../../table-of-contents';

import '@testing-library/jest-dom';

jest.mock('../../../../misc/affix/affix', () => ({
  Affix: ({ children }: PropsWithChildren) => <>{children}</>,
}));

jest.mock('../../../../../providers/label-provider', () => ({
  useLabels: () => ({
    getLabel: (key: string) =>
      ({
        'table-of-contents.title': 'Table of contents',
        open: 'Open',
        close: 'Close',
      }[key] ?? key),
  }),
}));

jest.mock('../../../../overlays/modal', () => {
  const Modal = ({ open, children }: PropsWithChildren<{ open?: boolean }>) =>
    open ? <div role="dialog">{children}</div> : null;
  Modal.Content = ({ children }: PropsWithChildren) => <div>{children}</div>;
  Modal.Header = ({ children }: PropsWithChildren) => <div>{children}</div>;
  Modal.Body = ({ children }: PropsWithChildren) => <div>{children}</div>;
  return { Modal };
});

const Tree = (): JSX.Element => (
  <TableOfContents.Collapsible heading="Sisukord" activeId="methods">
    <TableOfContents.Item id="intro">
      <a href="#intro">Sissejuhatus</a>
    </TableOfContents.Item>
    <TableOfContents.Item id="methods">
      <a href="#methods">Meetodid</a>
      <TableOfContents.Item id="methods-1">
        <a href="#methods-1">Andmete kogumine</a>
      </TableOfContents.Item>
    </TableOfContents.Item>
    <TableOfContents.Item id="results">
      <a href="#results">Tulemused</a>
    </TableOfContents.Item>
  </TableOfContents.Collapsible>
);

describe('TableOfContents.Collapsible', () => {
  it('renders the bottom bar with the heading and a closed trigger', () => {
    render(<Tree />);
    expect(screen.getByText('Sisukord')).toBeInTheDocument();
    const trigger = screen.getByRole('button', { name: 'Open' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('hides the bar while the sheet is open', async () => {
    const { container } = render(<Tree />);
    const bar = container.querySelector('.tedi-table-of-contents__bar') as HTMLElement;
    expect(bar).not.toHaveClass('tedi-table-of-contents__bar--covered');

    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(bar).toHaveClass('tedi-table-of-contents__bar--covered');

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(bar).not.toHaveClass('tedi-table-of-contents__bar--covered'));
  });

  it('opens the sheet, listing the items and auto-expanding the active branch', () => {
    render(<Tree />);
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('link', { name: 'Sissejuhatus' })).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'Andmete kogumine' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it('closes the sheet from the sheet header', async () => {
    render(<Tree />);
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('closes the sheet when a list link is activated', async () => {
    render(<Tree />);
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('link', { name: 'Sissejuhatus' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('opens the list in a sheet labelled by the heading', () => {
    render(<Tree />);
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('dialog', { name: 'Sisukord' })).toBeInTheDocument();
  });

  it('points both chevrons up, as the list opens upwards', () => {
    render(<Tree />);
    const iconName = (button: HTMLElement) => button.querySelector('[data-name="icon"]')?.textContent;

    expect(iconName(screen.getByRole('button', { name: 'Open' }))).toBe('expand_less');
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(iconName(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }))).toBe('expand_less');
  });

  it('closes the sheet when Escape is pressed', async () => {
    render(<Tree />);
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('returns focus to the bar button when it was focused on open', async () => {
    render(<Tree />);
    const trigger = screen.getByRole('button', { name: 'Open' });
    trigger.focus();
    fireEvent.click(trigger);
    await waitFor(() => expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement));

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });

  it('returns focus to the bar button when nothing was focused on open', async () => {
    render(<Tree />);
    const trigger = screen.getByRole('button', { name: 'Open' });
    // A tap in Safari opens the sheet without focusing the button.
    (document.activeElement as HTMLElement | null)?.blur();
    fireEvent.click(trigger);
    await waitFor(() => expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement));

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });

  describe('bar gestures', () => {
    const capture: { target?: Element } = {};
    let listHeight: number;
    let barBottom: number;

    class PointerEventPolyfill extends MouseEvent {
      pointerId: number;
      pointerType: string;
      isPrimary: boolean;
      constructor(type: string, params: PointerEventInit = {}) {
        super(type, params);
        this.pointerId = params.pointerId ?? 0;
        this.pointerType = params.pointerType ?? '';
        this.isPrimary = params.isPrimary ?? false;
      }
    }

    beforeAll(() => {
      window.PointerEvent ??= PointerEventPolyfill as unknown as typeof PointerEvent;
      // jsdom has no pointer capture.
      HTMLElement.prototype.setPointerCapture ??= () => undefined;
      HTMLElement.prototype.hasPointerCapture ??= () => false;
      HTMLElement.prototype.releasePointerCapture ??= () => undefined;
    });

    beforeEach(() => {
      capture.target = undefined;
      listHeight = 312;
      barBottom = 800;
      // jsdom does not lay out the overlay, bar or list.
      const rect = HTMLElement.prototype.getBoundingClientRect;
      jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const bounds = rect.call(this);
        if (this.matches('.tedi-sheet__overlay')) return { ...bounds, right: 390, bottom: 800 };
        if (this.matches('.tedi-table-of-contents__bar')) return { ...bounds, left: 12, right: 378, bottom: barBottom };
        if (this.matches('.tedi-table-of-contents__sheet')) return { ...bounds, height: listHeight };
        return bounds;
      });
      jest.spyOn(HTMLElement.prototype, 'setPointerCapture').mockImplementation(function (this: HTMLElement) {
        capture.target = this;
      });
      jest.spyOn(HTMLElement.prototype, 'hasPointerCapture').mockImplementation(function (this: HTMLElement) {
        return capture.target === this;
      });
      jest.spyOn(HTMLElement.prototype, 'releasePointerCapture').mockImplementation(() => {
        capture.target = undefined;
      });
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    const getBar = (container: HTMLElement) => container.querySelector('.tedi-table-of-contents__bar') as HTMLElement;
    const getPanel = () => document.querySelector('.tedi-table-of-contents__panel') as HTMLElement;
    const trigger = () => screen.getByRole('button', { name: /Open|Close/ });

    // Captured moves go to the capturing element, as in a browser.
    function pointer(type: string, target: Element, up = 0, x = 0) {
      fireEvent(
        capture.target ?? target,
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: 1,
          pointerType: 'touch',
          isPrimary: true,
          button: 0,
          clientY: 500 - up,
          clientX: x,
        })
      );
    }

    it('transfers capture to the panel and stays open past 40px', () => {
      const { container } = render(<Tree />);
      const bar = getBar(container);
      pointer('pointerdown', bar);
      expect(capture.target).toBe(bar);

      pointer('pointermove', bar, 156);
      expect(getPanel().style.getPropertyValue('--tedi-table-of-contents-row')).toBe('0.5fr');
      expect(capture.target).toBe(getPanel());

      // The bar loses capture to the panel; that does not end the swipe.
      fireEvent(bar, new PointerEvent('lostpointercapture', { bubbles: true, pointerId: 1, clientY: 344 }));
      expect(getPanel()).toHaveAttribute('data-swiping');

      pointer('pointermove', bar, 41);
      pointer('pointerup', bar, 41);
      expect(capture.target).toBeUndefined();
      expect(getPanel()).not.toHaveAttribute('data-swiping');
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    });

    it.each([
      ['short swipe', 40, 'pointerup', 40],
      ['reversal', 90, 'pointerup', 10],
      ['cancellation', 90, 'pointercancel', 90],
      ['lost capture', 90, 'lostpointercapture', 90],
    ] as const)('closes on %s', async (_, distance, end, release) => {
      const { container } = render(<Tree />);
      const bar = getBar(container);
      pointer('pointerdown', bar);
      pointer('pointermove', bar, distance);
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      pointer('pointermove', bar, release);
      pointer(end, bar, release);
      expect(capture.target).toBeUndefined();
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it.each([
      [10, 70],
      [-50, 0],
    ])('ignores an off-axis or downward gesture (%i, %i)', (up, x) => {
      const { container } = render(<Tree />);
      const bar = getBar(container);
      pointer('pointerdown', bar);
      pointer('pointermove', bar, up, x);
      expect(capture.target).toBeUndefined();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('leaves the trigger to handle its own click', () => {
      render(<Tree />);
      pointer('pointerdown', trigger());
      expect(capture.target).toBeUndefined();

      fireEvent.click(trigger());
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('releases capture and stops listening on unmount', () => {
      const { container, unmount } = render(<Tree />);
      const bar = getBar(container);
      pointer('pointerdown', bar);
      unmount();
      expect(capture.target).toBeUndefined();

      bar.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientY: 300 }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('refreshes the inline offsets and drag limit before a downward drag', () => {
      barBottom = 728;
      render(
        <TableOfContents.Collapsible heading="Sisukord" sticky={false}>
          <TableOfContents.Item id="intro">
            <a href="#intro">Sissejuhatus</a>
          </TableOfContents.Item>
        </TableOfContents.Collapsible>
      );
      fireEvent.click(trigger());
      const panel = getPanel();
      expect(panel.style.getPropertyValue('--tedi-table-of-contents-bar-left')).toBe('12px');
      expect(panel.style.getPropertyValue('--tedi-table-of-contents-bar-right')).toBe('12px');
      expect(panel.style.getPropertyValue('--tedi-table-of-contents-bar-bottom')).toBe('72px');
      expect(panel.style.getPropertyValue('--tedi-table-of-contents-travel')).toBe('240px');

      listHeight = 246;
      pointer('pointerdown', panel.querySelector('.tedi-sheet__header') as HTMLElement);
      expect(panel.style.getPropertyValue('--tedi-table-of-contents-travel')).toBe('174px');
    });

    it('opens on release when the inline bar is above the expanded header', () => {
      barBottom = 440;
      const { container } = render(
        <TableOfContents.Collapsible heading="Sisukord" sticky={false}>
          <TableOfContents.Item id="intro">
            <a href="#intro">Sissejuhatus</a>
          </TableOfContents.Item>
        </TableOfContents.Collapsible>
      );
      const bar = getBar(container);
      pointer('pointerdown', bar);
      pointer('pointermove', bar, 90);
      expect(getPanel().style.getPropertyValue('--tedi-table-of-contents-travel')).toBe('0px');
      expect(getPanel().style.getPropertyValue('--tedi-table-of-contents-row')).toBe('0fr');

      pointer('pointerup', bar, 90);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    });
  });

  it('falls back to the localised title when no heading is provided', () => {
    render(
      <TableOfContents.Collapsible>
        <TableOfContents.Item id="x">
          <a href="#x">X</a>
        </TableOfContents.Item>
      </TableOfContents.Collapsible>
    );
    expect(screen.getByText('Table of contents')).toBeInTheDocument();
  });

  it('names the sheet navigation with the heading when no ariaLabel is set', () => {
    render(<Tree />);
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('navigation', { name: 'Sisukord' })).toBeInTheDocument();
  });

  it('falls back to the localised title for the nav landmark when heading is an empty string', () => {
    render(
      <TableOfContents.Collapsible heading="" activeId="x">
        <TableOfContents.Item id="x">
          <a href="#x">X</a>
        </TableOfContents.Item>
      </TableOfContents.Collapsible>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('navigation', { name: 'Table of contents' })).toBeInTheDocument();
  });

  it('names the sheet navigation with ariaLabel, taking precedence over the heading', () => {
    render(
      <TableOfContents.Collapsible heading="Sisukord" ariaLabel="Section navigation">
        <TableOfContents.Item id="x">
          <a href="#x">X</a>
        </TableOfContents.Item>
      </TableOfContents.Collapsible>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('navigation', { name: 'Section navigation' })).toBeInTheDocument();
    expect(within(dialog).queryByRole('navigation', { name: 'Sisukord' })).not.toBeInTheDocument();
  });

  describe('hideOnScroll', () => {
    const originalRaf = window.requestAnimationFrame;
    const originalCaf = window.cancelAnimationFrame;

    const setScrollY = (value: number) => Object.defineProperty(window, 'scrollY', { configurable: true, value });

    beforeEach(() => {
      // Run the rAF callback synchronously so a dispatched scroll updates state within the same act().
      // Return 0 so the component's `frame` throttle flag ends up falsy after each synchronous run
      // (a real id would re-block the next scroll, since our stub runs the callback before returning).
      window.requestAnimationFrame = ((cb: FrameRequestCallback) => {
        cb(0);
        return 0;
      }) as typeof window.requestAnimationFrame;
      window.cancelAnimationFrame = (() => undefined) as typeof window.cancelAnimationFrame;
      setScrollY(0);
    });

    afterEach(() => {
      window.requestAnimationFrame = originalRaf;
      window.cancelAnimationFrame = originalCaf;
      setScrollY(0);
    });

    const HideTree = ({ hideOnScroll = true, sticky }: { hideOnScroll?: boolean; sticky?: boolean }) => (
      <TableOfContents.Collapsible heading="Sisukord" hideOnScroll={hideOnScroll} sticky={sticky}>
        <TableOfContents.Item id="intro">
          <a href="#intro">Sissejuhatus</a>
        </TableOfContents.Item>
      </TableOfContents.Collapsible>
    );

    it('hides the pinned bar on scroll down and reveals it on scroll up', () => {
      const { container } = render(<HideTree />);
      const bar = container.querySelector('.tedi-table-of-contents__bar') as HTMLElement;
      expect(bar).not.toHaveClass('tedi-table-of-contents__bar--hidden');

      setScrollY(100);
      fireEvent.scroll(window);
      expect(bar).toHaveClass('tedi-table-of-contents__bar--hidden');

      setScrollY(40);
      fireEvent.scroll(window);
      expect(bar).not.toHaveClass('tedi-table-of-contents__bar--hidden');
    });

    it('ignores sub-threshold scroll jitter', () => {
      const { container } = render(<HideTree />);
      const bar = container.querySelector('.tedi-table-of-contents__bar') as HTMLElement;

      setScrollY(3);
      fireEvent.scroll(window);
      expect(bar).not.toHaveClass('tedi-table-of-contents__bar--hidden');
    });

    it('does not hide when the bar is not sticky', () => {
      const { container } = render(<HideTree sticky={false} />);
      const bar = container.querySelector('.tedi-table-of-contents__bar') as HTMLElement;

      setScrollY(200);
      fireEvent.scroll(window);
      expect(bar).not.toHaveClass('tedi-table-of-contents__bar--hidden');
    });
  });

  describe('divided', () => {
    it('does not apply the divided modifier by default', () => {
      render(<Tree />);
      fireEvent.click(screen.getByRole('button', { name: 'Open' }));
      expect(document.querySelector('[class*="tedi-table-of-contents--divided"]')).not.toBeInTheDocument();
    });

    it('applies the divided modifier to the sheet list when divided', () => {
      render(
        <TableOfContents.Collapsible heading="Sisukord" divided>
          <TableOfContents.Item id="intro">
            <a href="#intro">Sissejuhatus</a>
          </TableOfContents.Item>
        </TableOfContents.Collapsible>
      );
      fireEvent.click(screen.getByRole('button', { name: 'Open' }));
      expect(document.querySelector('[class*="tedi-table-of-contents--divided"]')).toBeInTheDocument();
    });
  });

  describe('defaultOpen', () => {
    const TwoBranches = ({ defaultOpen }: { defaultOpen?: boolean }) => (
      <TableOfContents.Collapsible heading="Sisukord" activeId="methods" defaultOpen={defaultOpen}>
        <TableOfContents.Item id="methods">
          <a href="#methods">Meetodid</a>
          <TableOfContents.Item id="methods-1">
            <a href="#methods-1">Andmete kogumine</a>
          </TableOfContents.Item>
        </TableOfContents.Item>
        <TableOfContents.Item id="results">
          <a href="#results">Tulemused</a>
          <TableOfContents.Item id="results-1">
            <a href="#results-1">Joonised</a>
          </TableOfContents.Item>
        </TableOfContents.Item>
      </TableOfContents.Collapsible>
    );

    it('keeps every branch expanded by default', () => {
      render(<TwoBranches />);
      fireEvent.click(screen.getByRole('button', { name: 'Open' }));
      const dialog = screen.getByRole('dialog');
      expect(within(dialog).getByRole('link', { name: 'Andmete kogumine' })).toBeInTheDocument();
      expect(within(dialog).getByRole('link', { name: 'Joonised' })).toBeInTheDocument();
    });

    it('expands only the active branch when defaultOpen is false', () => {
      render(<TwoBranches defaultOpen={false} />);
      fireEvent.click(screen.getByRole('button', { name: 'Open' }));
      const dialog = screen.getByRole('dialog');
      expect(within(dialog).getByRole('link', { name: 'Andmete kogumine' })).toBeInTheDocument();
      expect(within(dialog).queryByRole('link', { name: 'Joonised' })).not.toBeInTheDocument();
    });
  });
});
