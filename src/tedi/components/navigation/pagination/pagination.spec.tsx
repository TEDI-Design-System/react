import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef, useState } from 'react';

import { labelsMap } from '../../../providers/label-provider/labels-map';
import { Pagination } from './pagination';
import { usePagination } from './use-pagination';

import '@testing-library/jest-dom';

jest.mock('../../../providers/label-provider', () => ({
  useLabels: () => ({
    getLabel: (key: string, ...args: unknown[]) => {
      switch (key) {
        case 'pagination.title':
          return 'Pages';
        case 'pagination.prev-page':
          return 'Previous page';
        case 'pagination.next-page':
          return 'Next page';
        case 'pagination.page': {
          const [page] = args as [number];
          return `Page ${page}`;
        }
        case 'pagination.results': {
          const [count] = args as [number];
          return `${count} ${count === 1 ? 'result' : 'results'}`;
        }
        case 'pagination.page-size':
          return 'Page size';
        case 'pagination.page-status': {
          const [page, total] = args as [number, number];
          return `Page ${page} of ${total}`;
        }
        default:
          return key;
      }
    },
  }),
}));

describe('usePagination', () => {
  it('returns an empty list when pageCount is 0', () => {
    expect(usePagination({ page: 1, pageCount: 0 })).toEqual([]);
  });

  it('renders every page when pageCount is small enough', () => {
    const items = usePagination({ page: 2, pageCount: 4 });
    const pages = items.filter((item) => item.type === 'page').map((item) => item.page);
    expect(pages).toEqual([1, 2, 3, 4]);
    expect(items.some((item) => item.type === 'ellipsis')).toBe(false);
  });

  it('inserts an ellipsis on each side when the active page is in the middle', () => {
    const items = usePagination({ page: 20, pageCount: 40, boundaryCount: 1, siblingCount: 1 });
    const ellipses = items.filter((item) => item.type === 'ellipsis');
    expect(ellipses).toHaveLength(2);
  });

  it('marks the current page as selected', () => {
    const items = usePagination({ page: 3, pageCount: 10 });
    const selected = items.find((item) => item.selected);
    expect(selected?.page).toBe(3);
  });

  it('clamps out-of-range page inputs', () => {
    const low = usePagination({ page: -5, pageCount: 10 });
    const high = usePagination({ page: 99, pageCount: 10 });

    expect(low.find((i) => i.selected)?.page).toBe(1);
    expect(high.find((i) => i.selected)?.page).toBe(10);
  });

  it('disables the Previous button on the first page and Next on the last', () => {
    const first = usePagination({ page: 1, pageCount: 10 });
    const last = usePagination({ page: 10, pageCount: 10 });

    expect(first[0]).toEqual(expect.objectContaining({ type: 'previous', disabled: true }));
    expect(last[last.length - 1]).toEqual(expect.objectContaining({ type: 'next', disabled: true }));
  });

  it('produces the same number of slots for every page when pageCount exceeds the window', () => {
    const pageCount = 30;
    const counts = new Set(
      Array.from({ length: pageCount }, (_, index) => usePagination({ page: index + 1, pageCount }).length)
    );
    expect(counts.size).toBe(1);
  });

  it('keeps the slot count constant with custom boundary + sibling counts', () => {
    const counts = new Set(
      Array.from(
        { length: 25 },
        (_, index) => usePagination({ page: index + 1, pageCount: 25, boundaryCount: 2, siblingCount: 2 }).length
      )
    );
    expect(counts.size).toBe(1);
  });

  it('swaps the ellipsis for an extra page number when near the start boundary', () => {
    const nearStart = usePagination({ page: 2, pageCount: 20 });
    const middle = usePagination({ page: 10, pageCount: 20 });

    const ellipsesAtStart = nearStart.filter((item) => item.type === 'ellipsis').length;
    const ellipsesAtMiddle = middle.filter((item) => item.type === 'ellipsis').length;

    expect(ellipsesAtStart).toBe(1);
    expect(ellipsesAtMiddle).toBe(2);
    expect(nearStart.length).toBe(middle.length);
  });
});

describe('Pagination component', () => {
  it('renders numeric page buttons and marks the current one with aria-current', () => {
    render(<Pagination pageCount={5} defaultPage={3} />);

    const current = screen.getByRole('button', { name: 'Page 3' });
    expect(current).toHaveAttribute('aria-current', 'page');

    expect(screen.getByRole('button', { name: 'Page 1' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('button', { name: 'Page 5' })).not.toHaveAttribute('aria-current');
  });

  it('names the nav landmark and announces the current page in the live region', () => {
    render(<Pagination pageCount={10} defaultPage={4} />);
    expect(screen.getByRole('navigation', { name: 'Pages' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Page 4 of 10');
  });

  it('names the current page with pageAriaLabel unless currentPageAriaLabel is overridden', () => {
    const { rerender } = render(
      <Pagination pageCount={5} defaultPage={3} labels={{ pageAriaLabel: (page) => `Lehekülg ${page}` }} />
    );
    expect(screen.getByRole('button', { name: 'Lehekülg 3' })).toHaveAttribute('aria-current', 'page');

    rerender(
      <Pagination pageCount={5} defaultPage={3} labels={{ currentPageAriaLabel: (page) => `Praegune ${page}` }} />
    );
    expect(screen.getByRole('button', { name: 'Praegune 3' })).toHaveAttribute('aria-current', 'page');
  });

  it('renders Previous + Next nav buttons', () => {
    render(<Pagination pageCount={5} defaultPage={3} />);
    expect(screen.getByRole('button', { name: /Previous page/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Next page/i })).toBeInTheDocument();
  });

  it('fires onPageChange when a page button is clicked (uncontrolled)', () => {
    const onPageChange = jest.fn();
    render(<Pagination pageCount={5} defaultPage={1} onPageChange={onPageChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Page 3' }));
    expect(onPageChange).toHaveBeenCalledWith(3);

    expect(screen.getByRole('button', { name: 'Page 3' })).toBeInTheDocument();
  });

  it('respects controlled page and only updates when the prop changes', () => {
    const Wrapper = () => {
      const [page, setPage] = useState(2);
      return (
        <>
          <button type="button" onClick={() => setPage(4)}>
            jump
          </button>
          <Pagination pageCount={5} page={page} onPageChange={setPage} />
        </>
      );
    };

    render(<Wrapper />);
    expect(screen.getByRole('button', { name: 'Page 2' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'jump' }));
    expect(screen.getByRole('button', { name: 'Page 4' })).toBeInTheDocument();
  });

  it('disables Previous on the first page and Next on the last when showPrevNextButtons keeps them rendered', () => {
    const { rerender } = render(<Pagination pageCount={3} page={1} showPrevNextButtons />);
    expect(screen.getByRole('button', { name: /Previous page/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Next page/i })).not.toBeDisabled();

    rerender(<Pagination pageCount={3} page={3} showPrevNextButtons />);
    expect(screen.getByRole('button', { name: /Previous page/i })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: /Next page/i })).toBeDisabled();
  });

  it('drops the disabled edge nav button by default (compact mode)', () => {
    const { rerender } = render(<Pagination pageCount={3} page={1} />);
    expect(screen.queryByRole('button', { name: /Previous page/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Next page/i })).toBeInTheDocument();

    rerender(<Pagination pageCount={3} page={3} />);
    expect(screen.getByRole('button', { name: /Previous page/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Next page/i })).not.toBeInTheDocument();
  });

  it('keeps both edge nav buttons rendered (disabled) when showPrevNextButtons is true', () => {
    render(<Pagination pageCount={3} page={1} showPrevNextButtons />);
    expect(screen.getByRole('button', { name: /Previous page/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Next page/i })).toBeInTheDocument();
  });

  it('renders visible Previous / Next label text when showEdgeNavLabels is true', () => {
    render(<Pagination pageCount={5} defaultPage={3} showEdgeNavLabels />);
    // The label sits inside the button (aria-label still wins as the accessible name).
    const prev = screen.getByRole('button', { name: /Previous page/i });
    const next = screen.getByRole('button', { name: /Next page/i });
    expect(prev).toHaveTextContent(/Previous page/i);
    expect(next).toHaveTextContent(/Next page/i);
    expect(prev).toHaveTextContent('arrow_back');
    expect(next).toHaveTextContent('arrow_forward');
  });

  it('keeps edge nav buttons icon-only by default (no visible Previous/Next text)', () => {
    render(<Pagination pageCount={5} defaultPage={3} />);
    const prev = screen.getByRole('button', { name: /Previous page/i });
    expect(prev).not.toHaveTextContent(/Previous page/i);
  });

  it('renders the default arrow glyphs', () => {
    render(<Pagination pageCount={5} defaultPage={3} />);
    expect(screen.getByRole('button', { name: /Previous page/i })).toHaveTextContent('arrow_back');
    expect(screen.getByRole('button', { name: /Next page/i })).toHaveTextContent('arrow_forward');
  });

  it('renders custom arrow glyphs via previousIcon / nextIcon', () => {
    render(<Pagination pageCount={5} defaultPage={3} previousIcon="chevron_left" nextIcon="chevron_right" />);
    expect(screen.getByRole('button', { name: /Previous page/i })).toHaveTextContent('chevron_left');
    expect(screen.getByRole('button', { name: /Next page/i })).toHaveTextContent('chevron_right');
  });

  it('navigates with primary-variant arrows', () => {
    const onPageChange = jest.fn();
    render(<Pagination pageCount={5} page={3} arrowVariant="primary" onPageChange={onPageChange} />);
    fireEvent.click(screen.getByRole('button', { name: /Next page/i }));
    expect(onPageChange).toHaveBeenCalledWith(4);
    fireEvent.click(screen.getByRole('button', { name: /Previous page/i }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('uses a custom results label when `labels.results` is provided', () => {
    render(
      <Pagination
        pageCount={5}
        defaultPage={1}
        totalItems={1234}
        labels={{ results: (count) => (count > 999 ? '1000+ tulemust' : `${count} tulemust`) }}
      />
    );
    expect(screen.getByText('1000+ tulemust')).toBeInTheDocument();
  });

  it('accepts a ReactNode (JSX) from `labels.results`', () => {
    render(
      <Pagination
        pageCount={5}
        defaultPage={1}
        totalItems={42}
        labels={{
          results: (count) => (
            <>
              <strong data-testid="results-count">{count}</strong> tulemust
            </>
          ),
        }}
      />
    );
    expect(screen.getByTestId('results-count')).toHaveTextContent('42');
    expect(screen.getByText(/tulemust/)).toBeInTheDocument();
  });

  it('Previous / Next move the current page by one', () => {
    const onPageChange = jest.fn();
    render(<Pagination pageCount={5} defaultPage={2} onPageChange={onPageChange} />);

    fireEvent.click(screen.getByRole('button', { name: /Next page/i }));
    expect(onPageChange).toHaveBeenLastCalledWith(3);

    fireEvent.click(screen.getByRole('button', { name: /Previous page/i }));
    expect(onPageChange).toHaveBeenLastCalledWith(2);
  });

  it('renders ellipses for large page counts', () => {
    const { container } = render(<Pagination pageCount={30} defaultPage={15} />);
    const ellipses = container.querySelectorAll('[aria-hidden="true"]');
    expect(ellipses.length).toBeGreaterThanOrEqual(2);
  });

  it('renders the results label when totalItems is set', () => {
    render(<Pagination pageCount={10} defaultPage={1} totalItems={97} />);
    expect(screen.getByText('97 results')).toBeInTheDocument();
  });

  it('allows overriding labels for localisation', () => {
    render(
      <Pagination
        pageCount={5}
        defaultPage={3}
        totalItems={28}
        labels={{
          previous: 'Eelmine',
          next: 'Järgmine',
          results: (count) => `${count} tulemust`,
        }}
      />
    );

    expect(screen.getByRole('button', { name: 'Eelmine' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Järgmine' })).toBeInTheDocument();
    expect(screen.getByText('28 tulemust')).toBeInTheDocument();
  });

  it('renders the page-size selector when pageSizeOptions is provided', async () => {
    const onPageSizeChange = jest.fn();
    render(
      <Pagination
        pageCount={5}
        defaultPage={1}
        pageSize={25}
        pageSizeOptions={[10, 25, 50]}
        onPageSizeChange={onPageSizeChange}
      />
    );

    const combobox = screen.getByRole('combobox', { name: /Page size/i });
    expect(combobox).toBeInTheDocument();
    expect(screen.getAllByText('25')).toHaveLength(2);

    await act(async () => {
      combobox.focus();
      fireEvent.keyDown(combobox, { key: 'ArrowDown', code: 'ArrowDown' });
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    fireEvent.click(screen.getByText('50'));
    expect(onPageSizeChange).toHaveBeenCalledWith(50);
  });

  it('supports labelled page-size options (e.g. "Show all") and emits their numeric value', async () => {
    const onPageSizeChange = jest.fn();
    render(
      <Pagination
        pageCount={5}
        defaultPage={1}
        pageSize={10}
        pageSizeOptions={[10, 25, { value: 97, label: 'Show all' }]}
        onPageSizeChange={onPageSizeChange}
      />
    );

    const combobox = screen.getByRole('combobox', { name: /Page size/i });
    await act(async () => {
      combobox.focus();
      fireEvent.keyDown(combobox, { key: 'ArrowDown', code: 'ArrowDown' });
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    fireEvent.click(screen.getByText('Show all'));
    expect(onPageSizeChange).toHaveBeenCalledWith(97);
  });

  it('omits the page-size selector when pageSizeOptions is empty', () => {
    render(<Pagination pageCount={5} defaultPage={1} pageSizeOptions={[]} />);
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('does not render the nav when pageCount <= 1', () => {
    render(<Pagination pageCount={1} defaultPage={1} totalItems={3} />);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(screen.getByText('3 results')).toBeInTheDocument();
  });

  it('applies a custom className', () => {
    const { container } = render(<Pagination pageCount={3} defaultPage={1} className="my-pagination" />);
    expect(container.querySelector('[data-name="tedi-pagination"]')?.className).toContain('my-pagination');
  });

  it('ignores clicks on the current page (no-op)', () => {
    const onPageChange = jest.fn();
    render(<Pagination pageCount={5} defaultPage={3} onPageChange={onPageChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Page 3' }));
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it('renders ellipsis placeholders with aria-hidden', () => {
    const { container } = render(<Pagination pageCount={30} defaultPage={15} />);
    const ellipses = container.querySelectorAll('[aria-hidden="true"]');
    ellipses.forEach((el) => {
      expect(within(el as HTMLElement).queryByRole('button')).not.toBeInTheDocument();
    });
  });

  it('renders the polite aria-live status text when there are multiple pages', () => {
    const { container } = render(<Pagination pageCount={10} defaultPage={3} />);
    const status = container.querySelector('[role="status"]');
    expect(status).toBeInTheDocument();
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).toHaveTextContent('Page 3 of 10');
  });

  it('hides the results slot when hideResults is `true`', () => {
    render(<Pagination pageCount={10} defaultPage={1} totalItems={97} hideResults />);
    expect(screen.queryByText('97 results')).not.toBeInTheDocument();
  });

  it('hides the pager when hidePager is `true`', () => {
    render(<Pagination pageCount={10} defaultPage={1} totalItems={97} hidePager />);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(screen.getByText('97 results')).toBeInTheDocument();
  });

  it('applies the transparent background modifier class', () => {
    const { container } = render(<Pagination pageCount={5} defaultPage={1} backgroundColor="transparent" />);
    const root = container.querySelector('[data-name="tedi-pagination"]');
    expect(root?.className).toMatch(/tedi-pagination--bg-transparent/);
  });

  it('supports the deprecated background prop', () => {
    const { container } = render(<Pagination pageCount={5} defaultPage={1} background="transparent" />);
    const root = container.querySelector('[data-name="tedi-pagination"]');
    expect(root?.className).toMatch(/tedi-pagination--bg-transparent/);
  });

  it('applies the top border modifier by default', () => {
    const { container } = render(<Pagination pageCount={5} defaultPage={1} />);
    const root = container.querySelector('[data-name="tedi-pagination"]');
    expect(root?.className).toMatch(/tedi-pagination--borders-top/);
  });

  it('applies both top and bottom borders when borders="both"', () => {
    const { container } = render(<Pagination pageCount={5} defaultPage={1} borders="both" />);
    const root = container.querySelector('[data-name="tedi-pagination"]');
    expect(root?.className).toMatch(/tedi-pagination--borders-both/);
  });

  it('drops the border modifier when borders="none"', () => {
    const { container } = render(<Pagination pageCount={5} defaultPage={1} borders="none" />);
    const root = container.querySelector('[data-name="tedi-pagination"]');
    expect(root?.className).toMatch(/tedi-pagination--borders-none/);
    expect(root?.className).not.toMatch(/tedi-pagination--borders-top\b/);
    expect(root?.className).not.toMatch(/tedi-pagination--borders-both/);
  });

  it('skips the border modifier entirely when backgroundColor="transparent"', () => {
    const { container } = render(
      <Pagination pageCount={5} defaultPage={1} backgroundColor="transparent" borders="both" />
    );
    const root = container.querySelector('[data-name="tedi-pagination"]');
    expect(root?.className).not.toMatch(/tedi-pagination--borders-/);
  });

  it('forwards ref to the root element', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Pagination ref={ref} pageCount={3} defaultPage={1} />);
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    expect(ref.current).toHaveAttribute('data-name', 'tedi-pagination');
  });
});

describe('Pagination — compact mobile picker', () => {
  // jsdom ignores media queries, so both pickers are in the DOM and CSS decides which one is shown.
  it('renders the page list and a compact trigger labelled "current / total", each with its own visibility class', () => {
    const { container } = render(<Pagination pageCount={10} defaultPage={3} />);
    expect(screen.getByRole('button', { name: 'Page 5' })).toBeInTheDocument();
    expect(container.querySelector('ul')?.className).toMatch(/wide-only/);

    const trigger = screen.getByRole('button', { name: /3 \/ 10/ });
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger.className).toMatch(/compact-only/);
  });

  it('opens the page-picker modal and selects a page', () => {
    const onPageChange = jest.fn();
    render(<Pagination pageCount={5} defaultPage={2} onPageChange={onPageChange} />);
    fireEvent.click(screen.getByRole('button', { name: /2 \/ 5/ }));
    const modal = screen.getByRole('dialog', { name: 'Pages' });
    expect(modal).toBeInTheDocument();
    fireEvent.click(within(modal).getByRole('button', { name: 'Page 4' }));
    expect(onPageChange).toHaveBeenCalledWith(4);
  });

  it('renders a compact page-size trigger next to the select', () => {
    render(<Pagination pageCount={5} pageSizeOptions={[10, 20]} pageSize={10} />);
    const trigger = screen.getByRole('button', { name: 'Page size 10' });
    expect(trigger.className).toMatch(/compact-only/);
  });

  it('opens the page-size modal from the compact trigger and selects a size', () => {
    const onPageSizeChange = jest.fn();
    render(
      <Pagination pageCount={5} pageSizeOptions={[10, 20, 50]} pageSize={10} onPageSizeChange={onPageSizeChange} />
    );

    const trigger = screen.getByRole('button', { name: 'Page size 10' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(trigger);

    const modal = screen.getByRole('dialog', { name: 'Page size' });
    fireEvent.click(within(modal).getByRole('button', { name: 'Page size 20' }));

    expect(onPageSizeChange).toHaveBeenCalledWith(20);
    expect(screen.queryByRole('dialog', { name: 'Page size' })).not.toBeInTheDocument();
  });
});

describe('Pagination — focus after closing a picker modal', () => {
  const closeWithEscape = (name: string) =>
    act(() => {
      fireEvent.keyDown(screen.getByRole('dialog', { name }), { key: 'Escape', code: 'Escape' });
    });

  it('returns focus to the compact page trigger', () => {
    render(<Pagination pageCount={5} defaultPage={2} />);
    const trigger = screen.getByRole('button', { name: /2 \/ 5/ });

    fireEvent.click(trigger);
    closeWithEscape('Pages');

    expect(trigger).toHaveFocus();
  });

  it('focuses the current page when the trigger got hidden while its modal was open', () => {
    render(<Pagination pageCount={5} defaultPage={2} />);
    const trigger = screen.getByRole('button', { name: /2 \/ 5/ });

    fireEvent.click(trigger);
    trigger.style.display = 'none';
    closeWithEscape('Pages');

    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveFocus();
  });

  it('focuses the page size select when its compact trigger got hidden while the modal was open', () => {
    render(<Pagination pageCount={5} pageSizeOptions={[10, 20]} pageSize={10} />);
    const trigger = screen.getByRole('button', { name: 'Page size 10' });

    fireEvent.click(trigger);
    trigger.style.display = 'none';
    closeWithEscape('Page size');

    expect(screen.getByRole('combobox')).toHaveFocus();
  });
});

describe('Pagination — slots hidden below a breakpoint', () => {
  it.each([
    ['hideResults', 'no-results--below-lg'],
    ['hidePager', 'no-pager--below-lg'],
    ['hidePageSize', 'no-page-size--below-lg'],
  ] as const)('keeps the slot rendered and adds a class when %s is a breakpoint', (prop, expectedClass) => {
    const { container } = render(
      <Pagination
        pageCount={10}
        defaultPage={1}
        totalItems={97}
        pageSizeOptions={[10, 20]}
        pageSize={10}
        {...{ [prop]: 'lg' }}
      />
    );
    expect(container.firstElementChild?.className).toContain(expectedClass);
    expect(screen.getByRole('navigation')).toBeInTheDocument();
  });

  it('adds no below-breakpoint class when the slot is hidden for good', () => {
    const { container } = render(<Pagination pageCount={10} defaultPage={1} totalItems={97} hidePager />);
    expect(container.firstElementChild?.className).not.toMatch(/below/);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });
});

describe('pagination labels', () => {
  it('uses the agreed Estonian wording', () => {
    expect(labelsMap['pagination.title'].et).toBe('Lehed');
    expect(labelsMap['pagination.page'].et(3)).toBe('Leht 3');
    expect(labelsMap['pagination.page-status'].et(4, 10)).toBe('Leht 4 / 10');
    expect(labelsMap['pagination.prev-page'].et).toBe('Eelmine leht');
    expect(labelsMap['pagination.next-page'].et).toBe('Järgmine leht');
  });
});
