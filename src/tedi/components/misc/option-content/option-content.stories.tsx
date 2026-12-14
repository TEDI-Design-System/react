import { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState } from 'react';

import { Icon } from '../../base/icon/icon';
import { Text } from '../../base/typography/text/text';
import { Button } from '../../buttons/button/button';
import { Search } from '../../form/search/search';
import Select, { IGroupedOptions, ISelectOption } from '../../form/select/select';
import { Col, Row as GridRow } from '../../layout/grid';
import { Dropdown } from '../../overlays/dropdown/dropdown';
import { DropdownContext, DropdownContextValue } from '../../overlays/dropdown/dropdown-context';
import { DropdownItem } from '../../overlays/dropdown/dropdown-item/dropdown-item';
import { DropdownSeparator } from '../../overlays/dropdown/dropdown-separator/dropdown-separator';
import { Tag } from '../../tags/tag/tag';
import Separator from '../separator/separator';
import { OptionContent } from './option-content';

/**
 * <a href="https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-READY-2.108.103?m=dev&node-id=12185-156201" target="_blank">Figma ↗</a><br/>
 * <a href="https://www.tedi.ee/1ee8444b7/p/0930a9-dropdown-item" target="_blank">Zeroheight ↗</a>
 *
 * `OptionContent` is a reusable **content template** — the inner layout shared by
 * dropdown and select options. It is *not* an item itself and is never interactive:
 * it has no `role`, `onClick` or focus handling, and it does not appear in any
 * listbox/menu. Drop it *inside* an interactive parent — a `DropdownItem`, or a
 * `Select` option — which owns the role, selection, keyboard handling and per-state
 * colours.
 *
 * It arranges an optional selection indicator (checkbox / radio), an optional leading
 * icon, a primary `OptionContent.Label` and an optional secondary `OptionContent.Meta`
 * into one consistently-spaced row, so every option across the design system looks the
 * same regardless of which control renders it. The `Label` inherits the parent's text
 * colour, so the active / disabled states defined by the parent flow through unchanged.
 */
const meta: Meta<typeof OptionContent> = {
  component: OptionContent,
  title: 'TEDI-Ready/Components/Helpers/OptionContent',
  subcomponents: {
    'OptionContent.Label': OptionContent.Label,
    'OptionContent.Meta': OptionContent.Meta,
  } as never,
  parameters: {
    status: {
      type: [{ name: 'devComponent' }],
    },
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-READY-2.108.103?m=dev&node-id=12185-156201',
    },
  },
};

export default meta;
type Story = StoryObj<typeof OptionContent>;

// "Show code" snippets. The tables render items in a stand-in `Menu` so they can be shown side by
// side; these show how the same items are used in a real dropdown.
const SOURCE = {
  type: `<Dropdown variant="tree">
  <Dropdown.Trigger>
    <Button visualType="secondary" iconRight="keyboard_arrow_down">
      Ava menüü
    </Button>
  </Dropdown.Trigger>
  <Dropdown.Content>
    <Dropdown.Item index={0}>
      <OptionContent>
        <OptionContent.Label>Terviseandmed</OptionContent.Label>
      </OptionContent>
    </Dropdown.Item>
    <Dropdown.Item index={1} indent={1} closeOnSelect={false} onClick={toggle}>
      <OptionContent type="checkbox" selected={selected}>
        <OptionContent.Label>Diagnoosid</OptionContent.Label>
      </OptionContent>
    </Dropdown.Item>
    <Dropdown.Item index={2}>
      <OptionContent icon="download">
        <OptionContent.Label>Laadi alla</OptionContent.Label>
      </OptionContent>
    </Dropdown.Item>
    <Dropdown.Item index={3}>
      <OptionContent layout="vertical">
        <OptionContent.Label>Ligipääs terviseandmetele</OptionContent.Label>
        <OptionContent.Meta>Arstid näevad sinu terviseandmeid</OptionContent.Meta>
      </OptionContent>
    </Dropdown.Item>
  </Dropdown.Content>
</Dropdown>`,

  divider: `<Dropdown divided>
  <Dropdown.Trigger>
    <Button visualType="secondary" iconRight="keyboard_arrow_down">
      Linn: {selected}
    </Button>
  </Dropdown.Trigger>
  <Dropdown.Content>
    {cities.map((city, i) => (
      <Dropdown.Item key={city} index={i} onClick={() => setSelected(city)}>
        <OptionContent type="radio" selected={selected === city}>
          <OptionContent.Label>{city}</OptionContent.Label>
        </OptionContent>
      </Dropdown.Item>
    ))}
  </Dropdown.Content>
</Dropdown>`,

  states: `<Dropdown>
  <Dropdown.Trigger>
    <Button visualType="secondary" iconRight="keyboard_arrow_down">
      Ava menüü
    </Button>
  </Dropdown.Trigger>
  <Dropdown.Content>
    <Dropdown.Item index={0} active>
      <OptionContent icon="download">
        <OptionContent.Label>Laadi alla</OptionContent.Label>
      </OptionContent>
    </Dropdown.Item>
    <Dropdown.Item index={1} disabled>
      <OptionContent icon="download" disabled>
        <OptionContent.Label>Laadi alla</OptionContent.Label>
      </OptionContent>
    </Dropdown.Item>
  </Dropdown.Content>
</Dropdown>`,
};

const sourceParams = (code: string) => ({
  docs: { source: { language: 'tsx', code } },
});

const showcaseContext = (
  variant: 'default' | 'tree',
  divided: boolean,
  nav?: Pick<DropdownContextValue, 'listItemsRef' | 'activeIndex' | 'setActiveIndex'>
): DropdownContextValue =>
  ({
    open: true,
    setOpen: () => undefined,
    refs: {},
    getReferenceProps: () => ({}),
    getFloatingProps: () => ({}),
    getItemProps: (props?: Record<string, unknown>) => props ?? {},
    listItemsRef: { current: [] },
    activeIndex: null,
    setActiveIndex: () => undefined,
    content: null,
    setContent: () => undefined,
    divided,
    variant,
    ...nav,
  } as unknown as DropdownContextValue);

const NAV_KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End'];

/**
 * Stand-in for an open dropdown. Items with an `index` get a roving tab stop (the first one by default)
 * and arrow-key navigation, as in a real dropdown. With `maxHeight` the items scroll.
 */
const Menu = ({
  children,
  variant = 'default',
  divided = false,
  width = 270,
  maxHeight,
}: {
  children: React.ReactNode;
  variant?: 'default' | 'tree';
  divided?: boolean;
  width?: number;
  maxHeight?: number;
}): JSX.Element => {
  const listItemsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(0);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!NAV_KEYS.includes(e.key)) return;
    const enabled = listItemsRef.current.flatMap((item, i) =>
      item && item.getAttribute('aria-disabled') !== 'true' && !item.disabled ? [i] : []
    );
    if (!enabled.length) return;
    e.preventDefault();
    const pos = enabled.indexOf(activeIndex ?? -1);
    const next =
      e.key === 'Home'
        ? enabled[0]
        : e.key === 'End'
        ? enabled[enabled.length - 1]
        : enabled[(pos + (e.key === 'ArrowDown' ? 1 : enabled.length - 1)) % enabled.length];
    setActiveIndex(next);
    listItemsRef.current[next]?.focus();
  };

  // Clicking an item moves the tab stop to it.
  const handleFocus = (e: React.FocusEvent) => {
    const index = listItemsRef.current.indexOf(e.target as HTMLButtonElement);
    if (index !== -1) setActiveIndex(index);
  };

  return (
    <DropdownContext.Provider value={showcaseContext(variant, divided, { listItemsRef, activeIndex, setActiveIndex })}>
      <div
        role="menu"
        aria-label="Näidis"
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          maxWidth: width,
          maxHeight,
          overflowY: maxHeight ? 'auto' : undefined,
          background: 'var(--general-surface-primary)',
          border: '1px solid var(--card-border-primary)',
          borderRadius: 'var(--card-radius-rounded)',
          boxShadow: '0 1px 5px 0 var(--general-effect-colors-elevation-dropdown-area-drop-shadow)',
        }}
      >
        {children}
      </div>
    </DropdownContext.Provider>
  );
};

/**
 * Story table styles. Below `sm` each row stacks, its label above the example, and a cell with
 * `data-label` shows that label because the column headers are hidden.
 */
const STORY_TABLE_CSS = `
.story-table-box {
  background: var(--table-default);
  border: var(--tedi-borders-01) solid var(--table-border);
  border-radius: var(--table-radius);
}

.story-table {
  width: 100%;
  table-layout: fixed;
  border-spacing: 0;
}

.story-table th,
.story-table td {
  text-align: left;
}

.story-table thead th {
  padding: var(--table-header-padding-y) var(--table-header-padding-x);
  font-weight: var(--body-regular-weight);
  color: var(--general-text-tertiary);
  border-bottom: var(--tedi-borders-01) solid var(--table-border-th);
}

.story-table thead th:first-child {
  width: 12.5rem;
}

.story-table tbody th,
.story-table tbody td {
  padding: var(--table-data-padding-y) var(--table-data-padding-x);
  vertical-align: middle;
}

.story-table tbody tr:not(:last-child) > * {
  border-bottom: var(--tedi-borders-01) solid var(--table-border);
}

.story-table__examples {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  align-items: flex-start;
}

.story-table__examples > * {
  min-width: 0;
  max-width: 100%;
}

@media (max-width: 35.98rem) {
  .story-table,
  .story-table tbody,
  .story-table tr,
  .story-table tbody th,
  .story-table tbody td {
    display: block;
  }

  .story-table thead {
    display: none;
  }

  .story-table tbody th {
    padding-bottom: 0;
  }

  .story-table tbody td {
    padding-top: var(--layout-grid-gutters-16);
  }

  .story-table tbody tr:not(:last-child) > * {
    border-bottom: 0;
  }

  .story-table tbody tr:not(:last-child) > :last-child {
    border-bottom: var(--tedi-borders-01) solid var(--table-border);
  }

  .story-table td[data-label]::before {
    display: block;
    margin-bottom: var(--layout-grid-gutters-04);
    color: var(--general-text-tertiary);
    content: attr(data-label);
  }
}
`;

/** A two-column story table: a tagged label per row, then its examples side by side. */
const StoryTable = ({ heading, rows }: { heading: string; rows: { label: string; content: React.ReactNode }[] }) => (
  <div className="story-table-box">
    <style>{STORY_TABLE_CSS}</style>
    <table className="story-table">
      <thead>
        <tr>
          <th scope="col">{heading}</th>
          <th scope="col">Component</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ label, content }) => (
          <tr key={label}>
            <th scope="row">
              <Tag color="secondary">{label}</Tag>
            </th>
            <td>
              <div className="story-table__examples">{content}</div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const noop = (): void => undefined;

/**
 * A single `OptionContent` row driven by the controls — switch `type`
 * (checkbox / radio), `layout`, `selected` and `disabled` to preview each
 * variant in isolation. In real usage it always lives inside an interactive
 * parent; here it is rendered standalone so the props are easy to explore.
 *
 * Used in [Dropdown](/docs/tedi-ready-components-overlay-dropdown--docs),
 * [Select](/docs/tedi-ready-components-form-select--docs),
 * [Search](/docs/tedi-ready-components-form-search--docs) and
 * [Popover](/docs/tedi-ready-components-overlay-popover--docs) — see their stories for
 * examples in context.
 */
export const Default: Story = {
  args: {
    type: 'default',
    layout: 'horizontal',
    selected: false,
    disabled: false,
  },
  render: (args) => (
    <GridRow>
      <Col xs={12} md={6} lg={4}>
        <OptionContent {...args}>
          <OptionContent.Label>Tekst</OptionContent.Label>
        </OptionContent>
      </Col>
    </GridRow>
  ),
};

const FOODS = [
  'Rukkileib',
  'Kartulisalat',
  'Kiluvõileib',
  'Kohuke',
  'Verivorst',
  'Hapukapsas',
  'Suitsulest',
  'Marineeritud heeringas',
];

const CHECKBOX_GROUPS = [
  { label: 'Asukohad', children: ['Tallinn', 'Tartu'] },
  { label: 'Arstid', children: ['Mari Allikas', 'Tõnu Liblikas'] },
  { label: 'Haiglad', children: ['PERH', 'ITK', 'Fertilitas'] },
];

const ALL_CHILDREN = CHECKBOX_GROUPS.flatMap((group) => group.children);

const ACCESS_OPTIONS = [
  ['Ligipääs terviseandmetele', 'Arstid näevad sinu terviseandmeid'],
  ['Ligipääs ravimi- ja terviseandmetele', 'Arstid näevad sinu ravimi- ja terviseandmeid'],
  ['Ligipääs kõigile andmetele', 'Arstid näevad kõiki sinu andmeid, sh tervisedeklaratsiooni ja muud meditsiiniinfot'],
];

const LOCATIONS = [
  ['Tallinn', '3 vaba aega'],
  ['Tartu', '4 vaba aega'],
  ['Elva', '7 vaba aega'],
  ['Rakvere', '3 vaba aega'],
];

const HEALTH_TREE = { label: 'Terviseandmed', children: ['Diagnoosid', 'Ravimid', 'Uuringud'] };

const treeRows = (groups: { label: string; children: string[] }[]) =>
  groups.flatMap(({ label, children }) => [
    { label, indent: 0 },
    ...children.map((child) => ({ label: child, indent: 1 })),
  ]);

const TREES = [
  treeRows([HEALTH_TREE]),
  treeRows([HEALTH_TREE, { label: 'Kontaktandmed', children: ['Telefon', 'E-post', 'Aadress'] }]),
];

const TypeTable = () => {
  const [checked, setChecked] = useState<string[]>(['Tartu']);
  const [city, setCity] = useState('Tallinn');
  const [access, setAccess] = useState(ACCESS_OPTIONS[0][0]);

  const isChecked = (key: string) => checked.includes(key);
  const toggle = (key: string) =>
    setChecked((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));
  const toggleAll = (keys: string[]) => {
    const on = !keys.every(isChecked);
    setChecked((current) =>
      on ? [...current, ...keys.filter((k) => !current.includes(k))] : current.filter((k) => !keys.includes(k))
    );
  };

  const checkbox = (key: string, index: number, keys?: string[], indent?: number) => (
    <DropdownItem
      key={key}
      index={index}
      indent={indent}
      closeOnSelect={false}
      onClick={() => (keys ? toggleAll(keys) : toggle(key))}
    >
      <OptionContent
        type="checkbox"
        selected={keys ? keys.every(isChecked) : isChecked(key)}
        indeterminate={!!keys && keys.some(isChecked) && !keys.every(isChecked)}
      >
        <OptionContent.Label>{key === 'all' ? 'Kõik' : key}</OptionContent.Label>
      </OptionContent>
    </DropdownItem>
  );

  const groupRows = CHECKBOX_GROUPS.flatMap(({ label, children }) => [
    { key: label, keys: children, indent: undefined },
    ...children.map((child) => ({ key: child, keys: undefined, indent: 1 })),
  ]);

  const radios = (divided: boolean) => (
    <Menu key={String(divided)} divided={divided}>
      {['Tallinn', 'Tartu', 'Elva', 'Rakvere'].map((option, i) => (
        <DropdownItem key={option} index={i} closeOnSelect={false} onClick={() => setCity(option)}>
          <OptionContent type="radio" selected={city === option}>
            <OptionContent.Label>{option}</OptionContent.Label>
          </OptionContent>
        </DropdownItem>
      ))}
    </Menu>
  );

  return (
    <StoryTable
      heading="Type"
      rows={[
        {
          label: 'Default',
          content: (
            <>
              <Menu>
                {['Ligipääs terviseandmetele', 'Ligipääs isikuandmetele', 'Ligipääs kogu profiilile'].map((text, i) => (
                  <DropdownItem key={text} index={i} onClick={noop}>
                    <OptionContent>
                      <OptionContent.Label>{text}</OptionContent.Label>
                    </OptionContent>
                  </DropdownItem>
                ))}
              </Menu>
              <Menu>
                {['1. Terviseandmed', '2. Raviandmed', '3. Ravimid', '4. Retseptid'].map((text, i) => (
                  <DropdownItem key={text} index={i} indent={i || undefined} onClick={noop}>
                    <OptionContent>
                      <OptionContent.Label>{text}</OptionContent.Label>
                    </OptionContent>
                  </DropdownItem>
                ))}
              </Menu>
            </>
          ),
        },
        {
          label: 'Multiselect',
          content: (
            <>
              <Menu maxHeight={300}>{FOODS.map((food, i) => checkbox(food, i))}</Menu>
              <Menu maxHeight={300}>
                {checkbox('all', 0, ALL_CHILDREN)}
                <DropdownSeparator />
                {groupRows.map(({ key, keys, indent }, i) => checkbox(key, i + 1, keys, indent))}
              </Menu>
            </>
          ),
        },
        { label: 'Radio selection', content: [true, false].map(radios) },
        {
          label: 'Actions',
          content: (
            <>
              <Menu>
                {['Juurdepääs terviseandmetele', 'Tahteavaldus', 'Kontaktid'].map((text, i) => (
                  <DropdownItem key={text} index={i} onClick={noop}>
                    <OptionContent>
                      <OptionContent.Label>{text}</OptionContent.Label>
                      <OptionContent.Meta>
                        <Icon name="arrow_forward" size={16} color="secondary" />
                      </OptionContent.Meta>
                    </OptionContent>
                  </DropdownItem>
                ))}
              </Menu>
              <Menu>
                {[
                  ['Laadi alla', 'download'],
                  ['Lisa', 'add'],
                  ['Kustuta', 'delete'],
                ].map(([text, icon], i) => (
                  <DropdownItem key={text} index={i} onClick={noop}>
                    <OptionContent icon={icon}>
                      <OptionContent.Label>{text}</OptionContent.Label>
                    </OptionContent>
                  </DropdownItem>
                ))}
              </Menu>
            </>
          ),
        },
        {
          label: 'Actions with description',
          content: (
            <>
              <Menu width={326}>
                {ACCESS_OPTIONS.map(([title, description], i) => (
                  <DropdownItem
                    key={title}
                    index={i}
                    active={access === title}
                    closeOnSelect={false}
                    onClick={() => setAccess(title)}
                  >
                    <OptionContent layout="vertical">
                      <OptionContent.Label>{title}</OptionContent.Label>
                      <OptionContent.Meta>{description}</OptionContent.Meta>
                    </OptionContent>
                  </DropdownItem>
                ))}
              </Menu>
              <Menu>
                {LOCATIONS.map(([location, meta], i) => (
                  <DropdownItem key={location} index={i} onClick={noop}>
                    <OptionContent>
                      <OptionContent.Label>{location}</OptionContent.Label>
                      <OptionContent.Meta>{meta}</OptionContent.Meta>
                    </OptionContent>
                  </DropdownItem>
                ))}
              </Menu>
            </>
          ),
        },
        {
          label: 'With tree',
          content: TREES.map((rows, t) => (
            <Menu key={t} variant="tree" maxHeight={300}>
              {rows.map(({ label, indent }, i) => (
                <DropdownItem key={`${label}-${i}`} index={i} indent={indent || undefined} onClick={noop}>
                  <OptionContent>
                    <OptionContent.Label>{label}</OptionContent.Label>
                  </OptionContent>
                </DropdownItem>
              ))}
            </Menu>
          )),
        },
      ]}
    />
  );
};

/**
 * The item types. The Multiselect group checkboxes reflect their items: checked, or indeterminate when
 * only some are. `variant="tree"` on the dropdown draws connector lines for indented items.
 */
export const Type: Story = {
  parameters: sourceParams(SOURCE.type),
  render: () => <TypeTable />,
};

const DividerTable = () => {
  const [city, setCity] = useState('Tallinn');

  return (
    <StoryTable
      heading="Divided"
      rows={[false, true].map((divided) => ({
        label: divided ? 'True' : 'False',
        content: (
          <Menu divided={divided} width={437}>
            {['Tallinn', 'Tartu'].map((option, i) => (
              <DropdownItem key={option} index={i} closeOnSelect={false} onClick={() => setCity(option)}>
                <OptionContent type="radio" selected={city === option}>
                  <OptionContent.Label>{option}</OptionContent.Label>
                </OptionContent>
              </DropdownItem>
            ))}
          </Menu>
        ),
      }))}
    />
  );
};

/**
 * `divided` on the dropdown draws a line below each item but the last.
 */
export const Divided: Story = {
  parameters: sourceParams(SOURCE.divider),
  render: () => <DividerTable />,
};

const STATES = [
  { id: 'Default', label: 'Default' },
  { id: 'Hover', label: 'Hover' },
  { id: 'Selected', label: 'Selected', selected: true },
  { id: 'Disabled', label: 'Disabled', disabled: true },
  { id: 'Focus', label: 'Focus' },
  { id: 'SelectedFocus', label: 'Selected focus', selected: true },
];

export const States: Story = {
  parameters: {
    ...sourceParams(SOURCE.states),
    pseudo: {
      hover: ['#Hover-item > *'],
      focusVisible: ['#Focus-item > *', '#SelectedFocus-item > *'],
    },
  },
  render: () => (
    <DropdownContext.Provider value={showcaseContext('default', false)}>
      <StoryTable
        heading="State"
        rows={STATES.map((state) => ({
          label: state.label,
          content: (
            // DropdownItem takes no `id`, so the pseudo-states selectors reach the item through this
            // wrapper (`#Hover-item > *`).
            <div
              id={`${state.id}-item`}
              role="menu"
              aria-label="Näidis"
              style={{ display: 'flex', flexDirection: 'column', width: '100%', maxWidth: 264 }}
            >
              <DropdownItem active={state.selected} disabled={state.disabled} onClick={noop}>
                <OptionContent icon="download" disabled={state.disabled}>
                  <OptionContent.Label>Laadi alla</OptionContent.Label>
                </OptionContent>
              </DropdownItem>
            </div>
          ),
        }))}
      />
    </DropdownContext.Provider>
  ),
};

const LOCATION_GROUPS: IGroupedOptions<ISelectOption>[] = CHECKBOX_GROUPS.map(({ label, children }) => ({
  label,
  options: children.map((child) => ({ value: child, label: child })),
}));

const CITY_OPTIONS: ISelectOption[] = ['Tallinn', 'Tartu', 'Elva', 'Rakvere'].map((city) => ({
  value: city,
  label: city,
}));

const REPRESENTATIVES = [
  { name: 'Lauri Lepp', code: '49504080254' },
  { name: 'Mart Mardivere', code: '39504080254' },
  { name: 'Madis Mets', code: '39504080254' },
  { name: 'Kalle Kaasik', code: '39504080254' },
  { name: 'Pille Porgand', code: '49504080254' },
  { name: 'Kert Kasemets', code: '39504080254' },
];

const LanguageMenu = () => {
  const [lang, setLang] = useState('EST');
  return (
    <Dropdown>
      <Dropdown.Trigger>
        <Button visualType="neutral" iconRight="keyboard_arrow_down">
          Vali keel
        </Button>
      </Dropdown.Trigger>
      <Dropdown.Content>
        {['EST', 'ENG', 'RUS'].map((option, i) => (
          <Dropdown.Item key={option} index={i} active={lang === option} onClick={() => setLang(option)}>
            <OptionContent>
              <OptionContent.Label>{option}</OptionContent.Label>
            </OptionContent>
          </Dropdown.Item>
        ))}
      </Dropdown.Content>
    </Dropdown>
  );
};

const RepresentativeMenu = () => {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const filtered = q
    ? REPRESENTATIVES.filter((rep) => rep.name.toLowerCase().includes(q) || rep.code.includes(q))
    : REPRESENTATIVES;

  return (
    <Dropdown width={280}>
      <Dropdown.Trigger>
        <Button visualType="neutral" iconRight="keyboard_arrow_down">
          Vali esindatav
        </Button>
      </Dropdown.Trigger>
      <Dropdown.Content>
        <Dropdown.Header>
          <Search id="usage-search" label="Otsi" value={query} onChange={setQuery} />
        </Dropdown.Header>
        {filtered.map((rep, i) => (
          <Dropdown.Item key={rep.name} index={i}>
            <OptionContent>
              <OptionContent.Label>
                <Text element="span" modifiers="bold">
                  {rep.name}
                </Text>
                <Separator
                  axis="vertical"
                  color="secondary"
                  display="inline"
                  dotSize="small"
                  element="span"
                  spacing={0.5}
                  variant="dot-only"
                />
                {rep.code}
              </OptionContent.Label>
            </OptionContent>
          </Dropdown.Item>
        ))}
      </Dropdown.Content>
    </Dropdown>
  );
};

const usageBox: React.CSSProperties = {
  padding: 'var(--tedi-dimensions-13)',
  border: 'var(--tedi-borders-01) solid var(--general-border-primary)',
  borderRadius: 'var(--card-radius-rounded)',
};

/**
 * Items in context: in a `Select`, and in `Dropdown` menus opened from a button, an icon button and a
 * link-style trigger.
 */
export const UsageExample: Story = {
  name: 'Usage example',
  parameters: {
    chromatic: { disableSnapshot: true },
    a11y: {
      options: {
        // react-select's whole control is the pointer target, so axe flagging its inner input is a false positive.
        rules: { 'target-size': { enabled: false } },
      },
    },
  },
  render: () => (
    <div className="flex flex-column gap-3">
      <div style={usageBox}>
        <div style={{ maxWidth: 437 }}>
          <Select
            id="usage-locations"
            label="Asukohad"
            hideLabel
            options={LOCATION_GROUPS}
            defaultValue={LOCATION_GROUPS[0].options}
            multiple
            showSelectAll
            selectableGroups
            isTagRemovable
            isClearable
          />
        </div>
      </div>

      <div style={usageBox}>
        <div style={{ maxWidth: 437 }}>
          <Select
            id="usage-city"
            label="Linn"
            hideLabel
            options={CITY_OPTIONS}
            defaultValue={CITY_OPTIONS[0]}
            showRadioButtons
            isClearable
          />
        </div>
      </div>

      <div style={usageBox}>
        <LanguageMenu />
      </div>

      <div style={usageBox}>
        <Dropdown>
          <Dropdown.Trigger>
            <Button visualType="secondary" icon="add">
              Lisa
            </Button>
          </Dropdown.Trigger>
          <Dropdown.Content>
            {['Lisa pöördumine', 'Lisa toetus', 'Lisa teenus'].map((label, i) => (
              <Dropdown.Item key={label} index={i}>
                <OptionContent>
                  <OptionContent.Label>{label}</OptionContent.Label>
                </OptionContent>
              </Dropdown.Item>
            ))}
          </Dropdown.Content>
        </Dropdown>
      </div>

      <div style={usageBox}>
        <Dropdown>
          <Dropdown.Trigger>
            <Button visualType="secondary" icon="more_vert">
              Rohkem toiminguid
            </Button>
          </Dropdown.Trigger>
          <Dropdown.Content>
            <Dropdown.Item index={0}>
              <OptionContent icon="person">
                <OptionContent.Label>Seo isikuga</OptionContent.Label>
              </OptionContent>
            </Dropdown.Item>
            <Dropdown.Item index={1}>
              <OptionContent icon="edit">
                <OptionContent.Label>Muuda</OptionContent.Label>
              </OptionContent>
            </Dropdown.Item>
            <Dropdown.Separator />
            <Dropdown.Item index={2}>
              <OptionContent icon="delete">
                <OptionContent.Label>Kustuta</OptionContent.Label>
              </OptionContent>
            </Dropdown.Item>
          </Dropdown.Content>
        </Dropdown>
      </div>

      <div style={usageBox}>
        <RepresentativeMenu />
      </div>
    </div>
  ),
};
