import type { ColumnDef } from '@tanstack/react-table';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useEffect, useState } from 'react';

import { StyleProvider } from '../../../providers/style-provider/style-provider';
import type { TableColumnMeta, TableState } from './table';
import { groupRowSpan, Table } from './table';
import { useTableContext } from './table-context';

import '@testing-library/jest-dom';

jest.mock('../../../providers/printing-provider/printing-provider', () => ({
  PrintingProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  usePrint: jest.fn().mockReturnValue(false),
}));

// `Pagination` (rendered inside Table) renders different chrome below `md`
// (page-jump Select) than at `md`+ (numbered list). The hook is mocked to
// 'lg' so the existing assertions on the numbered list keep working;
// breakpoint-specific behaviour is covered by Pagination's own tests.
jest.mock('../../../helpers', () => ({
  ...jest.requireActual('../../../helpers'),
  useBreakpoint: () => 'lg',
  isBreakpointBelow: () => false,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  useBreakpointProps: () => ({ getCurrentBreakpointProps: (props: any) => ({ ...props }) }),
}));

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
        case 'table.filter-input': {
          const [columnLabel] = args as [string | undefined];
          return `Filter ${columnLabel ?? 'column'}`.trim();
        }
        case 'table.row-details':
          return 'Row details';
        case 'table.filter': {
          const [columnLabel] = args as [string | undefined];
          return `Filter ${columnLabel}`;
        }
        case 'table.filter-applied':
          return 'applied';
        case 'table.filter-apply':
          return 'Apply';
        case 'table.filter-clear':
          return 'Clear';
        case 'table.filter-cancel':
          return 'Cancel';
        case 'table.sort': {
          const [direction, columnLabel] = args as ['asc' | 'desc' | false, string | undefined];
          return `Sort by ${columnLabel} ${
            direction === 'asc' ? 'descending' : direction === 'desc' ? 'off' : 'ascending'
          }`;
        }
        case 'table.drag-column': {
          const [columnLabel] = args as [string];
          return `Drag column ${columnLabel}`;
        }
        case 'table.drag-row':
          return 'Drag row';
        case 'table.select-all':
          return 'Select all rows';
        case 'table.select-row':
          return 'Select row';
        case 'table.reorder.instructions':
          return 'Column reorder instructions';
        case 'table.row-reorder.instructions':
          return 'Row reorder instructions';
        default:
          return key;
      }
    },
  }),
}));

interface Person {
  id: string;
  name: string;
  role: string;
}

const data: Person[] = [
  { id: '1', name: 'Anna', role: 'Engineer' },
  { id: '2', name: 'Jüri', role: 'Designer' },
];

const columns: ColumnDef<Person>[] = [
  { id: 'name', header: 'Name', accessorKey: 'name' },
  { id: 'role', header: 'Role', accessorKey: 'role' },
];

describe('Table', () => {
  it('renders the column headers and row data', () => {
    render(<Table<Person> id="t" data={data} columns={columns} />);

    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Role' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Anna' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Designer' })).toBeInTheDocument();
  });

  it('scopes the th accessible name to the column label even when the header renders extra controls', () => {
    const customColumns: ColumnDef<Person>[] = [
      {
        id: 'name',
        accessorKey: 'name',
        meta: { label: 'Name' },
        header: () => (
          <span>
            Name
            <button type="button" aria-label="Sort by Name">
              ▲
            </button>
          </span>
        ),
      },
      { id: 'role', header: 'Role', accessorKey: 'role' },
    ];

    render(<Table<Person> id="t-aname" data={data} columns={customColumns} />);

    // The th's accessible name must be just "Name" — not "Name Sort by Name" —
    // so JAWS doesn't read the sort button label when announcing body cells.
    const nameHeader = screen.getByRole('columnheader', { name: 'Name' });
    expect(nameHeader).toHaveAttribute('aria-label', 'Name');
  });

  it('names a custom header from its content, not the column id, when no label is provided', () => {
    const customColumns: ColumnDef<Person>[] = [
      {
        id: 'name',
        accessorKey: 'name',
        header: () => (
          <span>
            Name
            <button type="button" aria-label="Sort by Name">
              ▲
            </button>
          </span>
        ),
      },
      { id: 'role', header: 'Role', accessorKey: 'role' },
    ];

    render(<Table<Person> id="t-fallback" data={data} columns={customColumns} />);

    const nameHeader = screen.getByRole('columnheader', { name: /^Name/ });
    expect(nameHeader).not.toHaveAttribute('aria-label');
  });

  it('renders the empty state when data is empty', () => {
    render(<Table<Person> id="t-empty" data={[]} columns={columns} emptyState="Nothing here" />);

    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });

  it('wraps the empty state in a live region when emptyStateRole is set', () => {
    const { rerender } = render(
      <Table<Person> id="t-empty-status" data={[]} columns={columns} emptyState="No results" emptyStateRole="status" />
    );

    expect(screen.getByRole('status')).toHaveTextContent('No results');

    rerender(
      <Table<Person> id="t-empty-status" data={[]} columns={columns} emptyState="No results" emptyStateRole="alert" />
    );

    expect(screen.getByRole('alert')).toHaveTextContent('No results');
  });

  it('omits the live-region wrapper when emptyStateRole is not set', () => {
    render(<Table<Person> id="t-empty-plain" data={[]} columns={columns} emptyState="Nothing here" />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('applies the small size class when size="small"', () => {
    const { container } = render(<Table<Person> id="t-sm" data={data} columns={columns} size="small" />);
    const root = container.querySelector('[data-name="tedi-table"]');
    expect(root?.className).toMatch(/--small/);
  });

  it('renders a caption when provided', () => {
    render(<Table<Person> id="t-cap" data={data} columns={columns} caption="All people" />);
    expect(screen.getByText('All people').tagName).toBe('CAPTION');
  });

  it('hides a column via defaultState.columnVisibility', () => {
    render(
      <Table<Person> id="t-hidden" data={data} columns={columns} defaultState={{ columnVisibility: { role: false } }} />
    );

    expect(screen.queryByRole('columnheader', { name: 'Role' })).not.toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
  });

  describe('ColumnsMenu', () => {
    it('toggles column visibility through the menu', () => {
      render(
        <Table<Person> id="t-menu" data={data} columns={columns}>
          <Table.Toolbar>
            <Table.ColumnsMenu />
          </Table.Toolbar>
        </Table>
      );

      fireEvent.click(screen.getByRole('button', { name: /Columns/i }));
      const roleCheckbox = screen.getByRole('checkbox', { name: 'Role' }) as HTMLInputElement;

      expect(roleCheckbox.checked).toBe(true);

      fireEvent.click(roleCheckbox);
      expect(screen.queryByRole('columnheader', { name: 'Role' })).not.toBeInTheDocument();
      expect(roleCheckbox.checked).toBe(false);

      fireEvent.click(roleCheckbox);
      expect(screen.getByRole('columnheader', { name: 'Role' })).toBeInTheDocument();
      expect(roleCheckbox.checked).toBe(true);
    });

    it('prevents hiding the last visible column', () => {
      render(
        <Table<Person>
          id="t-menu-last"
          data={data}
          columns={columns}
          defaultState={{ columnVisibility: { role: false } }}
        >
          <Table.Toolbar>
            <Table.ColumnsMenu />
          </Table.Toolbar>
        </Table>
      );

      fireEvent.click(screen.getByRole('button', { name: /Columns/i }));
      expect(screen.getByRole('checkbox', { name: 'Name' })).toBeDisabled();
    });

    it('accepts a custom trigger label', () => {
      render(
        <Table<Person> id="t-menu-label" data={data} columns={columns}>
          <Table.Toolbar>
            <Table.ColumnsMenu triggerLabel="Manage columns" />
          </Table.Toolbar>
        </Table>
      );

      expect(screen.getByRole('button', { name: /Manage columns/i })).toBeInTheDocument();
    });

    it('throws when rendered outside of <Table>', () => {
      const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
      expect(() => render(<Table.ColumnsMenu />)).toThrow('TableContext missing');
      spy.mockRestore();
    });
  });

  describe('state integration', () => {
    it('reports state changes through onStateChange', () => {
      const onStateChange = jest.fn();
      render(
        <Table<Person> id="t-ctrl" data={data} columns={columns} onStateChange={onStateChange}>
          <Table.Toolbar>
            <Table.ColumnsMenu />
          </Table.Toolbar>
        </Table>
      );

      fireEvent.click(screen.getByRole('button', { name: /Columns/i }));
      fireEvent.click(screen.getByRole('checkbox', { name: 'Role' }));

      expect(onStateChange).toHaveBeenCalled();
      // The column ends up hidden; assert the last-reported state reflects that.
      expect(onStateChange.mock.calls.at(-1)?.[0]).toEqual(
        expect.objectContaining({ columnVisibility: { role: false } })
      );
      expect(screen.queryByRole('columnheader', { name: 'Role' })).not.toBeInTheDocument();
    });

    it('respects fully controlled state', () => {
      const Wrapper = () => {
        const [state, setState] = useState<TableState>({ columnVisibility: { role: false } });
        return (
          <>
            <button type="button" onClick={() => setState({ columnVisibility: {} })}>
              reveal-role
            </button>
            <Table<Person>
              id="t-fully-controlled"
              data={data}
              columns={columns}
              state={state}
              onStateChange={setState}
            />
          </>
        );
      };

      render(<Wrapper />);
      expect(screen.queryByRole('columnheader', { name: 'Role' })).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'reveal-role' }));
      expect(screen.getByRole('columnheader', { name: 'Role' })).toBeInTheDocument();
    });

    it('reports the new pageIndex through onStateChange when pagination is controlled (server-side mode)', () => {
      const ServerSideWrapper = () => {
        const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 1 });
        return (
          <Table<Person>
            id="t-server-side"
            data={data.slice(pagination.pageIndex, pagination.pageIndex + pagination.pageSize)}
            columns={columns}
            manualPagination
            pageCount={data.length}
            rowCount={data.length}
            state={{ pagination }}
            onStateChange={(next) => {
              if (next.pagination) setPagination(next.pagination);
            }}
            pagination={{ pageSize: 1, pageSizeOptions: [1, 2] }}
          />
        );
      };

      render(<ServerSideWrapper />);
      expect(screen.getByRole('cell', { name: 'Anna' })).toBeInTheDocument();
      expect(screen.queryByRole('cell', { name: 'Jüri' })).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Page 2' }));

      expect(screen.queryByRole('cell', { name: 'Anna' })).not.toBeInTheDocument();
      expect(screen.getByRole('cell', { name: 'Jüri' })).toBeInTheDocument();
    });

    // Mirrors the editable stories: a state-held data array, mutated in place
    // when the user "saves" a row (new array reference, same row count).
    const EditableHarness = ({ autoResetPageIndex }: { autoResetPageIndex?: boolean }) => {
      const [rows, setRows] = useState<Person[]>([
        { id: '1', name: 'Anna', role: 'Engineer' },
        { id: '2', name: 'Jüri', role: 'Designer' },
      ]);
      return (
        <>
          <button
            type="button"
            onClick={() => setRows((prev) => prev.map((r) => (r.id === '2' ? { ...r, role: 'Lead Designer' } : r)))}
          >
            mutate data
          </button>
          <Table<Person>
            id="t-autoreset"
            data={rows}
            columns={columns}
            autoResetPageIndex={autoResetPageIndex}
            pagination={{ pageSize: 1, pageSizeOptions: [1, 2] }}
          />
        </>
      );
    };

    it('keeps the current page across data changes when autoResetPageIndex is false', () => {
      render(<EditableHarness autoResetPageIndex={false} />);

      fireEvent.click(screen.getByRole('button', { name: 'Page 2' }));
      expect(screen.getByRole('cell', { name: 'Jüri' })).toBeInTheDocument();

      // Same save, but the user stays on page 2 with the saved value.
      fireEvent.click(screen.getByRole('button', { name: 'mutate data' }));

      expect(screen.getByRole('cell', { name: 'Lead Designer' })).toBeInTheDocument();
      expect(screen.queryByRole('cell', { name: 'Anna' })).not.toBeInTheDocument();
    });

    it('resets the scroll container to the top on page change', () => {
      const { container } = render(
        <Table<Person>
          id="t-scroll-reset"
          data={data}
          columns={columns}
          maxHeight={200}
          pagination={{ pageSize: 1, pageSizeOptions: [1, 2] }}
        />
      );

      const scroll = container.querySelector('.tedi-table__scroll') as HTMLElement;
      scroll.scrollTop = 120;
      expect(scroll.scrollTop).toBe(120);

      fireEvent.click(screen.getByRole('button', { name: 'Page 2' }));

      expect(scroll.scrollTop).toBe(0);
    });
  });

  describe('persistence', () => {
    beforeEach(() => {
      window.localStorage.clear();
    });

    it('hydrates state from localStorage on mount', () => {
      window.localStorage.setItem('persist-hydrate', JSON.stringify({ columnVisibility: { role: false } }));

      render(<Table<Person> id="t-hyd" data={data} columns={columns} persist={{ key: 'persist-hydrate' }} />);

      expect(screen.queryByRole('columnheader', { name: 'Role' })).not.toBeInTheDocument();
    });

    it('writes state changes back to localStorage', () => {
      render(
        <Table<Person> id="t-write" data={data} columns={columns} persist={{ key: 'persist-write' }}>
          <Table.Toolbar>
            <Table.ColumnsMenu />
          </Table.Toolbar>
        </Table>
      );

      fireEvent.click(screen.getByRole('button', { name: /Columns/i }));
      fireEvent.click(screen.getByRole('checkbox', { name: 'Role' }));

      const stored = window.localStorage.getItem('persist-write');
      expect(stored).not.toBeNull();
      expect(JSON.parse(stored as string)).toEqual({ columnVisibility: { role: false } });
    });

    it('ignores non-included keys when include is provided', () => {
      render(
        <Table<Person>
          id="t-incl"
          data={data}
          columns={columns}
          persist={{ key: 'persist-include', include: ['columnOrder'] }}
        >
          <Table.Toolbar>
            <Table.ColumnsMenu />
          </Table.Toolbar>
        </Table>
      );

      fireEvent.click(screen.getByRole('button', { name: /Columns/i }));
      fireEvent.click(screen.getByRole('checkbox', { name: 'Role' }));

      const stored = window.localStorage.getItem('persist-include');
      expect(JSON.parse(stored as string)).toEqual({});
    });

    it('falls back gracefully when stored JSON is corrupt', () => {
      window.localStorage.setItem('persist-corrupt', '{not json');
      expect(() =>
        render(<Table<Person> id="t-corr" data={data} columns={columns} persist={{ key: 'persist-corrupt' }} />)
      ).not.toThrow();
      expect(screen.getByRole('columnheader', { name: 'Role' })).toBeInTheDocument();
    });

    it('falls back gracefully when window.localStorage access throws', () => {
      const original = Object.getOwnPropertyDescriptor(window, 'localStorage');
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() {
          throw new Error('blocked');
        },
      });

      try {
        expect(() =>
          render(<Table<Person> id="t-block" data={data} columns={columns} persist={{ key: 'persist-block' }} />)
        ).not.toThrow();
        expect(screen.getByRole('columnheader', { name: 'Role' })).toBeInTheDocument();
      } finally {
        if (original) {
          Object.defineProperty(window, 'localStorage', original);
        } else {
          // jsdom may define localStorage on the prototype rather than as an
          // own property — in that case `getOwnPropertyDescriptor` returns
          // `undefined` and we must delete our shadowing throwing getter so
          // the prototype's working implementation is exposed again.
          delete (window as { localStorage?: unknown }).localStorage;
        }
      }
    });

    it('uses the supplied storage option when provided', () => {
      const fakeStorage: Storage = {
        length: 0,
        clear: jest.fn(),
        key: jest.fn(),
        getItem: jest.fn().mockReturnValue(JSON.stringify({ columnVisibility: { role: false } })),
        removeItem: jest.fn(),
        setItem: jest.fn(),
      };
      render(
        <Table<Person>
          id="t-custom-storage"
          data={data}
          columns={columns}
          persist={{ key: 'persist-custom', storage: fakeStorage }}
        />
      );
      expect(fakeStorage.getItem).toHaveBeenCalledWith('persist-custom');
      expect(screen.queryByRole('columnheader', { name: 'Role' })).not.toBeInTheDocument();
    });
  });

  describe('variant classes', () => {
    const flags = [
      ['striped', '--striped'],
      ['verticalBorders', '--vertical-borders'],
      ['borderless', '--borderless'],
      ['stickyFirstColumn', '--sticky-first-column'],
      ['stickyLastColumn', '--sticky-last-column'],
      ['stickyHeader', '--sticky-header'],
    ] as const;

    it.each(flags)('applies the %s class when the matching prop is true', (prop, fragment) => {
      const { container } = render(
        <Table<Person> id={`t-${prop}`} data={data} columns={columns} {...{ [prop]: true }} />
      );
      expect(container.querySelector('[data-name="tedi-table"]')?.className).toContain(fragment);
    });
  });

  describe('clickable rows', () => {
    it('fires onRowClick and marks the row role=button + tabIndex=0', () => {
      const onRowClick = jest.fn();
      render(<Table<Person> id="t-click" data={data} columns={columns} onRowClick={onRowClick} />);

      const rows = screen.getAllByRole('button');
      expect(rows).toHaveLength(data.length);
      expect(rows[0]).toHaveAttribute('tabIndex', '0');

      fireEvent.click(rows[0]);
      expect(onRowClick).toHaveBeenCalledTimes(1);
      expect(onRowClick.mock.calls[0][0].original).toEqual(data[0]);
    });

    it('activates on Enter/Space keydown', () => {
      const onRowClick = jest.fn();
      render(<Table<Person> id="t-click-kb" data={data} columns={columns} onRowClick={onRowClick} />);

      const firstRow = screen.getAllByRole('button')[0];
      fireEvent.keyDown(firstRow, { key: 'Enter' });
      fireEvent.keyDown(firstRow, { key: ' ' });
      fireEvent.keyDown(firstRow, { key: 'Escape' });

      expect(onRowClick).toHaveBeenCalledTimes(2);
    });
  });

  describe('row selection', () => {
    it('auto-injects a select column and toggles row selection', () => {
      render(<Table<Person> id="t-sel" data={data} columns={columns} enableRowSelection />);

      const checkboxes = screen.getAllByRole('checkbox');
      // 1 header + data.length rows
      expect(checkboxes).toHaveLength(data.length + 1);

      fireEvent.click(checkboxes[1]);
      expect(checkboxes[1]).toBeChecked();
    });

    it('keeps stable selection labels; state comes from checked', () => {
      render(<Table<Person> id="t-sel-labels" data={data} columns={columns} enableRowSelection />);

      const selectAll = screen.getByRole('checkbox', { name: 'Select all rows' });
      const rowBoxes = screen.getAllByRole('checkbox', { name: 'Select row' });
      expect(rowBoxes).toHaveLength(data.length);

      fireEvent.click(selectAll);
      expect(selectAll).toBeChecked();
      expect(selectAll).toHaveAccessibleName('Select all rows');
      rowBoxes.forEach((box) => expect(box).toHaveAccessibleName('Select row'));
    });

    it('names row selection controls with rowSelectionLabel', () => {
      const { rerender } = render(
        <Table<Person>
          id="t-sel-custom"
          data={data}
          columns={columns}
          enableRowSelection
          rowSelectionLabel={(row) => `Select ${row.original.name}`}
        />
      );
      expect(screen.getByRole('checkbox', { name: 'Select Anna' })).toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: 'Select Jüri' })).toBeInTheDocument();

      rerender(
        <Table<Person>
          id="t-sel-custom"
          data={data}
          columns={columns}
          enableRowSelection
          selectionMode="single"
          rowSelectionLabel={(row) => `Select ${row.original.name}`}
        />
      );
      expect(screen.getByRole('radio', { name: 'Select Anna' })).toBeInTheDocument();
    });

    it('select-all toggles every row', () => {
      render(<Table<Person> id="t-sel-all" data={data} columns={columns} enableRowSelection />);

      const [selectAll, ...rowBoxes] = screen.getAllByRole('checkbox');
      fireEvent.click(selectAll);

      rowBoxes.forEach((box) => expect(box).toBeChecked());
    });

    it('paints the `--selected` background on selected rows by default', () => {
      const { container } = render(<Table<Person> id="t-sel-bg" data={data} columns={columns} enableRowSelection />);
      const checkboxes = screen.getAllByRole('checkbox');
      fireEvent.click(checkboxes[1]);
      expect(container.querySelector('.tedi-table__row--selected')).toBeInTheDocument();
    });

    it('skips the selected-row background when `highlightSelectedRows` is false (checkbox still tracks state)', () => {
      const { container } = render(
        <Table<Person>
          id="t-sel-no-bg"
          data={data}
          columns={columns}
          enableRowSelection
          highlightSelectedRows={false}
        />
      );
      const checkboxes = screen.getAllByRole('checkbox');
      fireEvent.click(checkboxes[1]);
      expect(checkboxes[1]).toBeChecked();
      expect(container.querySelector('.tedi-table__row--selected')).not.toBeInTheDocument();
    });

    it('renders radios and omits the select-all header when selectionMode is "single"', () => {
      render(
        <Table<Person> id="t-sel-single" data={data} columns={columns} enableRowSelection selectionMode="single" />
      );

      expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
      const radios = screen.getAllByRole('radio');
      // 1 radio per data row, no select-all in the header
      expect(radios).toHaveLength(data.length);
    });

    it('limits selection to one row at a time in single mode', () => {
      const onStateChange = jest.fn();
      render(
        <Table<Person>
          id="t-sel-single-one"
          data={data}
          columns={columns}
          enableRowSelection
          selectionMode="single"
          onStateChange={onStateChange}
        />
      );

      const radios = screen.getAllByRole('radio');
      fireEvent.click(radios[0]);
      expect(radios[0]).toBeChecked();

      fireEvent.click(radios[1]);
      expect(radios[1]).toBeChecked();
      expect(radios[0]).not.toBeChecked();

      const lastCall = onStateChange.mock.calls.at(-1)?.[0];
      expect(Object.keys(lastCall?.rowSelection ?? {})).toHaveLength(1);
    });
  });

  describe('expansion', () => {
    it('renders the expand column + sub-component when renderSubComponent is provided', () => {
      render(
        <Table<Person>
          id="t-exp"
          data={data}
          columns={columns}
          renderSubComponent={(row) => <span>details for {row.original.name}</span>}
        />
      );

      const toggle = screen.getAllByRole('button', { name: 'Row details' })[0];
      expect(toggle).toHaveAttribute('aria-expanded', 'false');
      fireEvent.click(toggle);

      expect(screen.getByText(/details for Anna/)).toBeInTheDocument();
      expect(toggle).toHaveAccessibleName('Row details');
      expect(toggle).toHaveAttribute('aria-expanded', 'true');

      fireEvent.click(toggle);
      expect(screen.queryByText(/details for Anna/)).not.toBeInTheDocument();
    });

    it('does not turn open sub-component rows into landmarks', () => {
      render(
        <Table<Person>
          id="t-exp-landmarks"
          data={data}
          columns={columns}
          renderSubComponent={(row) => <span>details for {row.original.name}</span>}
          defaultState={{ expanded: true }}
        />
      );

      expect(screen.getByText(/details for Anna/)).toBeInTheDocument();
      expect(screen.getByText(/details for Jüri/)).toBeInTheDocument();
      expect(screen.queryAllByRole('region')).toHaveLength(0);
    });

    it('renders the sub-component only for rows that can expand when expanded is true', () => {
      render(
        <Table<Person>
          id="t-exp-all"
          data={data}
          columns={columns}
          renderSubComponent={(row) => <span>details for {row.original.name}</span>}
          getRowCanExpand={(row) => row.original.name === 'Anna'}
          defaultState={{ expanded: true }}
        />
      );

      expect(screen.getByText(/details for Anna/)).toBeInTheDocument();
      expect(screen.queryByText(/details for Jüri/)).not.toBeInTheDocument();
    });
  });

  describe('expandTrigger="row"', () => {
    interface NestedPerson extends Person {
      subRows?: NestedPerson[];
    }
    const nested: NestedPerson[] = [
      { id: '1', name: 'Anna', role: 'Engineer', subRows: [{ id: '1-1', name: 'Anna Jr', role: 'Intern' }] },
      { id: '2', name: 'Jüri', role: 'Designer' },
    ];

    it('toggles an expandable row when the row body is clicked', () => {
      render(
        <Table<NestedPerson>
          id="t-exp-row"
          data={nested}
          columns={columns}
          getSubRows={(row) => row.subRows}
          expandTrigger="row"
        />
      );

      expect(screen.queryByRole('cell', { name: 'Anna Jr' })).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('cell', { name: 'Anna' }));
      expect(screen.getByRole('cell', { name: 'Anna Jr' })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('cell', { name: 'Anna' }));
      expect(screen.queryByRole('cell', { name: 'Anna Jr' })).not.toBeInTheDocument();
    });

    it('toggles via Enter / Space when the row is focused', () => {
      render(
        <Table<NestedPerson>
          id="t-exp-row-kbd"
          data={nested}
          columns={columns}
          getSubRows={(row) => row.subRows}
          expandTrigger="row"
        />
      );

      const annaRow = screen.getByRole('cell', { name: 'Anna' }).closest('tr') as HTMLTableRowElement;
      fireEvent.keyDown(annaRow, { key: 'Enter' });
      expect(screen.getByRole('cell', { name: 'Anna Jr' })).toBeInTheDocument();
      fireEvent.keyDown(annaRow, { key: ' ' });
      expect(screen.queryByRole('cell', { name: 'Anna Jr' })).not.toBeInTheDocument();
    });

    it('makes only expandable rows interactive', () => {
      render(
        <Table<NestedPerson>
          id="t-exp-row-roles"
          data={nested}
          columns={columns}
          getSubRows={(row) => row.subRows}
          expandTrigger="row"
        />
      );

      // Anna can expand → her row is exposed as a button; Jüri cannot, so his row stays a plain row.
      expect(screen.getByRole('cell', { name: 'Anna' }).closest('tr')).toHaveAttribute('role', 'button');
      expect(screen.getByRole('cell', { name: 'Jüri' }).closest('tr')).not.toHaveAttribute('role', 'button');
    });

    it('exposes the row as a disclosure (aria-expanded toggles) with no nested interactive control', () => {
      render(
        <Table<NestedPerson>
          id="t-exp-row-aria"
          data={nested}
          columns={columns}
          getSubRows={(row) => row.subRows}
          expandTrigger="row"
        />
      );

      const annaRow = screen.getByRole('cell', { name: 'Anna' }).closest('tr') as HTMLTableRowElement;
      expect(annaRow).toHaveAttribute('aria-expanded', 'false');
      // The whole row is the control, so the in-cell indicator must not be a nested interactive element.
      expect(within(annaRow).queryByRole('button')).toBeNull();

      fireEvent.click(annaRow);
      expect(annaRow).toHaveAttribute('aria-expanded', 'true');
    });

    it('points the row’s aria-controls at the disclosed panel when renderSubComponent is used', () => {
      render(
        <Table<Person>
          id="t-exp-row-controls"
          data={data}
          columns={columns}
          renderSubComponent={(row) => <span>details for {row.original.name}</span>}
          expandTrigger="row"
        />
      );

      const annaRow = screen.getByRole('cell', { name: 'Anna' }).closest('tr') as HTMLTableRowElement;
      const panelId = annaRow.getAttribute('aria-controls');
      expect(panelId).toBeTruthy();

      fireEvent.click(annaRow);
      expect(screen.getByText(/details for Anna/)).toBeInTheDocument();
      expect(document.getElementById(panelId as string)).toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('names a blank header from meta.label', () => {
      const withActions: ColumnDef<Person>[] = [
        ...columns,
        { id: 'actions', header: '', meta: { label: 'Tegevused' }, cell: () => <button>Edit</button> },
      ];
      render(<Table<Person> id="t-blank-header" data={data} columns={withActions} />);

      expect(screen.getByRole('columnheader', { name: 'Tegevused' })).toBeInTheDocument();
    });

    it('leaves a blank header without meta.label unnamed instead of using the column id', () => {
      const withActions: ColumnDef<Person>[] = [
        ...columns,
        { id: 'actions', header: '', cell: () => <button>Edit</button> },
      ];
      render(<Table<Person> id="t-blank-header-unnamed" data={data} columns={withActions} />);

      const headers = screen.getAllByRole('columnheader');
      const actionsHeader = headers[headers.length - 1];
      expect(actionsHeader).not.toHaveAttribute('aria-label');
      expect(actionsHeader).toBeEmptyDOMElement();
      expect(screen.queryByRole('columnheader', { name: 'actions' })).not.toBeInTheDocument();
    });

    it('names the built-in expand column header', () => {
      render(
        <Table<Person>
          id="t-expand-header"
          data={data}
          columns={columns}
          renderSubComponent={(row) => <span>{row.original.name}</span>}
        />
      );

      // `getLabel` returns the i18n key verbatim without a LabelProvider, so the resolved name is the key.
      expect(screen.getByRole('columnheader', { name: 'table.expand-column' })).toBeInTheDocument();
    });

    describe('meta.rowHeader', () => {
      const rowHeaderColumns: ColumnDef<Person>[] = [
        { id: 'name', header: 'Name', accessorKey: 'name', meta: { rowHeader: true } },
        { id: 'role', header: 'Role', accessorKey: 'role' },
      ];

      it('renders the row-header column body cells as th scope=row and the rest as td', () => {
        const { container } = render(<Table<Person> id="t-row-header" data={data} columns={rowHeaderColumns} />);

        const rows = container.querySelectorAll('tbody > tr');
        expect(rows).toHaveLength(data.length);
        rows.forEach((row) => {
          const [nameCell, roleCell] = Array.from(row.children);
          expect(nameCell.tagName).toBe('TH');
          expect(nameCell).toHaveAttribute('scope', 'row');
          expect(nameCell).toHaveClass('tedi-table__cell');
          expect(roleCell.tagName).toBe('TD');
          expect(roleCell).not.toHaveAttribute('scope');
        });
        expect(screen.getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual(['Anna', 'Jüri']);
      });

      it('keeps the row-header column header cell a column header', () => {
        render(<Table<Person> id="t-row-header-col" data={data} columns={rowHeaderColumns} />);

        expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('scope', 'col');
      });

      it('renders every body cell as td without the option', () => {
        render(<Table<Person> id="t-no-row-header" data={data} columns={columns} />);

        expect(screen.queryAllByRole('rowheader')).toHaveLength(0);
      });

      it('keeps the select column as td', () => {
        const { container } = render(
          <Table<Person> id="t-row-header-sel" data={data} columns={rowHeaderColumns} enableRowSelection />
        );

        const [selectCell, nameCell] = Array.from(container.querySelector('tbody > tr')?.children ?? []);
        expect(selectCell.tagName).toBe('TD');
        expect(nameCell.tagName).toBe('TH');
      });

      it('gives a sticky row-header th the body-cell classes the sticky styles target', () => {
        const { container } = render(
          <Table<Person> id="t-row-header-sticky" data={data} columns={rowHeaderColumns} stickyFirstColumn />
        );

        expect(container.querySelector('[data-name="tedi-table"]')?.className).toContain('--sticky-first-column');
        const nameCell = container.querySelector('tbody > tr')?.firstElementChild;
        expect(nameCell?.tagName).toBe('TH');
        expect(nameCell).toHaveClass('tedi-table__cell');
        expect(nameCell).not.toHaveClass('tedi-table__header-cell');
      });

      it('renders one spanning th for a grouped row-header column', () => {
        const grouped: Person[] = [
          { id: 'a', name: 'Anna', role: 'Engineer' },
          { id: 'b', name: 'Anna', role: 'Designer' },
          { id: 'c', name: 'Bob', role: 'Designer' },
        ];
        const groupedColumns: ColumnDef<Person>[] = [
          {
            id: 'name',
            header: 'Name',
            accessorKey: 'name',
            meta: { rowHeader: true, rowSpan: groupRowSpan(grouped, (row) => row.name) },
          },
          { id: 'role', header: 'Role', accessorKey: 'role' },
        ];
        const { container } = render(<Table<Person> id="t-row-header-span" data={grouped} columns={groupedColumns} />);

        const rows = container.querySelectorAll('tbody > tr');
        const rowHeaders = Array.from(rows).map((row) => row.querySelectorAll('th'));
        expect(rowHeaders[0]).toHaveLength(1);
        expect(rowHeaders[0][0]).toHaveAttribute('scope', 'row');
        expect(rowHeaders[0][0]).toHaveAttribute('rowspan', '2');
        expect(rowHeaders[1]).toHaveLength(0);
        expect(rows[1].children).toHaveLength(1);
        expect(rowHeaders[2][0]).not.toHaveAttribute('rowspan');
      });
    });

    it('makes the scroll wrapper keyboard-focusable', () => {
      const { container } = render(<Table<Person> id="t-scroll" data={data} columns={columns} />);

      expect(container.querySelector('.tedi-table__scroll')).toHaveAttribute('tabindex', '0');
    });
  });

  describe('paginateExpandedRows', () => {
    interface NestedPerson extends Person {
      subRows?: NestedPerson[];
    }
    // Page size 2: page 1 holds the top-level Alpha + Bravo, page 2 holds Charlie.
    // Alpha has two children.
    const nested: NestedPerson[] = [
      {
        id: 'A',
        name: 'Alpha',
        role: 'R',
        subRows: [
          { id: 'A1', name: 'Alpha-1', role: 'R' },
          { id: 'A2', name: 'Alpha-2', role: 'R' },
        ],
      },
      { id: 'B', name: 'Bravo', role: 'R' },
      { id: 'C', name: 'Charlie', role: 'R' },
    ];

    it('keeps a parent’s expanded children on its page without pushing siblings off (default)', () => {
      render(
        <Table<NestedPerson>
          id="t-pag-exp-default"
          data={nested}
          columns={columns}
          getSubRows={(row) => row.subRows}
          pagination={{ pageSize: 2, pageSizeOptions: [2, 5] }}
        />
      );

      expect(screen.getByRole('cell', { name: 'Alpha' })).toBeInTheDocument();
      expect(screen.getByRole('cell', { name: 'Bravo' })).toBeInTheDocument();

      fireEvent.click(screen.getAllByRole('button', { name: 'Row details' })[0]);

      // Both children render on the same page and Bravo is NOT pushed to page 2.
      expect(screen.getByRole('cell', { name: 'Alpha-1' })).toBeInTheDocument();
      expect(screen.getByRole('cell', { name: 'Alpha-2' })).toBeInTheDocument();
      expect(screen.getByRole('cell', { name: 'Bravo' })).toBeInTheDocument();
    });

    it('splits children across pages when paginateExpandedRows is true (TanStack default)', () => {
      render(
        <Table<NestedPerson>
          id="t-pag-exp-true"
          data={nested}
          columns={columns}
          getSubRows={(row) => row.subRows}
          paginateExpandedRows
          pagination={{ pageSize: 2, pageSizeOptions: [2, 5] }}
        />
      );

      fireEvent.click(screen.getAllByRole('button', { name: 'Row details' })[0]);

      // Children now occupy page slots: only the first child fits, the second
      // child and Bravo are pushed to page 2.
      expect(screen.getByRole('cell', { name: 'Alpha-1' })).toBeInTheDocument();
      expect(screen.queryByRole('cell', { name: 'Alpha-2' })).not.toBeInTheDocument();
      expect(screen.queryByRole('cell', { name: 'Bravo' })).not.toBeInTheDocument();
    });
  });

  describe('column filters', () => {
    it('filters rows based on the per-column filter input', () => {
      render(<Table<Person> id="t-filter" data={data} columns={columns} enableColumnFilters />);

      expect(screen.getByRole('cell', { name: 'Anna' })).toBeInTheDocument();
      expect(screen.getByRole('cell', { name: 'Jüri' })).toBeInTheDocument();

      fireEvent.change(screen.getByLabelText('Filter Name'), { target: { value: 'Anna' } });

      expect(screen.getByRole('cell', { name: 'Anna' })).toBeInTheDocument();
      expect(screen.queryByRole('cell', { name: 'Jüri' })).not.toBeInTheDocument();
    });

    it('resets the column filter from the clear button', () => {
      render(<Table<Person> id="t-filter-clear" data={data} columns={columns} enableColumnFilters />);

      fireEvent.change(screen.getByLabelText('Filter Name'), { target: { value: 'Anna' } });
      expect(screen.queryByRole('cell', { name: 'Jüri' })).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /clear/i }));

      expect(screen.getByLabelText('Filter Name')).toHaveValue('');
      expect(screen.getByRole('cell', { name: 'Jüri' })).toBeInTheDocument();
    });

    it('forwards meta.filterProps (e.g. maxLength) to the built-in column filter input', () => {
      const filterColumns: ColumnDef<Person>[] = [
        { id: 'name', header: 'Name', accessorKey: 'name', meta: { filterProps: { input: { maxLength: 40 } } } },
        { id: 'role', header: 'Role', accessorKey: 'role' },
      ];
      render(<Table<Person> id="t-filter-props" data={data} columns={filterColumns} enableColumnFilters />);

      expect(screen.getByLabelText('Filter Name')).toHaveAttribute('maxlength', '40');
      expect(screen.getByLabelText('Filter Name')).toBeInTheDocument();
    });
  });

  describe('footer', () => {
    it('renders a tfoot when any column defines footer', () => {
      const withFooter: typeof columns = [
        { id: 'name', header: 'Name', accessorKey: 'name', footer: 'Total' },
        { id: 'role', header: 'Role', accessorKey: 'role' },
      ];
      render(<Table<Person> id="t-foot" data={data} columns={withFooter} />);

      const foot = document.querySelector('tfoot');
      expect(foot).toBeInTheDocument();
      expect(foot).toHaveTextContent('Total');
    });

    it('omits the tfoot entirely when no column defines footer', () => {
      render(<Table<Person> id="t-nofoot" data={data} columns={columns} />);
      expect(document.querySelector('tfoot')).not.toBeInTheDocument();
    });
  });

  describe('pagination', () => {
    const many: Person[] = Array.from({ length: 7 }, (_, index) => ({
      id: String(index + 1),
      name: `Person ${index + 1}`,
      role: 'Tester',
    }));

    it('renders the pagination bar with the next button and current page marker', () => {
      render(<Table<Person> id="t-page" data={many} columns={columns} pagination={{ pageSize: 3 }} />);

      expect(screen.getByRole('navigation', { name: 'Pages' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');
      // The Table does not set `showPrevNextButtons`, so the disabled Previous arrow is
      // dropped on the first page (compact default); only the enabled Next arrow renders.
      expect(screen.queryByRole('button', { name: /Previous page/i })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Next page/i })).toBeEnabled();
      expect(screen.getByText('7 results')).toBeInTheDocument();
    });

    it('navigates forward + backward between pages', () => {
      render(<Table<Person> id="t-page-nav" data={many} columns={columns} pagination={{ pageSize: 3 }} />);

      expect(screen.getByRole('cell', { name: 'Person 1' })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Next page/i }));
      expect(screen.getByRole('button', { name: 'Page 2' })).toBeInTheDocument();
      expect(screen.getByRole('cell', { name: 'Person 4' })).toBeInTheDocument();
      expect(screen.queryByRole('cell', { name: 'Person 1' })).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Previous page/i }));
      expect(screen.getByRole('button', { name: 'Page 1' })).toBeInTheDocument();
      expect(screen.getByRole('cell', { name: 'Person 1' })).toBeInTheDocument();
    });

    it('changes page size via the selector and keeps the new page in the viewport', async () => {
      render(
        <Table<Person>
          id="t-page-size"
          data={many}
          columns={columns}
          pagination={{ pageSize: 3, pageSizeOptions: [3, 5] }}
        />
      );

      const combobox = screen.getByRole('combobox', { name: /Page size/i });

      await act(async () => {
        combobox.focus();
        fireEvent.keyDown(combobox, { key: 'ArrowDown', code: 'ArrowDown' });
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      fireEvent.click(screen.getByText('5'));

      expect(screen.getByRole('cell', { name: 'Person 5' })).toBeInTheDocument();
    });

    it('hides the page-size selector when pageSizeOptions is false', () => {
      const { container } = render(
        <Table<Person>
          id="t-page-no-select"
          data={many}
          columns={columns}
          pagination={{ pageSize: 3, pageSizeOptions: false }}
        />
      );

      // The page-jump Select (mobile collapse) is always in the DOM but
      // hidden via CSS at desktop widths, so target the page-size select
      // directly by its id prefix.
      expect(container.querySelector('[id^="tedi-pagination-page-size-"]')).not.toBeInTheDocument();
    });

    it('omits the pagination bar when pagination is not enabled', () => {
      render(<Table<Person> id="t-no-page" data={data} columns={columns} />);
      expect(screen.queryByRole('navigation', { name: 'Pages' })).not.toBeInTheDocument();
    });
  });

  describe('server-side mode', () => {
    it('uses the supplied pageCount and rowCount instead of local row math', () => {
      // Two rows on the current page, server says there are 50 total —
      // local math would compute 1 page / 2 results, but the manual props
      // override.
      render(
        <Table<Person>
          id="t-manual"
          data={data}
          columns={columns}
          pagination={{ pageSize: 10, pageSizeOptions: false }}
          manualPagination
          pageCount={5}
          rowCount={50}
        />
      );

      // The "results" total in the pagination footer should reflect the
      // server-supplied rowCount (50), not the local 2-row count.
      expect(screen.getByText(/50/)).toBeInTheDocument();
    });

    it('does not re-sort the rows locally when manualSorting is true', () => {
      // Pass rows already in the order the "server" returned them (Charlie,
      // Alice, Bob). With local sorting they would be re-ordered when sort
      // state changes; with manualSorting they stay as-is.
      const orderedData: Person[] = [
        { id: '1', name: 'Charlie', role: 'Engineer' },
        { id: '2', name: 'Alice', role: 'Engineer' },
        { id: '3', name: 'Bob', role: 'Engineer' },
      ];

      render(
        <Table<Person>
          id="t-manual-sort"
          data={orderedData}
          columns={[{ id: 'name', header: 'Name', accessorKey: 'name' }]}
          manualSorting
          state={{ sorting: [{ id: 'name', desc: false }] }}
        />
      );

      const cells = screen.getAllByRole('cell');
      expect(cells[0]).toHaveTextContent('Charlie');
      expect(cells[1]).toHaveTextContent('Alice');
      expect(cells[2]).toHaveTextContent('Bob');
    });
  });

  describe('meta.sortable shorthand', () => {
    const sortData: Person[] = [
      { id: '1', name: 'Charlie', role: 'Engineer' },
      { id: '2', name: 'Alice', role: 'Designer' },
      { id: '3', name: 'Bob', role: 'Manager' },
    ];
    const firstName = () =>
      screen.getAllByRole('cell').filter((c) => /Charlie|Alice|Bob/.test(c.textContent ?? ''))[0].textContent;

    it('makes a string header the sort button and cycles asc, desc, off', () => {
      render(
        <Table<Person>
          id="t-short"
          data={sortData}
          columns={[
            { id: 'name', header: 'Name', accessorKey: 'name', meta: { sortable: true } },
            { id: 'role', header: 'Role', accessorKey: 'role' },
          ]}
        />
      );
      const th = screen.getByRole('columnheader', { name: 'Name' });
      const button = within(th).getByRole('button', { name: 'Name' });
      expect(th).toHaveAttribute('aria-sort', 'none');
      expect(screen.queryByRole('button', { name: 'Role' })).not.toBeInTheDocument();

      fireEvent.click(button);
      expect(th).toHaveAttribute('aria-sort', 'ascending');
      expect(firstName()).toBe('Alice');
      fireEvent.click(button);
      expect(th).toHaveAttribute('aria-sort', 'descending');
      expect(firstName()).toBe('Charlie');
      fireEvent.click(button);
      expect(th).toHaveAttribute('aria-sort', 'none');
    });

    it('keeps a custom header and adds an icon-only sort button named by table.sort', () => {
      render(
        <Table<Person>
          id="t-short-custom"
          data={sortData}
          columns={[
            {
              id: 'name',
              header: () => <span>Name</span>,
              accessorKey: 'name',
              meta: { sortable: true, label: 'Name' },
            },
          ]}
        />
      );
      const button = screen.getByRole('button', { name: 'Sort by Name ascending' });
      fireEvent.click(button);
      expect(firstName()).toBe('Alice');
      expect(screen.getByRole('button', { name: 'Sort by Name descending' })).toBeInTheDocument();
    });

    it('falls back to the column id for the icon-only button name', () => {
      render(
        <Table<Person>
          id="t-short-id"
          data={sortData}
          columns={[{ id: 'name', header: () => <span>Name</span>, accessorKey: 'name', meta: { sortable: true } }]}
        />
      );
      expect(screen.getByRole('button', { name: 'Sort by name ascending' })).toBeInTheDocument();
    });

    it('starts a numeric column in ascending order', () => {
      const numeric = [
        { id: '1', name: 'A', role: '10' },
        { id: '2', name: 'B', role: '30' },
        { id: '3', name: 'C', role: '20' },
      ].map((row) => ({ ...row, age: Number(row.role) }));
      render(
        <Table<(typeof numeric)[number]>
          id="t-short-num"
          data={numeric}
          columns={[
            { id: 'name', header: 'Name', accessorKey: 'name' },
            { id: 'age', header: 'Age', accessorKey: 'age', meta: { sortable: true } },
          ]}
        />
      );
      const order = () =>
        screen
          .getAllByRole('cell')
          .map((c) => c.textContent)
          .filter((t) => /^[ABC]$/.test(t ?? ''));
      expect(order()).toEqual(['A', 'B', 'C']);

      fireEvent.click(screen.getByRole('button', { name: 'Age' }));
      expect(screen.getByRole('columnheader', { name: 'Age' })).toHaveAttribute('aria-sort', 'ascending');
      expect(order()).toEqual(['A', 'C', 'B']);
    });

    it('names the sort button of a blank header from the sort label', () => {
      render(
        <Table<Person>
          id="t-short-blank"
          data={sortData}
          columns={[{ id: 'name', header: '', accessorKey: 'name', meta: { sortable: true, label: 'Name' } }]}
        />
      );
      const button = screen.getByRole('button', { name: 'Sort by Name ascending' });
      fireEvent.click(button);
      expect(firstName()).toBe('Alice');
    });

    it('renders no sort button when sorting is disabled for the column', () => {
      render(
        <Table<Person>
          id="t-short-off"
          data={sortData}
          columns={[
            { id: 'name', header: 'Name', accessorKey: 'name', enableSorting: false, meta: { sortable: true } },
          ]}
        />
      );
      expect(screen.queryByRole('button', { name: 'Name' })).not.toBeInTheDocument();
    });
  });

  describe('meta.filterable popover', () => {
    const filterData: Person[] = [
      { id: '1', name: 'Charlie', role: 'Engineer' },
      { id: '2', name: 'Alice', role: 'Designer' },
      { id: '3', name: 'Bob', role: 'Manager' },
    ];
    const nameCol = (meta: TableColumnMeta<Person>): ColumnDef<Person>[] => [
      { id: 'name', header: 'Name', accessorKey: 'name', filterFn: 'includesString', meta },
    ];
    const names = () =>
      screen
        .getAllByRole('cell')
        .map((c) => c.textContent)
        .filter((t) => /Charlie|Alice|Bob/.test(t ?? ''));
    const trigger = () => screen.getByRole('button', { name: /^Filter Name/ });
    const openPopover = () => fireEvent.click(trigger());
    const type = (value: string) => fireEvent.change(screen.getByRole('textbox'), { target: { value } });
    const apply = () => fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    it('opens a popover from an icon-only button and filters on apply', () => {
      render(<Table<Person> id="t-pop" data={filterData} columns={nameCol({ filterable: true })} />);
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

      openPopover();
      type('ali');
      expect(names()).toHaveLength(3);
      apply();

      expect(names()).toEqual(['Alice']);
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });

    it('names the popover dialog after the column', () => {
      render(<Table<Person> id="t-pop-dialog" data={filterData} columns={nameCol({ filterable: true })} />);
      openPopover();
      expect(screen.getByRole('dialog', { name: 'Filter Name' })).toBeInTheDocument();
    });

    it('clear removes the applied filter and closes', () => {
      render(<Table<Person> id="t-pop-clear" data={filterData} columns={nameCol({ filterable: true })} />);
      openPopover();
      type('ali');
      apply();
      expect(names()).toEqual(['Alice']);

      openPopover();
      fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

      expect(names()).toHaveLength(3);
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });

    it('cancel keeps the applied filter and discards the draft', () => {
      render(
        <Table<Person>
          id="t-pop-cancel"
          data={filterData}
          columns={nameCol({ filterable: true })}
          filterActions={['cancel', 'apply']}
        />
      );
      openPopover();
      type('ali');
      apply();
      openPopover();
      type('bob');
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      expect(names()).toEqual(['Alice']);

      openPopover();
      expect(screen.getByRole('textbox')).toHaveValue('ali');
    });

    it('keeps an unapplied draft between visits unless clearOnClose is set', () => {
      const { unmount } = render(
        <Table<Person> id="t-pop-keep" data={filterData} columns={nameCol({ filterable: true })} />
      );
      openPopover();
      type('bob');
      openPopover();
      openPopover();
      expect(screen.getByRole('textbox')).toHaveValue('bob');
      unmount();

      render(
        <Table<Person> id="t-pop-reset" data={filterData} columns={nameCol({ filterable: { clearOnClose: true } })} />
      );
      openPopover();
      type('bob');
      openPopover();
      openPopover();
      expect(screen.getByRole('textbox')).toHaveValue('');
    });

    it('orders footer buttons per column and hides the footer for an empty list', () => {
      const { unmount } = render(
        <Table<Person>
          id="t-pop-actions"
          data={filterData}
          columns={nameCol({ filterable: { actions: ['apply', 'cancel', 'apply'] } })}
        />
      );
      openPopover();
      const footer = within(screen.getByRole('dialog')).getAllByRole('button');
      expect(footer.map((b) => b.textContent)).toEqual(['Apply', 'Cancel']);
      unmount();

      render(<Table<Person> id="t-pop-none" data={filterData} columns={nameCol({ filterable: { actions: [] } })} />);
      openPopover();
      expect(within(screen.getByRole('dialog')).queryByRole('button')).not.toBeInTheDocument();
    });

    it('hands apply, clear and cancel to custom filter content', () => {
      render(
        <Table<Person>
          id="t-pop-custom"
          data={filterData}
          columns={nameCol({
            filterable: { actions: [] },
            filterContent: ({ setValue, apply: applyDraft }) => (
              <button
                type="button"
                onClick={() => {
                  setValue('bob');
                  applyDraft();
                }}
              >
                Only Bob
              </button>
            ),
          })}
        />
      );
      openPopover();
      fireEvent.click(screen.getByRole('button', { name: 'Only Bob' }));
      expect(names()).toEqual(['Bob']);
      expect(screen.queryByRole('button', { name: 'Only Bob' })).not.toBeInTheDocument();
    });

    it('stores a function-valued filter instead of calling it', () => {
      const onlyBob = (name: string) => name === 'Bob';
      render(
        <Table<Person>
          id="t-pop-fn"
          data={filterData}
          columns={[
            {
              id: 'name',
              header: 'Name',
              accessorKey: 'name',
              filterFn: (row, id, value: (name: string) => boolean) => value(row.getValue(id)),
              meta: {
                filterable: { actions: [] },
                filterContent: ({ setValue, apply: applyDraft }) => (
                  <button
                    type="button"
                    onClick={() => {
                      setValue(onlyBob);
                      applyDraft();
                    }}
                  >
                    Predicate
                  </button>
                ),
              } satisfies TableColumnMeta<Person>,
            },
          ]}
        />
      );
      openPopover();
      fireEvent.click(screen.getByRole('button', { name: 'Predicate' }));
      expect(names()).toEqual(['Bob']);
    });

    it('realigns the draft when a controlled filter value changes to an equal-looking value', () => {
      const columns: ColumnDef<Person>[] = [
        {
          id: 'role',
          header: 'Role',
          accessorKey: 'role',
          filterFn: () => true,
          meta: {
            filterable: true,
            label: 'Name',
            filterContent: ({ value }) => <span>{Array.from(value as Set<string>).join(',')}</span>,
          } satisfies TableColumnMeta<Person>,
        },
      ];
      const stateWith = (...statuses: string[]) => ({
        columnFilters: [{ id: 'role', value: new Set(statuses) }],
      });
      const { rerender } = render(
        <Table<Person> id="t-pop-set" data={filterData} columns={columns} state={stateWith('Open')} />
      );
      openPopover();
      expect(screen.getByText('Open')).toBeInTheDocument();
      openPopover();

      rerender(<Table<Person> id="t-pop-set" data={filterData} columns={columns} state={stateWith('Closed')} />);
      openPopover();
      expect(screen.getByText('Closed')).toBeInTheDocument();
    });

    it('filters a numeric column by the typed text with the default text popover', () => {
      const ages = [
        { id: '1', name: 'A', age: 1 },
        { id: '2', name: 'B', age: 2 },
        { id: '3', name: 'C', age: 12 },
      ];
      render(
        <Table<(typeof ages)[number]>
          id="t-pop-num"
          data={ages}
          columns={[
            { id: 'name', header: 'Name', accessorKey: 'name' },
            { id: 'age', header: 'Age', accessorKey: 'age', meta: { filterable: true } },
          ]}
        />
      );
      fireEvent.click(screen.getByRole('button', { name: /^Filter Age/ }));
      fireEvent.change(screen.getByRole('textbox'), { target: { value: '12' } });
      apply();
      expect(
        screen
          .getAllByRole('cell')
          .map((c) => c.textContent)
          .filter((t) => /^[ABC]$/.test(t ?? ''))
      ).toEqual(['C']);
    });

    it('does not reuse an existing element id for the default filter field', () => {
      render(
        <>
          <input id="name-filter" aria-label="Unrelated" />
          <Table<Person> id="t-pop-id" data={filterData} columns={nameCol({ filterable: true })} />
        </>
      );
      openPopover();
      const field = screen.getByRole('textbox', { name: 'Filter Name' });
      expect(field.id).not.toBe('name-filter');
    });

    it('shows the applied filter on the trigger, in its fill, class and accessible name', () => {
      render(<Table<Person> id="t-pop-active" data={filterData} columns={nameCol({ filterable: true })} />);
      const filledIcon = () => trigger().querySelector('[class*="filled"]');
      expect(trigger().className).not.toMatch(/selected/);
      expect(filledIcon()).toBeNull();
      expect(trigger()).toHaveAccessibleName('Filter Name');

      openPopover();
      type('ali');
      apply();

      expect(trigger().className).toMatch(/selected/);
      expect(filledIcon()).not.toBeNull();
      expect(trigger()).toHaveAccessibleName('Filter Name, applied');
    });

    it('sits next to the sort button for the same column', () => {
      render(
        <Table<Person> id="t-pop-sort" data={filterData} columns={nameCol({ filterable: true, sortable: true })} />
      );
      expect(screen.getByRole('button', { name: 'Name' })).toBeInTheDocument();
      expect(trigger()).toBeInTheDocument();
    });

    it('keeps the filter button on a blank header that has a label', () => {
      render(
        <Table<Person>
          id="t-pop-blank"
          data={filterData}
          columns={[{ id: 'name', header: '', accessorKey: 'name', meta: { filterable: true, label: 'Name' } }]}
        />
      );
      expect(trigger()).toBeInTheDocument();
    });

    it('renders no filter button when filtering is disabled for the column', () => {
      render(
        <Table<Person>
          id="t-pop-off"
          data={filterData}
          columns={[
            { id: 'name', header: 'Name', accessorKey: 'name', enableColumnFilter: false, meta: { filterable: true } },
          ]}
        />
      );
      expect(within(screen.getByRole('columnheader')).queryByRole('button')).not.toBeInTheDocument();
    });
  });

  describe('sorting & column-order handlers', () => {
    const sortableColumns: ColumnDef<Person>[] = [
      {
        id: 'name',
        header: ({ column }) => (
          <button type="button" onClick={column.getToggleSortingHandler()}>
            Name
          </button>
        ),
        accessorKey: 'name',
      },
      { id: 'role', header: 'Role', accessorKey: 'role' },
    ];

    it('reorders rows when a sortable header toggles sort (function-updater path)', () => {
      const sortable: Person[] = [
        { id: '1', name: 'Charlie', role: 'Engineer' },
        { id: '2', name: 'Alice', role: 'Designer' },
        { id: '3', name: 'Bob', role: 'Manager' },
      ];

      render(<Table<Person> id="t-sort" data={sortable} columns={sortableColumns} />);

      // Initial order: Charlie, Alice, Bob.
      let nameCells = screen.getAllByRole('cell').filter((c) => /Charlie|Alice|Bob/.test(c.textContent ?? ''));
      expect(nameCells[0]).toHaveTextContent('Charlie');

      fireEvent.click(screen.getByRole('button', { name: 'Name' }));

      // After ascending sort: Alice, Bob, Charlie.
      nameCells = screen.getAllByRole('cell').filter((c) => /Charlie|Alice|Bob/.test(c.textContent ?? ''));
      expect(nameCells[0]).toHaveTextContent('Alice');
      expect(nameCells[1]).toHaveTextContent('Bob');
      expect(nameCells[2]).toHaveTextContent('Charlie');
    });

    it('fires onColumnOrderChange when the consumer reorders columns via the table instance', () => {
      const onStateChange = jest.fn();

      const ReorderTrigger = () => {
        const { table } = useTableContext<Person>();
        useEffect(() => {
          table.setColumnOrder(['role', 'name']);
        }, [table]);
        return null;
      };

      render(
        <Table<Person> id="t-col-order" data={data} columns={columns} onStateChange={onStateChange}>
          <ReorderTrigger />
        </Table>
      );

      const orders = onStateChange.mock.calls
        .map((args) => (args[0] as TableState).columnOrder)
        .filter((order): order is string[] => Array.isArray(order));
      expect(orders).toContainEqual(['role', 'name']);
    });
  });

  describe('keyboard reordering', () => {
    it('renders a polite live region when reordering is enabled', () => {
      const { container } = render(<Table<Person> id="t-kb-live" data={data} columns={columns} reorderableColumns />);
      expect(container.querySelector('[aria-live="polite"]')).toBeInTheDocument();
    });

    it('describes the drag handles with the reorder instructions', () => {
      render(<Table<Person> id="t-kb-desc" data={data} columns={columns} reorderableColumns reorderableRows />);

      expect(screen.getByRole('button', { name: 'Drag column Name' })).toHaveAccessibleDescription(
        'Column reorder instructions'
      );
      screen
        .getAllByRole('button', { name: 'Drag row' })
        .forEach((handle) => expect(handle).toHaveAccessibleDescription('Row reorder instructions'));
    });

    it('reorders a column with the keyboard (pick up → ArrowRight → drop)', () => {
      const onStateChange = jest.fn();
      render(
        <Table<Person> id="t-kb-col" data={data} columns={columns} reorderableColumns onStateChange={onStateChange} />
      );

      const handle = screen.getByRole('button', { name: 'Drag column Name' });
      handle.focus();
      fireEvent.keyDown(handle, { key: ' ' });
      expect(handle).toHaveAttribute('aria-pressed', 'true');
      fireEvent.keyDown(handle, { key: 'ArrowRight' });
      fireEvent.keyDown(handle, { key: ' ' });

      const orders = onStateChange.mock.calls
        .map((args) => (args[0] as TableState).columnOrder)
        .filter((order): order is string[] => Array.isArray(order));
      expect(orders).toContainEqual(['role', 'name']);
    });

    it('Escape cancels a column pickup and restores the original order', () => {
      render(<Table<Person> id="t-kb-cancel" data={data} columns={columns} reorderableColumns />);

      const handle = screen.getByRole('button', { name: 'Drag column Name' });
      handle.focus();
      fireEvent.keyDown(handle, { key: ' ' });
      fireEvent.keyDown(handle, { key: 'ArrowRight' });
      // Mid-move the order is Role, Name.
      expect(screen.getAllByRole('columnheader').map((h) => h.getAttribute('aria-label'))).toEqual(['Role', 'Name']);

      fireEvent.keyDown(handle, { key: 'Escape' });
      // After cancel it is restored to Name, Role.
      expect(screen.getAllByRole('columnheader').map((h) => h.getAttribute('aria-label'))).toEqual(['Name', 'Role']);
    });

    it('reorders a row with the keyboard via onRowDrop (pick up → ArrowDown)', () => {
      const onRowDrop = jest.fn();
      render(<Table<Person> id="t-kb-row" data={data} columns={columns} reorderableRows onRowDrop={onRowDrop} />);

      const handles = screen.getAllByRole('button', { name: 'Drag row' });
      handles[0].focus();
      fireEvent.keyDown(handles[0], { key: 'Enter' });
      expect(handles[0]).toHaveAttribute('aria-pressed', 'true');
      fireEvent.keyDown(handles[0], { key: 'ArrowDown' });

      expect(onRowDrop).toHaveBeenCalledWith(expect.objectContaining({ fromIndex: 0, toIndex: 1 }));
    });
  });

  describe('drag preview placement', () => {
    const dragRowAndGetPreviewParent = (tableId: string, container?: HTMLElement) => {
      let previewParent: Node | null = null;
      const dataTransfer = {
        setData: jest.fn(),
        setDragImage: jest.fn((element: Element) => {
          previewParent = element.parentNode;
        }),
        effectAllowed: '',
      };
      const table = <Table<Person> id={tableId} data={data} columns={columns} reorderableRows />;

      const view = render(container ? <StyleProvider containerElement={container}>{table}</StyleProvider> : table);
      const handle = within(view.container).getAllByRole('button', { name: 'Drag row' })[0];
      fireEvent.mouseDown(handle);
      fireEvent.dragStart(handle.closest('tr') as HTMLElement, { dataTransfer });
      fireEvent.dragEnd(handle.closest('tr') as HTMLElement, { dataTransfer });

      return previewParent;
    };

    it('appends the drag preview to document.body by default', () => {
      expect(dragRowAndGetPreviewParent('t-drag-body')).toBe(document.body);
    });

    it('appends the drag preview inside the StyleProvider container element', () => {
      const host = document.createElement('div');
      document.body.appendChild(host);
      const container = document.createElement('div');
      host.attachShadow({ mode: 'open' }).appendChild(container);

      expect(dragRowAndGetPreviewParent('t-drag-container', container)).toBe(container);
      host.remove();
    });
  });

  describe('expand column wrapper', () => {
    it('handles Enter / Space keydown on the toggle without crashing (stopPropagation path)', () => {
      render(
        <Table<Person>
          id="t-exp-keyboard"
          data={data}
          columns={columns}
          renderSubComponent={(row) => <span>details for {row.original.name}</span>}
        />
      );

      const toggle = screen.getAllByRole('button', { name: 'Row details' })[0];
      fireEvent.keyDown(toggle, { key: 'Enter', bubbles: true });
      fireEvent.keyDown(toggle, { key: ' ', bubbles: true });
      // Pressing a non-Enter/Space key bubbles through the span without
      // hitting the stopPropagation branch — still must not throw.
      fireEvent.keyDown(toggle, { key: 'Tab', bubbles: true });
      expect(toggle).toBeInTheDocument();
    });
  });

  describe('grouped headers', () => {
    it('renders a standalone column only in the top header row when grouped columns exist', () => {
      const groupedColumns: ColumnDef<Person>[] = [
        { id: 'name', header: 'Standalone Name', accessorKey: 'name' },
        {
          id: 'info-group',
          header: 'Info',
          columns: [{ id: 'role', header: 'Role', accessorKey: 'role' }],
        },
      ];

      render(<Table<Person> id="t-grouped" data={data} columns={groupedColumns} />);

      // Top header row contains both "Standalone Name" and "Info" group label.
      // Second header row contains only "Role" — the standalone "Standalone Name"
      // is NOT duplicated thanks to the rowIndex > 0 short-circuit.
      const standaloneHeaders = screen.getAllByRole('columnheader', { name: 'Standalone Name' });
      expect(standaloneHeaders).toHaveLength(1);
      // Standalone leaf spans both header rows via rowSpan rather than being
      // duplicated, so it stays visually aligned with the group label beside it.
      expect(standaloneHeaders[0]).toHaveAttribute('rowspan', '2');

      expect(screen.getByRole('columnheader', { name: 'Info' })).toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: 'Role' })).toBeInTheDocument();
    });
  });

  describe('grouped rows (meta.rowSpan)', () => {
    interface PatientRow {
      id: string;
      date: string;
      doctor: string;
    }
    const patients: PatientRow[] = [
      { id: '1', date: '2026-05-20', doctor: 'Dr Tamm' },
      { id: '2', date: '2026-05-20', doctor: 'Dr Tamm' },
      { id: '3', date: '2026-05-21', doctor: 'Dr Kask' },
    ];

    it('spans the first cell of a group and skips later cells for the same key', () => {
      const columns: ColumnDef<PatientRow>[] = [
        {
          id: 'date',
          header: 'Date',
          accessorKey: 'date',
          meta: { rowSpan: groupRowSpan(patients, (row) => row.date) },
        },
        { id: 'doctor', header: 'Doctor', accessorKey: 'doctor' },
      ];

      const { container } = render(<Table<PatientRow> id="t-grouped-rows" data={patients} columns={columns} />);

      const bodyRows = container.querySelectorAll('tbody tr');
      // First row: date cell has rowSpan=2 + doctor cell — 2 cells.
      expect(bodyRows[0].querySelectorAll('td')).toHaveLength(2);
      expect(bodyRows[0].querySelector('td')?.getAttribute('rowspan')).toBe('2');
      // Second row in group: date cell skipped — only the doctor cell renders.
      expect(bodyRows[1].querySelectorAll('td')).toHaveLength(1);
      // Third row starts a new group, span=1 — no rowSpan attribute.
      expect(bodyRows[2].querySelectorAll('td')).toHaveLength(2);
      expect(bodyRows[2].querySelector('td')?.hasAttribute('rowspan')).toBe(false);
    });
  });
});
