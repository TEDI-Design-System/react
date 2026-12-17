import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';

import { useBreakpointProps } from '../../../helpers';
import { StyleProvider } from '../../../providers/style-provider/style-provider';
import { Sheet } from './sheet';
import { useSheet, useSheetContext } from './sheet-context';

jest.mock('../../../providers/label-provider', () => ({
  useLabels: jest.fn(() => ({
    getLabel: jest.fn((key: string) => (key === 'close' ? 'Close' : `Mocked label: ${key}`)),
  })),
}));

jest.mock('../../../helpers', () => ({
  ...jest.requireActual('../../../helpers'),
  useBreakpointProps: jest.fn(),
}));

describe('Sheet', () => {
  beforeEach(() => {
    (useBreakpointProps as jest.Mock).mockReturnValue({
      getCurrentBreakpointProps: (props: Record<string, unknown>) => props,
    });
  });

  beforeAll(() => {
    class PointerEventPolyfill extends MouseEvent {
      pointerId: number;
      pointerType: string;
      constructor(type: string, params: PointerEventInit = {}) {
        super(type, params);
        this.pointerId = params.pointerId ?? 0;
        this.pointerType = params.pointerType ?? '';
      }
    }
    window.PointerEvent = PointerEventPolyfill as unknown as typeof PointerEvent;
    HTMLElement.prototype.setPointerCapture = jest.fn();
    HTMLElement.prototype.hasPointerCapture = jest.fn(() => true);
    HTMLElement.prototype.releasePointerCapture = jest.fn();
  });

  it('switches between open sheets without remounting their content or firing open callbacks', async () => {
    const user = userEvent.setup();
    const onToggle = jest.fn();
    render(
      <Sheet.Group>
        <Sheet defaultOpen onToggle={onToggle}>
          <Sheet.Content>
            <Sheet.Header title="Details" closeButton />
            <Sheet.Body>
              <input aria-label="Notes" />
            </Sheet.Body>
          </Sheet.Content>
        </Sheet>
        <Sheet defaultOpen defaultCollapsed onToggle={onToggle}>
          <Sheet.Content aria-label="Search">
            <Sheet.Header>Custom search header</Sheet.Header>
            <Sheet.Body>Search content</Sheet.Body>
          </Sheet.Content>
        </Sheet>
      </Sheet.Group>
    );

    const next = { name: 'Mocked label: sheet.next' };
    const previous = { name: 'Mocked label: sheet.previous' };
    expect(screen.getByRole('dialog', { name: 'Search' })).toHaveAttribute('aria-modal', 'false');
    expect(screen.getByText('Search content')).not.toBeVisible();
    expect(screen.getByText('2 / 2')).toBeVisible();
    await waitFor(() => expect(screen.getByRole('button', previous)).toHaveFocus());
    await user.tab();
    expect(screen.getByRole('button', next)).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByRole('dialog', { name: 'Details' })).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('1 / 2')).toBeVisible();
    await waitFor(() => expect(screen.getByRole('button', next)).toHaveFocus());
    const notes = screen.getByRole('textbox', { name: 'Notes' });
    await user.type(notes, 'Remember this');
    await user.click(screen.getByRole('button', previous));
    expect(screen.getByRole('dialog', { name: 'Search' })).toBeVisible();
    expect(notes).not.toBeVisible();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', next));
    expect(screen.getByRole('textbox', { name: 'Notes' })).toBe(notes);
    expect(notes).toHaveValue('Remember this');
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('activates new sheets, selects a neighbour on close, and returns focus after the last close', async () => {
    const user = userEvent.setup();
    render(
      <Sheet.Group>
        {['First', 'Second', 'Third'].map((title) => (
          <Sheet key={title} defaultCollapsed>
            <Sheet.Trigger>
              <button type="button">Open {title}</button>
            </Sheet.Trigger>
            <Sheet.Content>
              <Sheet.Header title={title} closeButton dockedCloseButton />
            </Sheet.Content>
          </Sheet>
        ))}
      </Sheet.Group>
    );

    const firstTrigger = screen.getByRole('button', { name: 'Open First' });
    await user.click(firstTrigger);
    expect(screen.getByRole('dialog', { name: 'First' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Mocked label: sheet.next' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Open Second' }));
    await user.click(screen.getByRole('button', { name: 'Open Third' }));
    await user.click(screen.getByRole('button', { name: 'Mocked label: sheet.previous' }));
    expect(screen.getByRole('dialog', { name: 'Second' })).toBeVisible();

    await user.click(within(screen.getByRole('dialog', { name: 'Second' })).getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('dialog', { name: 'Third' })).toBeVisible();
    expect(screen.getByText('2 / 2')).toBeVisible();
    await user.click(firstTrigger);
    expect(screen.getByRole('dialog', { name: 'First' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Mocked label: sheet.next' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Mocked label: sheet.next' })).toHaveFocus());
    await user.keyboard('{Escape}');
    const first = screen.getByRole('dialog', { name: 'First' });
    expect(first).toBeVisible();
    // A docked sheet closes on Escape only once focus is inside it.
    await waitFor(() => expect(first).toContainElement(document.activeElement as HTMLElement));
    await user.keyboard('{Escape}');
    // The last sheet slides out like a single sheet before it is removed.
    expect(first).toHaveAttribute('data-status', 'close');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(firstTrigger).toHaveFocus());
  });

  it('slides the only open sheet of a group in and out, and switches between sheets instantly', async () => {
    const user = userEvent.setup();
    render(
      <Sheet.Group>
        {['First', 'Second'].map((title) => (
          <Sheet key={title}>
            <Sheet.Trigger toggle={false}>
              <button type="button">Open {title}</button>
            </Sheet.Trigger>
            <Sheet.Content trapFocus={false}>
              <Sheet.Header title={title} closeButton />
            </Sheet.Content>
          </Sheet>
        ))}
      </Sheet.Group>
    );

    await user.click(screen.getByRole('button', { name: 'Open First' }));
    const first = screen.getByRole('dialog', { name: 'First' });
    expect(first).toHaveAttribute('data-status', 'initial');
    await waitFor(() => expect(first).toHaveAttribute('data-status', 'open'));

    await user.click(screen.getByRole('button', { name: 'Open Second' }));
    expect(screen.getByRole('dialog', { name: 'Second' })).toHaveAttribute('data-status', 'open');

    await user.click(within(screen.getByRole('dialog', { name: 'Second' })).getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('dialog', { name: 'First' })).toHaveAttribute('data-status', 'open');

    expect(document.body.style.overflow).toBe('hidden');
    await user.click(within(screen.getByRole('dialog', { name: 'First' })).getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('dialog', { name: 'First' })).toHaveAttribute('data-status', 'close');
    // The page stays locked until the slide-out ends.
    expect(document.body.style.overflow).toBe('hidden');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(document.body.style.overflow).toBe('');
  });

  it('hands focus to the next sheet only when it was inside the closing one', async () => {
    const user = userEvent.setup();
    const Sheets = () => {
      const [secondOpen, setSecondOpen] = useState(true);
      return (
        <Sheet.Group>
          <button type="button" onClick={() => setSecondOpen(false)}>
            Finish second
          </button>
          <Sheet defaultOpen defaultCollapsed>
            <Sheet.Content>
              <Sheet.Header title="First" closeButton dockedCloseButton />
            </Sheet.Content>
          </Sheet>
          <Sheet open={secondOpen} onToggle={setSecondOpen} defaultCollapsed>
            <Sheet.Content>
              <Sheet.Header title="Second" closeButton dockedCloseButton />
            </Sheet.Content>
          </Sheet>
        </Sheet.Group>
      );
    };
    const { unmount } = render(<Sheets />);

    // Closed from the page: focus stays on the page.
    const pageButton = screen.getByRole('button', { name: 'Finish second' });
    await user.click(pageButton);
    expect(screen.getByRole('dialog', { name: 'First' })).toBeVisible();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(pageButton).toHaveFocus();
    unmount();

    // Closed from inside: focus moves to the next sheet.
    render(
      <Sheet.Group>
        {['First', 'Second'].map((title) => (
          <Sheet key={title} defaultOpen defaultCollapsed>
            <Sheet.Content>
              <Sheet.Header title={title} closeButton dockedCloseButton />
            </Sheet.Content>
          </Sheet>
        ))}
      </Sheet.Group>
    );
    await user.click(within(screen.getByRole('dialog', { name: 'Second' })).getByRole('button', { name: 'Close' }));
    const first = screen.getByRole('dialog', { name: 'First' });
    await waitFor(() => expect(first).toContainElement(document.activeElement as HTMLElement));
  });

  it('opens on trigger click and renders body content', () => {
    render(
      <Sheet>
        <Sheet.Trigger>
          <button type="button">Open</button>
        </Sheet.Trigger>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" />
          <Sheet.Body>Body content</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    expect(screen.queryByText('Body content')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Body content')).toBeInTheDocument();
  });

  it('lets an open-only trigger select an inactive sheet and keep the active sheet open', async () => {
    const user = userEvent.setup();
    const onToggle = jest.fn();
    render(
      <Sheet.Group>
        <Sheet onToggle={onToggle} defaultCollapsed>
          <Sheet.Trigger toggle={false}>
            <button type="button">Measure</button>
          </Sheet.Trigger>
          <Sheet.Content>
            <Sheet.Header title="Measurement" />
          </Sheet.Content>
        </Sheet>
        <Sheet defaultOpen defaultCollapsed>
          <Sheet.Trigger toggle={false}>
            <button type="button">Draw</button>
          </Sheet.Trigger>
          <Sheet.Content>
            <Sheet.Header title="Drawing" />
          </Sheet.Content>
        </Sheet>
      </Sheet.Group>
    );

    const measure = screen.getByRole('button', { name: 'Measure' });
    await user.click(measure);
    expect(screen.getByRole('dialog', { name: 'Measurement' })).toBeVisible();
    await user.click(measure);
    expect(screen.getByRole('dialog', { name: 'Measurement' })).toBeVisible();
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onToggle).toHaveBeenCalledWith(true);

    await user.click(screen.getByRole('button', { name: 'Draw' }));
    expect(screen.getByRole('dialog', { name: 'Drawing' })).toBeVisible();
    expect(screen.getByText('2 / 2')).not.toBeVisible();
    expect(screen.getByText('1 / 2')).toBeVisible();
  });

  it('moves focus into the dialog when a page button expands the active docked sheet', async () => {
    const user = userEvent.setup();
    const DockedSheet = () => {
      const [collapsed, setCollapsed] = useState(true);

      return (
        <Sheet.Group>
          <Sheet defaultOpen collapsed={collapsed} onCollapsedChange={setCollapsed}>
            <Sheet.Trigger toggle={false}>
              <button type="button" onClick={() => setCollapsed(false)}>
                Measure
              </button>
            </Sheet.Trigger>
            <Sheet.Content>
              <Sheet.Header title="Measurement" closeButton />
              <Sheet.Body>Measurement options</Sheet.Body>
            </Sheet.Content>
          </Sheet>
        </Sheet.Group>
      );
    };

    render(<DockedSheet />);
    const dialog = screen.getByRole('dialog', { name: 'Measurement' });
    expect(dialog).toHaveAttribute('aria-modal', 'false');
    expect(screen.getByText('Measurement options')).not.toBeVisible();
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveFocus());

    screen.getByRole('button', { name: 'Measure' }).focus();
    await user.keyboard('{Enter}');

    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Measurement options')).toBeVisible();
    expect(dialog).toHaveFocus();
  });

  it('docks a group sheet as one row with the title first and the arrows at the end', async () => {
    const user = userEvent.setup();

    render(
      <Sheet.Group>
        {['Measurement', 'Drawing'].map((title) => (
          <Sheet key={title} defaultOpen defaultCollapsed>
            <Sheet.Content>
              <Sheet.Header title={title} collapsible closeButton endSlot={<span>Count</span>} />
              <Sheet.Body>{title} options</Sheet.Body>
            </Sheet.Content>
          </Sheet>
        ))}
      </Sheet.Group>
    );

    const dialog = screen.getByRole('dialog', { name: 'Drawing' });
    const header = within(dialog)
      .getByRole('heading', { name: 'Drawing' })
      .closest('[class*="tedi-sheet__header--docked"]');
    expect(header).not.toBeNull();
    const [title, endSlot, buttons, navigation] = Array.from(header?.children ?? []);
    expect(title).toBe(within(dialog).getByRole('heading', { name: 'Drawing' }));
    expect(endSlot).toHaveTextContent('Count');
    expect(buttons).toContainElement(within(dialog).getByRole('button', { name: 'Mocked label: sheet.expand' }));
    expect(navigation.firstElementChild).toBe(
      within(dialog).getByRole('button', { name: 'Mocked label: sheet.previous' })
    );
    expect(navigation).toHaveTextContent('2 / 2');
    expect(navigation.lastElementChild).toBe(within(dialog).getByRole('button', { name: 'Mocked label: sheet.next' }));
    // The close button waits until the sheet is expanded.
    expect(within(dialog).queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Mocked label: sheet.expand' }));

    expect(screen.getByText('Drawing options')).toBeVisible();
    expect(dialog.querySelector('[class*="tedi-sheet__header--docked"]')).toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Mocked label: sheet.collapse' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Mocked label: sheet.previous' })).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog', { name: 'Drawing' })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Measurement' })).toBeInTheDocument();
  });

  it('docks a centred group sheet with the arrows at the edges and the buttons before the next arrow', () => {
    render(
      <Sheet.Group>
        {['Measurement', 'Drawing'].map((title) => (
          <Sheet key={title} defaultOpen defaultCollapsed>
            <Sheet.Content>
              <Sheet.Header title={title} titlePosition="center" collapsible closeButton dockedCloseButton />
            </Sheet.Content>
          </Sheet>
        ))}
      </Sheet.Group>
    );

    const dialog = screen.getByRole('dialog', { name: 'Drawing' });
    const header = dialog.querySelector('[class*="tedi-sheet__header--docked-center"]');
    expect(header).not.toBeNull();
    const [start, center, end] = Array.from(header?.children ?? []);
    expect(start).toContainElement(within(dialog).getByRole('button', { name: 'Mocked label: sheet.previous' }));
    expect(center).toHaveTextContent('Drawing2 / 2');
    expect(end.lastElementChild).toBe(within(dialog).getByRole('button', { name: 'Mocked label: sheet.next' }));
    expect(end).toContainElement(within(dialog).getByRole('button', { name: 'Mocked label: sheet.expand' }));
    expect(end).toContainElement(within(dialog).getByRole('button', { name: 'Close' }));
  });

  it('closes a docked sheet on Escape only while focus is inside it', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Page button</button>
        <Sheet defaultOpen defaultCollapsed>
          <Sheet.Content trapFocus={false}>
            <Sheet.Header title="Layers" collapsible />
          </Sheet.Content>
        </Sheet>
      </>
    );

    screen.getByRole('button', { name: 'Page button' }).focus();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'Layers' })).toBeInTheDocument();

    screen.getByRole('button', { name: 'Mocked label: sheet.expand' }).focus();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('keeps focus on the collapse button when it docks or expands a grouped sheet', async () => {
    const user = userEvent.setup();

    render(
      <Sheet.Group>
        {['Measurement', 'Drawing'].map((title) => (
          <Sheet key={title} defaultOpen>
            <Sheet.Content>
              <Sheet.Header title={title} collapsible />
              <Sheet.Body>{title} options</Sheet.Body>
            </Sheet.Content>
          </Sheet>
        ))}
      </Sheet.Group>
    );

    const dialog = screen.getByRole('dialog', { name: 'Drawing' });
    await user.click(within(dialog).getByRole('button', { name: 'Mocked label: sheet.collapse' }));
    expect(dialog.querySelector('[class*="tedi-sheet__header--docked"]')).not.toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Mocked label: sheet.expand' })).toHaveFocus();

    await user.click(within(dialog).getByRole('button', { name: 'Mocked label: sheet.expand' }));
    expect(dialog.querySelector('[class*="tedi-sheet__header--docked"]')).toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Mocked label: sheet.collapse' })).toHaveFocus();
  });

  it('switches sheets instead of closing when another trigger is clicked without a backdrop', async () => {
    const user = userEvent.setup();

    render(
      <Sheet.Group>
        {['Measurement', 'Drawing'].map((title) => (
          <Sheet key={title}>
            <Sheet.Trigger>
              <button type="button">Open {title}</button>
            </Sheet.Trigger>
            <Sheet.Content showOverlay={false} trapFocus={false}>
              <Sheet.Header title={title} />
            </Sheet.Content>
          </Sheet>
        ))}
      </Sheet.Group>
    );

    await user.click(screen.getByRole('button', { name: 'Open Measurement' }));
    await user.click(screen.getByRole('button', { name: 'Open Drawing' }));
    expect(screen.getByRole('dialog', { name: 'Drawing' })).toBeVisible();
    expect(screen.getByText('2 / 2')).toBeVisible();

    await user.click(document.body);
    expect(screen.queryByRole('dialog', { name: 'Drawing' })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Measurement' })).toBeVisible();
  });

  it('toggles a sheet from a custom trigger that omits the toggle option', async () => {
    const user = userEvent.setup();
    const CustomTrigger = () => {
      const { getReferenceProps, reference } = useSheetContext();

      return (
        <button {...getReferenceProps({ ref: reference })} type="button">
          Toggle measurement
        </button>
      );
    };

    render(
      <Sheet closeOnBackdropClick={false}>
        <CustomTrigger />
        <Sheet.Content showOverlay={false} trapFocus={false} lockScroll={false}>
          <Sheet.Header title="Measurement" />
        </Sheet.Content>
      </Sheet>
    );

    const trigger = screen.getByRole('button', { name: 'Toggle measurement' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await user.click(trigger);
    expect(screen.getByRole('dialog', { name: 'Measurement' })).toBeVisible();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Measurement' })).not.toBeInTheDocument());
  });

  it('wires the header title to the dialog via aria-labelledby', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header closeButton title="Title text" />
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    const dialog = screen.getByRole('dialog');
    const labelledBy = dialog.getAttribute('aria-labelledby');
    expect(labelledBy).toBeTruthy();
    expect(document.getElementById(labelledBy as string)).toHaveTextContent('Title text');
  });

  it('keeps a Content aria-label when the header renders custom children (no built-in title)', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content aria-label="Custom labelled sheet">
          <Sheet.Header>
            <span>Fully custom header</span>
          </Sheet.Header>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    const dialog = screen.getByRole('dialog');

    expect(dialog).toHaveAttribute('aria-label', 'Custom labelled sheet');
    expect(dialog).not.toHaveAttribute('aria-labelledby');
  });

  it('keeps the Content aria-label when the header has both a title and custom children', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content aria-label="Custom labelled sheet">
          <Sheet.Header closeButton title="Ignored title">
            <span>Fully custom header</span>
          </Sheet.Header>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    const dialog = screen.getByRole('dialog');

    expect(dialog).toHaveAttribute('aria-label', 'Custom labelled sheet');
    expect(dialog).not.toHaveAttribute('aria-labelledby');
  });

  it('falls back to aria-label when no header title is set', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content aria-label="Themes">
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-label', 'Themes');
  });

  it('closes when the header close button is clicked', async () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" />
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('makes the sheet inert while it animates out', async () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" />
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    const overlay = () => document.querySelector('[class*="tedi-sheet__overlay"]');
    expect(overlay()).not.toHaveAttribute('inert');

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(overlay()).toHaveAttribute('inert'));
    await waitFor(() => expect(overlay()).not.toBeInTheDocument());
  });

  it('closes on Escape', async () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" />
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('renders the drag handle by default and hides it when showHandle is false', () => {
    const { rerender } = render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" />
        </Sheet.Content>
      </Sheet>
    );
    expect(document.querySelector('[data-name="sheet-handle"]')).toBeInTheDocument();

    rerender(
      <Sheet defaultOpen>
        <Sheet.Content showHandle={false}>
          <Sheet.Header closeButton title="Layers" />
        </Sheet.Content>
      </Sheet>
    );
    expect(document.querySelector('[data-name="sheet-handle"]')).not.toBeInTheDocument();
  });

  it('collapses the body and footer via the header toggle', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" collapsible />
          <Sheet.Body>Body content</Sheet.Body>
          <Sheet.Footer>Footer content</Sheet.Footer>
        </Sheet.Content>
      </Sheet>
    );

    expect(screen.getByText('Body content')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Mocked label: sheet.collapse' }));
    expect(screen.getByText('Body content')).not.toBeVisible();
    expect(screen.getByText('Footer content')).not.toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Mocked label: sheet.expand' }));
    expect(screen.getByText('Body content')).toBeVisible();
  });

  it('keeps body state across collapse and expand', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" collapsible />
          <Sheet.Body>
            <input aria-label="Note" />
          </Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'kept' } });
    fireEvent.click(screen.getByRole('button', { name: 'Mocked label: sheet.collapse' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mocked label: sheet.expand' }));
    expect(screen.getByLabelText('Note')).toHaveValue('kept');
  });

  it('reports the real expanded state on the collapse toggle', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" collapsible />
          <Sheet.Body>Body content</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    expect(screen.getByRole('button', { name: 'Mocked label: sheet.collapse' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Mocked label: sheet.collapse' }));
    expect(screen.getByRole('button', { name: 'Mocked label: sheet.expand' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });

  it('uses the upward chevron for the collapse toggle', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header title="Layers" collapsible />
          <Sheet.Body>Body content</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    const toggle = () => screen.getByRole('button', { name: /sheet\.(collapse|expand)/ });
    const icon = () => toggle().querySelector('[data-name="icon"]')?.textContent;

    expect(icon()).toBe('expand_less');
    fireEvent.click(toggle());
    expect(icon()).toBe('expand_less');
  });

  it('starts collapsed with defaultCollapsed and returns to it on reopen', async () => {
    render(
      <Sheet defaultCollapsed>
        <Sheet.Trigger>
          <button type="button">Open</button>
        </Sheet.Trigger>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" collapsible />
          <Sheet.Body>Body content</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByText('Body content')).not.toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Mocked label: sheet.expand' }));
    expect(screen.getByText('Body content')).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByText('Body content')).not.toBeVisible();
    // Let the open transition settle so its state update lands inside act().
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveAttribute('data-status', 'open'));
  });

  it('hides the backdrop while collapsed and shows it again when expanded', () => {
    const Controlled = () => {
      const [collapsed, setCollapsed] = useState(false);
      return (
        <Sheet defaultOpen collapsed={collapsed} onCollapsedChange={setCollapsed}>
          <Sheet.Content>
            <Sheet.Header title="Layers" collapsible />
            <Sheet.Body>Body content</Sheet.Body>
          </Sheet.Content>
        </Sheet>
      );
    };
    render(<Controlled />);
    const overlay = () => document.querySelector('[class*="tedi-sheet__overlay"]');

    expect(overlay()?.className).not.toContain('tedi-sheet__overlay--no-overlay');
    fireEvent.click(screen.getByRole('button', { name: 'Mocked label: sheet.collapse' }));
    expect(overlay()?.className).toContain('tedi-sheet__overlay--no-overlay');
    fireEvent.click(screen.getByRole('button', { name: 'Mocked label: sheet.expand' }));
    expect(overlay()?.className).not.toContain('tedi-sheet__overlay--no-overlay');
  });

  it('renders the default header variant without a close button by default', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header title="Layers" />
          <Sheet.Body>Body content</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
    expect(document.querySelector('[class*="tedi-sheet__header--default"]')).toBeInTheDocument();
    expect(document.querySelector('[class*="tedi-sheet__header--brand"]')).not.toBeInTheDocument();
  });

  it('supports controlled collapsed state', () => {
    const onCollapsedChange = jest.fn();
    const ControlledCollapse = () => {
      const [collapsed, setCollapsed] = useState(true);
      return (
        <>
          <button type="button" onClick={() => setCollapsed(false)}>
            Expand from outside
          </button>
          <Sheet
            defaultOpen
            collapsed={collapsed}
            onCollapsedChange={(next) => {
              onCollapsedChange(next);
              setCollapsed(next);
            }}
          >
            <Sheet.Content trapFocus={false}>
              <Sheet.Header closeButton title="Layers" collapsible />
              <Sheet.Body>Body content</Sheet.Body>
            </Sheet.Content>
          </Sheet>
        </>
      );
    };
    render(<ControlledCollapse />);

    expect(screen.getByText('Body content')).not.toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Expand from outside' }));
    expect(screen.getByText('Body content')).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Mocked label: sheet.collapse' }));
    expect(onCollapsedChange).toHaveBeenCalledWith(true);
    expect(screen.getByText('Body content')).not.toBeVisible();
  });

  it.each(['click', 'tab'] as const)('keeps a non-modal sheet open when focus leaves via %s', async (interaction) => {
    const user = userEvent.setup();
    const onToggle = jest.fn();
    render(
      <>
        <Sheet closeOnBackdropClick={false} onToggle={onToggle}>
          <Sheet.Trigger>
            <button type="button">Open</button>
          </Sheet.Trigger>
          <Sheet.Content trapFocus={false} showOverlay={false} lockScroll={false}>
            <Sheet.Header title="Layers" closeButton={false} />
            <Sheet.Body>
              <input aria-label="Note" />
            </Sheet.Body>
          </Sheet.Content>
        </Sheet>
        <button type="button">Confirm drawing</button>
      </>
    );

    await user.click(screen.getByRole('button', { name: 'Open' }));
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Note' })).toHaveFocus());
    const panel = screen.getByRole('dialog');
    await waitFor(() => expect(panel).toHaveAttribute('data-status', 'open'));
    onToggle.mockClear();

    const outsideButton = screen.getByRole('button', { name: 'Confirm drawing' });
    if (interaction === 'click') {
      await user.click(outsideButton);
    } else {
      await user.tab();
    }

    expect(outsideButton).toHaveFocus();
    expect(panel).toHaveAttribute('data-status', 'open');
    expect(panel).toBeVisible();
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('expands a collapsed sheet when the drag handle is pulled up', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" collapsible />
          <Sheet.Body>Body content</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Mocked label: sheet.collapse' }));
    expect(screen.getByText('Body content')).not.toBeVisible();

    const handle = document.querySelector('[data-name="sheet-handle"]') as HTMLElement;
    fireEvent.pointerDown(handle, { clientY: 500, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientY: 440, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientY: 440, pointerId: 1 });

    // Dragging the peek upward past the threshold expands it back to full height.
    expect(screen.getByText('Body content')).toBeVisible();
  });

  it('closes a collapsed sheet when the drag handle is swiped down', async () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" collapsible />
          <Sheet.Body>Body content</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Mocked label: sheet.collapse' }));
    const handle = document.querySelector('[data-name="sheet-handle"]') as HTMLElement;
    fireEvent.pointerDown(handle, { clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientY: 260, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientY: 260, pointerId: 1 });

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it.each([
    { button: 2, ctrlKey: false },
    { button: 1, ctrlKey: false },
    { button: 0, ctrlKey: true },
  ])('does not start a drag with button $button and ctrlKey $ctrlKey', (press) => {
    const onSnapPointChange = jest.fn();
    render(
      <Sheet defaultOpen>
        <Sheet.Content snapPoints={[0.4, 0.9]} onSnapPointChange={onSnapPointChange}>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    const handle = document.querySelector('[data-name="sheet-handle"]') as HTMLElement;
    const pointer = { pointerId: 1, pointerType: 'mouse' };
    fireEvent.pointerDown(handle, { ...pointer, ...press, clientY: 100 });
    fireEvent.pointerMove(handle, { ...pointer, buttons: 1, clientY: 450 });
    fireEvent.pointerUp(handle, { ...pointer, clientY: 450 });

    expect(screen.getByRole('dialog')).toHaveStyle({ height: '90dvh' });
    expect(onSnapPointChange).not.toHaveBeenCalled();
  });

  it.each([{ snapPoints: undefined }, { snapPoints: [0.4, 0.9] }])(
    'clears a missed mouse release with snapPoints $snapPoints',
    ({ snapPoints }) => {
      const onToggle = jest.fn();
      const onSnapPointChange = jest.fn();
      render(
        <Sheet defaultOpen onToggle={onToggle}>
          <Sheet.Content snapPoints={snapPoints} onSnapPointChange={onSnapPointChange}>
            <Sheet.Body>Body</Sheet.Body>
          </Sheet.Content>
        </Sheet>
      );
      const panel = screen.getByRole('dialog');
      const handle = document.querySelector('[data-name="sheet-handle"]') as HTMLElement;
      const pointer = { pointerId: 1, pointerType: 'mouse' };
      fireEvent.pointerDown(handle, { ...pointer, buttons: 1, clientY: 100 });
      fireEvent.pointerMove(handle, { ...pointer, buttons: 1, clientY: 180 });
      expect(panel.style.transition).toBe('none');

      fireEvent.pointerMove(handle, { ...pointer, buttons: 0, clientY: 450 });
      fireEvent.pointerMove(handle, { ...pointer, buttons: 0, clientY: 500 });
      fireEvent.pointerUp(handle, { ...pointer, clientY: 500 });

      expect(panel.style.transition).toBe('');
      expect(panel.style.getPropertyValue('--tedi-sheet-drag-offset')).toBe('');
      expect(panel.style.height).toBe(snapPoints ? '90dvh' : '');
      expect(onToggle).not.toHaveBeenCalled();
      expect(onSnapPointChange).not.toHaveBeenCalled();
    }
  );

  it.each(['pointerCancel', 'lostPointerCapture', 'contextMenu', 'blur'] as const)(
    'cancels a drag on %s without dismissing or changing the snap point',
    (interruption) => {
      const onToggle = jest.fn();
      const onSnapPointChange = jest.fn();
      render(
        <Sheet defaultOpen onToggle={onToggle}>
          <Sheet.Content snapPoints={[0.4, 0.9]} onSnapPointChange={onSnapPointChange}>
            <Sheet.Body>Body</Sheet.Body>
          </Sheet.Content>
        </Sheet>
      );
      const panel = screen.getByRole('dialog');
      const handle = document.querySelector('[data-name="sheet-handle"]') as HTMLElement;
      const pointer = { pointerId: 1, pointerType: 'mouse' };
      fireEvent.pointerDown(handle, { ...pointer, buttons: 1, clientY: 100 });
      fireEvent.pointerMove(handle, { ...pointer, buttons: 1, clientY: 700 });
      if (interruption === 'blur') {
        fireEvent.blur(window);
      } else {
        fireEvent[interruption](handle, { ...pointer, clientY: 700 });
      }
      fireEvent.pointerMove(handle, { ...pointer, buttons: 1, clientY: 750 });
      fireEvent.pointerUp(handle, { ...pointer, clientY: 750 });

      expect(panel).toHaveStyle({ height: '90dvh' });
      expect(panel.style.transition).toBe('');
      expect(onToggle).not.toHaveBeenCalled();
      expect(onSnapPointChange).not.toHaveBeenCalled();
    }
  );

  it.each([false, true])('clears a drag across close and reopen with keepMounted=%s', async (keepMounted) => {
    render(
      <Sheet>
        <Sheet.Trigger>
          <button type="button">Open</button>
        </Sheet.Trigger>
        <Sheet.Content keepMounted={keepMounted}>
          <Sheet.Header closeButton title="Layers" />
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    const handle = document.querySelector('[data-name="sheet-handle"]') as HTMLElement;
    const pointer = { pointerId: 1, pointerType: 'mouse', buttons: 1 };
    fireEvent.pointerDown(handle, { ...pointer, clientY: 100 });
    fireEvent.pointerMove(handle, { ...pointer, clientY: 180 });
    expect(screen.getByRole('dialog')).toHaveStyle({ '--tedi-sheet-drag-offset': '80px' });
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    const reopenedHandle = document.querySelector('[data-name="sheet-handle"]') as HTMLElement;
    fireEvent.pointerMove(reopenedHandle, { ...pointer, buttons: 0, clientY: 300 });

    expect(screen.getByRole('dialog').style.getPropertyValue('--tedi-sheet-drag-offset')).toBe('');
    expect(screen.getByRole('dialog').style.transition).toBe('');
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveAttribute('data-status', 'open'));
  });

  it.each(['collapse', 'hide handle'] as const)('clears a drag when the sheet changes to %s', (change) => {
    const renderSheet = (changed: boolean) => (
      <Sheet defaultOpen collapsed={changed && change === 'collapse'}>
        <Sheet.Content showHandle={!(changed && change === 'hide handle')}>
          <Sheet.Header closeButton title="Layers" collapsible />
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    const { rerender } = render(renderSheet(false));
    const handle = document.querySelector('[data-name="sheet-handle"]') as HTMLElement;
    const pointer = { pointerId: 1, pointerType: 'mouse', buttons: 1 };
    fireEvent.pointerDown(handle, { ...pointer, clientY: 100 });
    fireEvent.pointerMove(handle, { ...pointer, clientY: 180 });
    rerender(renderSheet(true));
    expect(screen.getByRole('dialog').style.getPropertyValue('--tedi-sheet-drag-offset')).toBe('');
    rerender(renderSheet(false));
    const restoredHandle = document.querySelector('[data-name="sheet-handle"]') as HTMLElement;
    fireEvent.pointerMove(restoredHandle, { ...pointer, clientY: 300 });
    expect(screen.getByRole('dialog').style.getPropertyValue('--tedi-sheet-drag-offset')).toBe('');
  });

  it('blocks a native drag while the sheet is dragged, and only then', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Body>Body text</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    const handle = document.querySelector('[data-name="sheet-handle"]') as HTMLElement;
    const body = screen.getByText('Body text');
    const pointer = { pointerId: 1, pointerType: 'mouse', buttons: 1 };

    // `fireEvent` returns false when a handler called `preventDefault()`.
    expect(fireEvent.dragStart(body)).toBe(true);

    fireEvent.pointerDown(handle, { ...pointer, clientY: 100 });
    expect(fireEvent.dragStart(handle)).toBe(false);

    fireEvent.pointerUp(handle, { ...pointer, clientY: 100 });
    expect(fireEvent.dragStart(body)).toBe(true);
  });

  it('keeps the active touch drag when another pointer moves or releases', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    const handle = document.querySelector('[data-name="sheet-handle"]') as HTMLElement;
    const touch = { pointerType: 'touch', buttons: 1 };
    fireEvent.pointerDown(handle, { ...touch, pointerId: 1, clientY: 100 });
    fireEvent.pointerDown(handle, { ...touch, pointerId: 2, clientY: 500 });
    fireEvent.pointerMove(handle, { ...touch, pointerId: 2, clientY: 700 });
    fireEvent.pointerUp(handle, { ...touch, pointerId: 2, clientY: 700 });
    fireEvent.lostPointerCapture(handle, { ...touch, pointerId: 2 });
    fireEvent.pointerMove(handle, { ...touch, pointerId: 1, clientY: 160 });
    expect(screen.getByRole('dialog')).toHaveStyle({ '--tedi-sheet-drag-offset': '60px' });
    fireEvent.pointerUp(handle, { ...touch, pointerId: 1, clientY: 160 });
    expect(screen.getByRole('dialog').style.getPropertyValue('--tedi-sheet-drag-offset')).toBe('');
  });

  describe('dragging from the header', () => {
    const touch = { pointerId: 1, pointerType: 'touch', buttons: 1 };
    const renderHeaderSheet = (contentProps: { showHandle?: boolean } = {}) =>
      render(
        <Sheet defaultOpen>
          <Sheet.Content {...contentProps}>
            <Sheet.Header closeButton title="Layers" endSlot={<span>3 items</span>} />
            <Sheet.Body>Body content</Sheet.Body>
          </Sheet.Content>
        </Sheet>
      );
    const swipe = (element: HTMLElement, to: { clientX?: number; clientY: number }) => {
      fireEvent.pointerDown(element, { ...touch, clientX: 0, clientY: 100 });
      fireEvent.pointerMove(element, { ...touch, clientX: 0, ...to });
      fireEvent.pointerUp(element, { ...touch, clientX: 0, ...to });
    };

    it('closes the sheet when the header title is swiped down', async () => {
      renderHeaderSheet();
      swipe(screen.getByRole('heading', { name: 'Layers' }), { clientY: 300 });

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('drags from non-interactive slot content', () => {
      renderHeaderSheet();
      const label = screen.getByText('3 items');
      fireEvent.pointerDown(label, { ...touch, clientX: 0, clientY: 100 });
      fireEvent.pointerMove(label, { ...touch, clientX: 0, clientY: 150 });

      expect(screen.getByRole('dialog')).toHaveStyle({ '--tedi-sheet-drag-offset': '50px' });
    });

    it('shows the grabbing cursor from the press until the release', () => {
      renderHeaderSheet();
      const title = screen.getByRole('heading', { name: 'Layers' });
      fireEvent.pointerDown(title, { ...touch, clientX: 0, clientY: 100 });
      expect(screen.getByRole('dialog')).toHaveClass(/tedi-sheet__panel--grabbing/);

      fireEvent.pointerUp(title, { ...touch, clientX: 0, clientY: 100 });
      expect(screen.getByRole('dialog')).not.toHaveClass(/tedi-sheet__panel--grabbing/);
    });

    it('keeps the normal cursor on a press that cannot drag', () => {
      renderHeaderSheet();
      fireEvent.pointerDown(screen.getByRole('button', { name: 'Close' }), { ...touch, clientX: 0, clientY: 100 });

      expect(screen.getByRole('dialog')).not.toHaveClass(/tedi-sheet__panel--grabbing/);
    });

    it('captures the pointer on press, so a quick flick off the header still drags', () => {
      (HTMLElement.prototype.setPointerCapture as jest.Mock).mockClear();
      renderHeaderSheet();
      fireEvent.pointerDown(screen.getByRole('heading', { name: 'Layers' }), { ...touch, clientX: 0, clientY: 100 });

      expect(HTMLElement.prototype.setPointerCapture).toHaveBeenCalledWith(1);

      // A captured pointer's events go to the panel wherever the pointer is.
      const panel = screen.getByRole('dialog');
      fireEvent.pointerMove(panel, { ...touch, clientX: 0, clientY: 150 });
      expect(panel).toHaveStyle({ '--tedi-sheet-drag-offset': '50px' });
    });

    it('treats a press that moves less than the start threshold as a tap', () => {
      renderHeaderSheet();
      const title = screen.getByRole('heading', { name: 'Layers' });
      fireEvent.pointerDown(title, { ...touch, clientX: 0, clientY: 100 });
      fireEvent.pointerMove(title, { ...touch, clientX: 0, clientY: 106 });

      expect(screen.getByRole('dialog').style.getPropertyValue('--tedi-sheet-drag-offset')).toBe('');

      fireEvent.pointerMove(title, { ...touch, clientX: 0, clientY: 140 });
      expect(screen.getByRole('dialog')).toHaveStyle({ '--tedi-sheet-drag-offset': '40px' });
    });

    it('ignores a mostly horizontal swipe', () => {
      renderHeaderSheet();
      const title = screen.getByRole('heading', { name: 'Layers' });
      swipe(title, { clientX: 200, clientY: 250 });

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      fireEvent.pointerMove(title, { ...touch, clientX: 0, clientY: 300 });
      expect(screen.getByRole('dialog').style.getPropertyValue('--tedi-sheet-drag-offset')).toBe('');
    });

    it('does not drag from the close button', () => {
      renderHeaderSheet();
      swipe(screen.getByRole('button', { name: 'Close' }), { clientY: 300 });

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByRole('dialog').style.getPropertyValue('--tedi-sheet-drag-offset')).toBe('');
    });

    it('does not drag from the body', () => {
      renderHeaderSheet();
      swipe(screen.getByText('Body content'), { clientY: 300 });

      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('does not drag from the header when the handle is hidden', () => {
      renderHeaderSheet({ showHandle: false });
      swipe(screen.getByRole('heading', { name: 'Layers' }), { clientY: 300 });

      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
  });

  it('closes via Sheet.Closer while calling the child onClick first', async () => {
    const onClick = jest.fn();
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Body>Body</Sheet.Body>
          <Sheet.Footer>
            <Sheet.Closer>
              <button type="button" onClick={onClick}>
                Cancel
              </button>
            </Sheet.Closer>
          </Sheet.Footer>
        </Sheet.Content>
      </Sheet>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('supports controlled open state', async () => {
    const ControlledSheet = () => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open
          </button>
          <Sheet open={open} onToggle={setOpen}>
            <Sheet.Content>
              <Sheet.Header closeButton title="Layers" />
              <Sheet.Body>Body content</Sheet.Body>
            </Sheet.Content>
          </Sheet>
        </>
      );
    };
    render(<ControlledSheet />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('renders startSlot content before the title and keeps the dialog named by the title', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" startSlot={<span>Start content</span>} />
        </Sheet.Content>
      </Sheet>
    );

    const start = screen.getByText('Start content');
    const title = screen.getByRole('heading', { name: 'Layers' });
    expect(start.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Layers');
  });

  it('renders extra actions between the collapse and close buttons', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header
            closeButton
            title="Layers"
            collapsible
            endSlot={<span>End content</span>}
            actions={<button type="button">Fullscreen</button>}
          />
        </Sheet.Content>
      </Sheet>
    );

    const header = screen.getByRole('heading', { name: 'Layers' }).parentElement as HTMLElement;
    const buttons = within(header)
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label') ?? button.getAttribute('title') ?? button.textContent);
    expect(buttons).toEqual(['Mocked label: sheet.collapse', 'Fullscreen', 'Close']);
    const end = screen.getByText('End content');
    const collapse = screen.getByRole('button', { name: 'Mocked label: sheet.collapse' });
    expect(end.compareDocumentPosition(collapse) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('renders endSlot content before the actions', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" endSlot={<span>End content</span>} />
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    const end = screen.getByText('End content');
    const close = screen.getByRole('button', { name: 'Close' });
    expect(end.compareDocumentPosition(close) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('centres the title only when titlePosition is center', () => {
    const { rerender } = render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" />
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    expect(document.querySelector('[class*="tedi-sheet__header--center"]')).not.toBeInTheDocument();

    rerender(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" titlePosition="center" />
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    expect(document.querySelector('[class*="tedi-sheet__header--center"]')).toBeInTheDocument();
  });

  it('renders the title as an h3 by default and at the requested headingLevel', () => {
    const { rerender } = render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" />
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    expect(screen.getByRole('heading', { name: 'Layers', level: 3 })).toBeInTheDocument();

    rerender(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" headingLevel="h2" />
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    const heading = screen.getByRole('heading', { name: 'Layers', level: 2 });
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-labelledby', heading.id);
  });

  it('removes the panel from the DOM while closed by default', () => {
    render(
      <Sheet>
        <Sheet.Content>
          <Sheet.Body>Persisted body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    expect(document.querySelector('[class*="tedi-sheet__panel"]')).not.toBeInTheDocument();
  });

  it('keeps the panel mounted (hidden, inert) while closed when keepMounted is set', () => {
    render(
      <Sheet>
        <Sheet.Content keepMounted>
          <Sheet.Body>Persisted body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const panel = document.querySelector('[class*="tedi-sheet__panel"]');
    expect(panel).toBeInTheDocument();
    expect(panel).toHaveAttribute('hidden');
    expect(panel).toHaveTextContent('Persisted body');
  });

  it('sizes a bottom sheet to the tallest snap point when snapPoints is set', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content snapPoints={[0.4, 0.9]}>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    const panel = document.querySelector<HTMLElement>('[class*="tedi-sheet__panel"]');
    expect(panel).toHaveStyle({ height: '90dvh' });
  });

  it.each([
    { defaultSnapPoint: -1, expectedHeight: '40dvh' },
    { defaultSnapPoint: 0, expectedHeight: '40dvh' },
    { defaultSnapPoint: 99, expectedHeight: '90dvh' },
  ])('clamps defaultSnapPoint $defaultSnapPoint to $expectedHeight', ({ defaultSnapPoint, expectedHeight }) => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content snapPoints={[0.4, 0.9]} defaultSnapPoint={defaultSnapPoint}>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    expect(screen.getByRole('dialog')).toHaveStyle({ height: expectedHeight });
  });

  it('retains the selected snap point across close and reopen', async () => {
    render(
      <Sheet>
        <Sheet.Trigger>
          <button type="button">Open</button>
        </Sheet.Trigger>
        <Sheet.Content snapPoints={[0.4, 0.9]} defaultSnapPoint={0}>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('dialog')).toHaveStyle({ height: '40dvh' });
    const handle = document.querySelector('[data-name="sheet-handle"]') as HTMLElement;
    const pointer = { pointerId: 1, pointerType: 'mouse' };
    fireEvent.pointerDown(handle, { ...pointer, buttons: 1, clientY: 500 });
    fireEvent.pointerMove(handle, { ...pointer, buttons: 1, clientY: 100 });
    fireEvent.pointerUp(handle, { ...pointer, clientY: 100 });
    expect(screen.getByRole('dialog')).toHaveStyle({ height: '90dvh' });

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('dialog')).toHaveStyle({ height: '90dvh' });
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveAttribute('data-status', 'open'));
  });

  it('drops the snap height while collapsed and restores it on expand', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content snapPoints={[0.4, 0.9]}>
          <Sheet.Header closeButton title="Layers" collapsible />
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    const panel = screen.getByRole('dialog');
    fireEvent.click(screen.getByRole('button', { name: 'Mocked label: sheet.collapse' }));
    expect(panel.style.height).toBe('');

    const handle = document.querySelector('[data-name="sheet-handle"]') as HTMLElement;
    fireEvent.pointerDown(handle, { clientY: 500, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientY: 440, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientY: 440, pointerId: 1 });
    expect(screen.getByText('Body')).toBeVisible();
    expect(panel).toHaveStyle({ height: '90dvh' });
  });

  it('overrides the corner radius via the radius prop', () => {
    const { rerender } = render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    // Default leaves the sheet radius to the stylesheet.
    expect(screen.getByRole('dialog').style.getPropertyValue('--tedi-sheet-radius')).toBe('');

    rerender(
      <Sheet defaultOpen>
        <Sheet.Content radius="none">
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    expect(screen.getByRole('dialog')).toHaveStyle({ '--tedi-sheet-radius': '0' });

    rerender(
      <Sheet defaultOpen>
        <Sheet.Content radius="card">
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    expect(screen.getByRole('dialog')).toHaveStyle({ '--tedi-sheet-radius': 'var(--card-radius-rounded)' });
  });

  it('applies the base radius when the breakpoint resolver reports the base breakpoint', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content radius="none" md={{ radius: 'card' }}>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    expect(screen.getByRole('dialog')).toHaveStyle({ '--tedi-sheet-radius': '0' });
  });

  it('applies the md radius when the breakpoint resolver reports md', () => {
    (useBreakpointProps as jest.Mock).mockReturnValue({
      getCurrentBreakpointProps: () => ({ radius: 'card' }),
    });

    render(
      <Sheet defaultOpen>
        <Sheet.Content radius="none" md={{ radius: 'card' }}>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    expect(screen.getByRole('dialog')).toHaveStyle({ '--tedi-sheet-radius': 'var(--card-radius-rounded)' });
  });

  it('throws when a subcomponent is rendered outside <Sheet>', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      render(
        <Sheet.Trigger>
          <button type="button">Orphan</button>
        </Sheet.Trigger>
      )
    ).toThrow('Sheet subcomponents must be rendered inside <Sheet>.');
    spy.mockRestore();
  });

  it('exposes the sheet state to descendants via useSheet', async () => {
    const CloseFromBody = () => {
      const { open, onOpenChange } = useSheet();
      return (
        <button type="button" onClick={() => onOpenChange(false)}>
          {open ? 'Close from body' : 'Closed'}
        </button>
      );
    };

    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Body>
            <CloseFromBody />
          </Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    const closeButton = screen.getByRole('button', { name: 'Close from body' });
    expect(closeButton).toBeInTheDocument();
    fireEvent.click(closeButton);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('merges an object ref supplied on the trigger child', () => {
    const TriggerWithRef = () => {
      const ref = useRef<HTMLButtonElement>(null);
      const [tag, setTag] = useState('');
      return (
        <Sheet>
          <Sheet.Trigger>
            <button type="button" ref={ref}>
              Open
            </button>
          </Sheet.Trigger>
          <Sheet.Content>
            <Sheet.Body>Body</Sheet.Body>
          </Sheet.Content>
          <button type="button" onClick={() => setTag(ref.current?.tagName ?? 'null')}>
            Probe
          </button>
          <span data-testid="probe">{tag}</span>
        </Sheet>
      );
    };
    render(<TriggerWithRef />);

    fireEvent.click(screen.getByRole('button', { name: 'Probe' }));
    expect(screen.getByTestId('probe')).toHaveTextContent('BUTTON');
  });

  it('renders a split footer with endSlot content', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Body>Body</Sheet.Body>
          <Sheet.Footer endSlot={<button type="button">Confirm</button>}>
            <button type="button">Cancel</button>
          </Sheet.Footer>
        </Sheet.Content>
      </Sheet>
    );

    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeInTheDocument();
    expect(document.querySelector('[class*="tedi-sheet__footer--split"]')).toBeInTheDocument();
    expect(document.querySelector('[class*="tedi-sheet__footer-side--end"]')).toBeInTheDocument();
  });

  it('aligns footer actions via the align prop', () => {
    const { rerender } = render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Footer align="center">
            <button type="button">Save</button>
          </Sheet.Footer>
        </Sheet.Content>
      </Sheet>
    );
    expect(document.querySelector('[class*="tedi-sheet__footer--center"]')).toBeInTheDocument();

    rerender(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Footer align="right">
            <button type="button">Save</button>
          </Sheet.Footer>
        </Sheet.Content>
      </Sheet>
    );
    expect(document.querySelector('[class*="tedi-sheet__footer--right"]')).toBeInTheDocument();
  });

  it('stretches footer actions to full width', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Footer fullWidth>
            <button type="button">Save</button>
          </Sheet.Footer>
        </Sheet.Content>
      </Sheet>
    );

    expect(document.querySelector('[class*="tedi-sheet__footer--full-width"]')).toBeInTheDocument();
  });

  it('keeps fullWidth together with endSlot content', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Footer fullWidth endSlot={<button type="button">More</button>}>
            <button type="button">Save</button>
          </Sheet.Footer>
        </Sheet.Content>
      </Sheet>
    );

    const footer = document.querySelector('[class*="tedi-sheet__footer--full-width"]');
    expect(footer).toBeInTheDocument();
    expect(footer).toHaveClass(/tedi-sheet__footer--split/);
    expect(screen.getByRole('button', { name: 'More' }).parentElement).toHaveClass(/tedi-sheet__footer-side--end/);
  });

  it('removes body padding when padding="none"', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Body padding="none">Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    expect(document.querySelector('[class*="tedi-sheet__body--no-padding"]')).toBeInTheDocument();
  });

  it('tightens the sheet padding when padding="small"', () => {
    const { rerender } = render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    expect(document.querySelector('[class*="tedi-sheet__panel--padding-small"]')).not.toBeInTheDocument();

    rerender(
      <Sheet defaultOpen>
        <Sheet.Content padding="small">
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    expect(document.querySelector('[class*="tedi-sheet__panel--padding-small"]')).toBeInTheDocument();
  });

  it('applies minHeight and maxHeight to the panel', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content minHeight="200px" maxHeight="400px">
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    expect(screen.getByRole('dialog')).toHaveStyle({ minHeight: '200px', maxHeight: '400px' });
  });

  it('snaps to the nearest snap point on drag end', () => {
    const onSnapPointChange = jest.fn();
    render(
      <Sheet defaultOpen>
        <Sheet.Content snapPoints={[0.4, 0.9]} onSnapPointChange={onSnapPointChange}>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    const handle = document.querySelector('[data-name="sheet-handle"]') as HTMLElement;
    fireEvent.pointerDown(handle, { clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientY: 450, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientY: 450, pointerId: 1 });

    expect(onSnapPointChange).toHaveBeenCalledWith(0.4);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('dismisses a snap-point sheet when dragged below the lowest snap', async () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content snapPoints={[0.4, 0.9]}>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    const handle = document.querySelector('[data-name="sheet-handle"]') as HTMLElement;
    fireEvent.pointerDown(handle, { clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientY: 700, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientY: 700, pointerId: 1 });

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
  it('drops minHeight while collapsed so the panel shrinks to its header', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content minHeight="60dvh">
          <Sheet.Header closeButton title="Layers" collapsible />
          <Sheet.Body>Body content</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    const panel = screen.getByRole('dialog');
    expect(panel.style.minHeight).toBe('60dvh');
    fireEvent.click(screen.getByRole('button', { name: 'Mocked label: sheet.collapse' }));
    expect(panel.style.minHeight).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Mocked label: sheet.expand' }));
    expect(panel.style.minHeight).toBe('60dvh');
  });

  it('renders a reopened uncontrolled sheet expanded from its first render', async () => {
    const renders: boolean[] = [];
    const Recorder = () => {
      const { open, collapsed } = useSheet();
      if (open) renders.push(collapsed);
      return null;
    };
    render(
      <Sheet>
        <Sheet.Trigger>
          <button type="button">Open</button>
        </Sheet.Trigger>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" collapsible />
          <Sheet.Body>
            <Recorder />
          </Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mocked label: sheet.collapse' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    renders.length = 0;
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    // Every render of the reopened sheet sees the reset state - no stale collapsed frame first.
    expect(renders.length).toBeGreaterThan(0);
    expect(renders).not.toContain(true);
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveAttribute('data-status', 'open'));
  });

  it('gives the title a stable id from the first render and names the dialog with it', () => {
    // Records every change to an `id` attribute along with its previous value.
    const observer = new MutationObserver(() => undefined);
    observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ['id'],
      attributeOldValue: true,
    });

    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header closeButton title="Layers" />
        </Sheet.Content>
      </Sheet>
    );
    const idChanges = observer.takeRecords().filter((record) => (record.target as Element).tagName === 'H6');
    observer.disconnect();

    const heading = screen.getByRole('heading', { name: 'Layers' });
    expect(heading.id).not.toBe('');
    // The heading is inserted with its final id - it never starts out empty and gets patched later.
    expect(idChanges).toHaveLength(0);
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-labelledby', heading.id);
  });

  it('renders a numeric 0 title as the heading and dialog name', () => {
    render(
      <Sheet defaultOpen>
        <Sheet.Content>
          <Sheet.Header closeButton title={0} />
        </Sheet.Content>
      </Sheet>
    );

    expect(screen.getByRole('heading', { name: '0' })).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveAccessibleName('0');
  });

  it('opens at the tallest snap point when snapPoints arrive after mount', () => {
    const { rerender } = render(
      <Sheet defaultOpen>
        <Sheet.Content snapPoints={[]}>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    rerender(
      <Sheet defaultOpen>
        <Sheet.Content snapPoints={[0.4, 0.9]}>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );

    expect(screen.getByRole('dialog')).toHaveStyle({ height: '90dvh' });
  });

  it('keeps the trigger child ref attached across re-renders', () => {
    const calls: (HTMLElement | null)[] = [];
    const childRef = (node: HTMLElement | null) => {
      calls.push(node);
    };
    const Host = ({ count }: { count: number }) => (
      <Sheet>
        <Sheet.Trigger>
          <button type="button" ref={childRef}>
            Open {count}
          </button>
        </Sheet.Trigger>
        <Sheet.Content>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet.Content>
      </Sheet>
    );
    const { rerender } = render(<Host count={0} />);
    for (let count = 1; count <= 5; count++) rerender(<Host count={count} />);

    expect(calls).toHaveLength(1);
    expect(calls[0]).toBeInstanceOf(HTMLButtonElement);
  });

  it('locks the StyleProvider scroll container instead of the document while open', () => {
    const scrollContainer = document.createElement('div');

    const { unmount } = render(
      <StyleProvider scrollContainer={scrollContainer}>
        <Sheet defaultOpen>
          <Sheet.Content>
            <Sheet.Header closeButton title="Layers" />
            <Sheet.Body>Body</Sheet.Body>
          </Sheet.Content>
        </Sheet>
      </StyleProvider>
    );

    expect(scrollContainer.style.overflow).toBe('hidden');
    expect(document.body.style.overflow).not.toBe('hidden');

    unmount();
    expect(scrollContainer.style.overflow).toBe('');
  });
});
