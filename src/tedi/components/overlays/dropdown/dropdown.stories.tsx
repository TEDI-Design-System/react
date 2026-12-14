import { Meta, StoryObj } from '@storybook/react-vite';
import React from 'react';

import {
  getPrimaryComponentProps,
  getSubcomponentProps,
  subcomponentArgTypes,
} from '../../../../../.storybook/subcomponent-controls';
import { isBreakpointBelow, useBreakpoint } from '../../../helpers/hooks/use-breakpoint';
import { useLabels } from '../../../providers/label-provider';
import { Icon } from '../../base/icon/icon';
import { Text } from '../../base/typography/text/text';
import { Button } from '../../buttons/button/button';
import Checkbox from '../../form/checkbox/checkbox';
import Radio from '../../form/radio/radio';
import { RadioGroup } from '../../form/radio/radio-group/radio-group';
import { Search } from '../../form/search/search';
import { Col, Row } from '../../layout/grid';
import { OptionContent } from '../../misc/option-content/option-content';
import Separator from '../../misc/separator/separator';
import { StatusBadge } from '../../tags/status-badge/status-badge';
import { Tag } from '../../tags/tag/tag';
import { Sheet } from '../sheet/sheet';
import { Dropdown, DropdownProps } from './dropdown';

/**
 * <a href="https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-READY-2.108.103?m=dev&node-id=40253-113443" target="_BLANK">Dropdown Figma ↗</a><br/>
 * <a href="https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-READY-2.108.103?m=dev&node-id=12185-156201" target="_BLANK">DropdownItem Figma ↗</a><br/>
 * <a href="https://www.tedi.ee/1ee8444b7/p/0930a9-dropdown-item" target="_BLANK">Zeroheight ↗</a>
 */

export default {
  title: 'TEDI-Ready/Components/Overlay/Dropdown',
  component: Dropdown,
  subcomponents: {
    'Dropdown.Trigger': Dropdown.Trigger,
    'Dropdown.Content': Dropdown.Content,
    'Dropdown.Item': Dropdown.Item,
    'Dropdown.Separator': Dropdown.Separator,
    'Dropdown.Group': Dropdown.Group,
    'Dropdown.Header': Dropdown.Header,
    'Dropdown.Footer': Dropdown.Footer,
  } as never,
  parameters: {
    status: {
      type: [{ name: 'breakpointSupport', url: '?path=/docs/helpers-usebreakpointprops--usebreakpointprops' }],
    },
    controls: {
      exclude: ['sm', 'md', 'lg', 'xl', 'xxl'],
    },
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-READY-2.108.103?m=dev&node-id=40253-113443',
    },
  },
} as Meta;

type Story = StoryObj;

/**
 * The default story doubles as an interactive playground with **live controls for
 * `Dropdown.Item`**. The item knobs (`active`, `disabled`, `indent`, …) — flattened into
 * namespaced controls via the shared `subcomponentArgTypes` helper — are applied to the
 * **middle** item so their effect is visible next to unchanged neighbours. The ungrouped
 * controls are `Dropdown`'s own props (`width`, `placement`, `variant`, `divided`, …).
 * `index` is excluded so keyboard navigation keeps its sequential ordering.
 */
export const Default: StoryObj = {
  argTypes: {
    ...subcomponentArgTypes(Dropdown.Item, {
      category: 'Dropdown.Item',
      prefix: 'item',
      exclude: ['children', 'onClick', 'index'],
    }),
  },
  args: {
    item__active: true,
  },
  render: (args: Record<string, unknown>) => (
    <Dropdown {...getPrimaryComponentProps<DropdownProps>(args)}>
      <Dropdown.Trigger>
        <Button visualType="secondary" iconRight="keyboard_arrow_down">
          Võimalda ligipääs
        </Button>
      </Dropdown.Trigger>

      <Dropdown.Content>
        <Dropdown.Item index={0} onClick={() => console.log('Lisa pöördumine')}>
          Juurdepääs terviseandmetele
        </Dropdown.Item>
        <Dropdown.Item index={1} {...getSubcomponentProps(args, 'item')} onClick={() => console.log('Lisa toetus')}>
          Juurdepääs isikuandmetele
        </Dropdown.Item>
        <Dropdown.Item index={2}>Juurdepääs kontaktandmetele</Dropdown.Item>
      </Dropdown.Content>
    </Dropdown>
  ),
};

/** Rows are the panel's side and columns its alignment to the trigger. */
const POSITION_ALIGNMENTS = ['Start', 'Center', 'End'];

const positionRows = (['bottom', 'top', 'right', 'left'] as const).map((side) => ({
  label: side[0].toUpperCase() + side.slice(1),
  placements: (['start', 'center', 'end'] as const).map(
    (align) => (align === 'center' ? side : `${side}-${align}`) as DropdownProps['placement']
  ),
}));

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

const StoryTableBox = ({ children }: { children: React.ReactNode }) => (
  <div className="story-table-box">
    <style>{STORY_TABLE_CSS}</style>
    <table className="story-table">{children}</table>
  </div>
);

/**
 * `placement` sets the panel's side (row) and its alignment to the trigger (column): the Bottom
 * row is `bottom-start`, `bottom` and `bottom-end`. With `preventOverflow` (the default) a panel
 * that would not fit moves to the other side.
 */
export const Position: Story = {
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <StoryTableBox>
      <thead>
        <tr>
          <th scope="col">Position</th>
          {POSITION_ALIGNMENTS.map((column) => (
            <th key={column} scope="col">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {positionRows.map((row) => {
          return (
            <tr key={row.label}>
              <th scope="row">
                <Tag color="secondary">{row.label}</Tag>
              </th>
              {row.placements.map((placement, i) => (
                <td key={placement} data-label={POSITION_ALIGNMENTS[i]}>
                  <Dropdown placement={placement}>
                    <Dropdown.Trigger>
                      <Button visualType="secondary" iconRight="keyboard_arrow_down">
                        Võimalda ligipääs
                      </Button>
                    </Dropdown.Trigger>

                    <Dropdown.Content>
                      <Dropdown.Item index={0}>Juurdepääs terviseandmetele</Dropdown.Item>
                      <Dropdown.Item index={1}>Juurdepääs isikuandmetele</Dropdown.Item>
                      <Dropdown.Item index={2}>Juurdepääs kontaktandmetele</Dropdown.Item>
                    </Dropdown.Content>
                  </Dropdown>
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </StoryTableBox>
  ),
};

const contentWidthItems = ['Juurdepääs terviseandmetele', 'Juurdepääs isikuandmetele', 'Juurdepääs kontaktandmetele'];

const contentWidthRows: { label: string; width: DropdownProps['width']; clipContent: boolean }[] = [
  { label: 'No wrap', width: 'auto', clipContent: true },
  { label: 'Wrap', width: 'trigger', clipContent: false },
  { label: 'Truncate', width: '13.5rem', clipContent: true },
];

/**
 * `width` sets the panel's width. With `auto` it fits the longest label on one line; with a
 * narrower width a label wraps when `OptionContent.Label` has `clipContent={false}`, or is cut
 * off with an ellipsis by default.
 */
export const ContentWidth: Story = {
  name: 'Content width',
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <StoryTableBox>
      <thead>
        <tr>
          <th scope="col">Content</th>
          <th scope="col">Component</th>
        </tr>
      </thead>
      <tbody>
        {contentWidthRows.map((row) => {
          return (
            <tr key={row.label}>
              <th scope="row">
                <Tag color="secondary">{row.label}</Tag>
              </th>
              <td>
                <Dropdown width={row.width}>
                  <Dropdown.Trigger>
                    <Button visualType="secondary" iconRight="keyboard_arrow_down">
                      Võimalda ligipääs
                    </Button>
                  </Dropdown.Trigger>
                  <Dropdown.Content>
                    {contentWidthItems.map((item, index) => (
                      <Dropdown.Item key={item} index={index}>
                        <OptionContent>
                          <OptionContent.Label clipContent={row.clipContent}>{item}</OptionContent.Label>
                        </OptionContent>
                      </Dropdown.Item>
                    ))}
                  </Dropdown.Content>
                </Dropdown>
              </td>
            </tr>
          );
        })}
      </tbody>
    </StoryTableBox>
  ),
};

const COUNTIES: { name: string; towns: string[] }[] = [
  { name: 'Harjumaa', towns: ['Tallinn', 'Maardu', 'Keila'] },
  { name: 'Hiiumaa', towns: ['Kärdla'] },
  { name: 'Ida-Virumaa', towns: ['Narva', 'Kohtla-Järve', 'Sillamäe'] },
  { name: 'Jõgevamaa', towns: ['Jõgeva', 'Põltsamaa', 'Mustvee'] },
  { name: 'Järvamaa', towns: ['Paide', 'Türi'] },
  { name: 'Läänemaa', towns: ['Haapsalu'] },
  { name: 'Lääne-Virumaa', towns: ['Rakvere', 'Tapa', 'Kunda'] },
  { name: 'Põlvamaa', towns: ['Põlva', 'Räpina'] },
  { name: 'Pärnumaa', towns: ['Pärnu', 'Sindi', 'Kilingi-Nõmme'] },
  { name: 'Raplamaa', towns: ['Rapla'] },
  { name: 'Saaremaa', towns: ['Kuressaare'] },
  { name: 'Tartumaa', towns: ['Tartu', 'Elva', 'Kallaste'] },
  { name: 'Valgamaa', towns: ['Valga', 'Tõrva', 'Otepää'] },
  { name: 'Viljandimaa', towns: ['Viljandi', 'Võhma'] },
  { name: 'Võrumaa', towns: ['Võru', 'Antsla'] },
];

type City = 'tallinn' | 'tartu' | 'parnu';
const allCities: City[] = ['tallinn', 'tartu', 'parnu'];
const cityLabels: Record<City, string> = { tallinn: 'Tallinn', tartu: 'Tartu', parnu: 'Pärnu' };

const RADIO_CITIES = { tallinn: 'Tallinn', tartu: 'Tartu', elva: 'Elva', rakvere: 'Rakvere' };

const ACCESS_OPTIONS = [
  { value: 'health', label: 'Juurdepääs terviseandmetele', description: 'Arstid saavad näha teie terviseandmeid' },
  {
    value: 'medications',
    label: 'Juurdepääs ravimitele ja terviseandmetele',
    description: 'Arstid saavad näha teie ravimeid ja terviseandmeid',
  },
  {
    value: 'all',
    label: 'Juurdepääs kõigele',
    description:
      'Arstid saavad näha kogu teie teavet, sealhulgas tervise deklaratsiooni ja muid meditsiinilisi andmeid',
  },
];

const SLOT_LOCATIONS = [
  { value: 'tallinn', label: 'Tallinn', meta: '3 aega vaba' },
  { value: 'tartu', label: 'Tartu', meta: '4 aega vaba' },
  { value: 'elva', label: 'Elva', meta: '7 aega vaba' },
  { value: 'rakvere', label: 'Rakvere', meta: '3 aega vaba' },
];

const TREE_PEOPLE: { name: string; relation?: string; indent?: number }[] = [
  { name: 'Maarika Mets' },
  { name: 'Kadri Mets', relation: 'Laps', indent: 1 },
  { name: 'Mart Mets', relation: 'Laps', indent: 1 },
  { name: 'Oliver Mets', relation: 'Laps', indent: 1 },
  { name: 'Veiko Mets', relation: 'Abikaasa' },
];

const TREE_FACULTIES = [
  {
    name: 'Infotehnoloogia teaduskond',
    fields: ['Informaatika ja tehisintellekt', 'IT-süsteemide administreerimine', 'IT-süsteemide arendus'],
  },
  { name: 'Loodusteaduskond', fields: ['Maa süsteemid, kliima ja tehnoloogiad', 'Rakendusfüüsika'] },
];

const accountIcon = { name: 'account_circle', filled: true };

/** A Type table row with its dropdowns side by side. */
const TypeRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <tr>
    <th scope="row">
      <Tag color="secondary">{label}</Tag>
    </th>
    <td>
      <div className="flex flex-wrap gap-3 align-items-start">{children}</div>
    </td>
  </tr>
);

const TypeTable = () => {
  const [lang, setLang] = React.useState('EST');
  const [sort, setSort] = React.useState('Uuemad ees');
  const [cities, setCities] = React.useState<City[]>(['tallinn', 'tartu']);
  const [indented, setIndented] = React.useState<City[]>(['tartu']);
  const [city, setCity] = React.useState<keyof typeof RADIO_CITIES>('tallinn');
  const [access, setAccess] = React.useState('health');
  const [location, setLocation] = React.useState<string>();

  const toggle =
    (setter: React.Dispatch<React.SetStateAction<City[]>>, value: City) => (_value: string, checked: boolean) =>
      setter((prev) => (checked ? [...prev.filter((v) => v !== value), value] : prev.filter((v) => v !== value)));

  const allIndented = indented.length === allCities.length;

  return (
    <StoryTableBox>
      <thead>
        <tr>
          <th scope="col">Type</th>
          <th scope="col">Component</th>
        </tr>
      </thead>
      <tbody>
        <TypeRow label="Item selected">
          <Dropdown width={104}>
            <Dropdown.Trigger>
              <Button visualType="neutral" iconRight="keyboard_arrow_down">
                {lang}
              </Button>
            </Dropdown.Trigger>
            <Dropdown.Content>
              {['EST', 'ENG', 'RUS'].map((l, i) => (
                <Dropdown.Item key={l} index={i} active={lang === l} onClick={() => setLang(l)}>
                  {l}
                </Dropdown.Item>
              ))}
            </Dropdown.Content>
          </Dropdown>
          <Dropdown>
            <Dropdown.Trigger>
              <Button visualType="neutral" iconRight="keyboard_arrow_down">
                Sorteeri: {sort}
              </Button>
            </Dropdown.Trigger>
            <Dropdown.Content>
              {['Uuemad ees', 'Vanemad ees', 'Dokumendi nimi A–Z', 'Dokumendi nimi Z–A'].map((f, i) => (
                <Dropdown.Item key={f} index={i} active={sort === f} onClick={() => setSort(f)}>
                  {f}
                </Dropdown.Item>
              ))}
            </Dropdown.Content>
          </Dropdown>
        </TypeRow>

        <TypeRow label="Action default">
          <Dropdown>
            <Dropdown.Trigger>
              <Button visualType="secondary" icon="add">
                Lisa
              </Button>
            </Dropdown.Trigger>
            <Dropdown.Content>
              <Dropdown.Item index={0}>Loo kontakt</Dropdown.Item>
              <Dropdown.Item index={1}>Loo rakendus</Dropdown.Item>
              <Dropdown.Item index={2}>Loo arve</Dropdown.Item>
            </Dropdown.Content>
          </Dropdown>
        </TypeRow>

        <TypeRow label="Actions with icon">
          <Dropdown>
            <Dropdown.Trigger>
              <Button visualType="secondary" iconRight="keyboard_arrow_down">
                Rohkem
              </Button>
            </Dropdown.Trigger>
            <Dropdown.Content>
              {[
                ['download', 'Laadi alla'],
                ['add', 'Lisa'],
                ['delete', 'Kustuta'],
              ].map(([icon, label], i) => (
                <Dropdown.Item key={label} index={i}>
                  <OptionContent icon={icon}>
                    <OptionContent.Label>{label}</OptionContent.Label>
                  </OptionContent>
                </Dropdown.Item>
              ))}
            </Dropdown.Content>
          </Dropdown>
        </TypeRow>

        <TypeRow label="Multiselect">
          <Dropdown>
            <Dropdown.Trigger>
              <Button visualType="primary" iconRight="keyboard_arrow_down">
                Asukoht ({cities.length})
              </Button>
            </Dropdown.Trigger>
            <Dropdown.Content>
              {allCities.map((value, i) => (
                <Dropdown.Item key={value} index={i}>
                  <Checkbox
                    id={`type-multi-${value}`}
                    label={cityLabels[value]}
                    value={value}
                    checked={cities.includes(value)}
                    onChange={toggle(setCities, value)}
                    name=""
                  />
                </Dropdown.Item>
              ))}
            </Dropdown.Content>
          </Dropdown>
        </TypeRow>

        <TypeRow label="With indent">
          <Dropdown>
            <Dropdown.Trigger>
              <Button iconRight="keyboard_arrow_down">Asukoht ({indented.length})</Button>
            </Dropdown.Trigger>
            <Dropdown.Content>
              <Dropdown.Item index={0}>
                <Checkbox
                  id="type-indent-all"
                  label="Asukohad"
                  checked={allIndented}
                  indeterminate={!allIndented && indented.length > 0}
                  onChange={(_, checked) => setIndented(checked ? allCities : [])}
                  name=""
                  value=""
                />
              </Dropdown.Item>
              {allCities.map((value, i) => (
                <Dropdown.Item key={value} index={i + 1} indent={1}>
                  <Checkbox
                    id={`type-indent-${value}`}
                    label={cityLabels[value]}
                    value={value}
                    checked={indented.includes(value)}
                    onChange={toggle(setIndented, value)}
                    name=""
                  />
                </Dropdown.Item>
              ))}
            </Dropdown.Content>
          </Dropdown>
          <Dropdown maxHeight="18.75rem">
            <Dropdown.Trigger>
              <Button iconRight="keyboard_arrow_down">Asukoht</Button>
            </Dropdown.Trigger>
            <Dropdown.Content>
              {COUNTIES.flatMap(({ name, towns }) =>
                [name, ...towns].map((label, j) => ({ label, indent: j === 0 ? 0 : 1 }))
              ).map(({ label, indent }, i) => (
                <Dropdown.Item key={`${i}-${label}`} index={i} indent={indent}>
                  {label}
                </Dropdown.Item>
              ))}
            </Dropdown.Content>
          </Dropdown>
        </TypeRow>

        <TypeRow label="With radio">
          <Dropdown>
            <Dropdown.Trigger>
              <Button visualType="link" iconRight="keyboard_arrow_down">
                Linn: {RADIO_CITIES[city]}
              </Button>
            </Dropdown.Trigger>
            <Dropdown.Content>
              {(Object.keys(RADIO_CITIES) as (keyof typeof RADIO_CITIES)[]).map((key, index) => (
                <Dropdown.Item key={key} index={index}>
                  <Radio
                    id={`type-city-${key}`}
                    name="type-city"
                    value={key}
                    label={RADIO_CITIES[key]}
                    checked={city === key}
                    onChange={(value) => setCity(value as keyof typeof RADIO_CITIES)}
                  />
                </Dropdown.Item>
              ))}
            </Dropdown.Content>
          </Dropdown>
        </TypeRow>

        <TypeRow label="Custom width">
          <Dropdown width={202}>
            <Dropdown.Trigger>
              <Button visualType="secondary" iconRight="keyboard_arrow_down">
                Rohkem
              </Button>
            </Dropdown.Trigger>
            <Dropdown.Content>
              {['Ligipääs terviseandmetele', 'Tahteavaldused', 'Kontaktid'].map((label, i) => (
                <Dropdown.Item key={label} index={i}>
                  <OptionContent>
                    <OptionContent.Label>{label}</OptionContent.Label>
                    <OptionContent.Meta>
                      <Icon name="arrow_forward" color="secondary" size={16} />
                    </OptionContent.Meta>
                  </OptionContent>
                </Dropdown.Item>
              ))}
            </Dropdown.Content>
          </Dropdown>
        </TypeRow>

        <TypeRow label="With description">
          <Dropdown width={304}>
            <Dropdown.Trigger>
              <Button visualType="secondary" iconLeft="share" iconRight="keyboard_arrow_down">
                Jaga ligipääs
              </Button>
            </Dropdown.Trigger>
            <Dropdown.Content>
              {ACCESS_OPTIONS.map((option, index) => (
                <Dropdown.Item
                  key={option.value}
                  index={index}
                  active={access === option.value}
                  onClick={() => setAccess(option.value)}
                >
                  <OptionContent layout="vertical">
                    <OptionContent.Label>{option.label}</OptionContent.Label>
                    <OptionContent.Meta>{option.description}</OptionContent.Meta>
                  </OptionContent>
                </Dropdown.Item>
              ))}
            </Dropdown.Content>
          </Dropdown>
          <Dropdown>
            <Dropdown.Trigger>
              <Button visualType="secondary" iconRight="keyboard_arrow_down">
                Vali asukoht
              </Button>
            </Dropdown.Trigger>
            <Dropdown.Content>
              {SLOT_LOCATIONS.map((option, index) => (
                <Dropdown.Item
                  key={option.value}
                  index={index}
                  active={location === option.value}
                  onClick={() => setLocation(option.value)}
                >
                  <OptionContent>
                    <OptionContent.Label>{option.label}</OptionContent.Label>
                    <OptionContent.Meta>{option.meta}</OptionContent.Meta>
                  </OptionContent>
                </Dropdown.Item>
              ))}
            </Dropdown.Content>
          </Dropdown>
        </TypeRow>

        <TypeRow label="Divided">
          <Dropdown divided>
            <Dropdown.Trigger>
              <Button visualType="secondary" iconLeft={accountIcon} iconRight="keyboard_arrow_down">
                Profiil
              </Button>
            </Dropdown.Trigger>
            <Dropdown.Content>
              <Dropdown.Item index={0}>Profiil</Dropdown.Item>
              <Dropdown.Item index={1}>Ligipääsud</Dropdown.Item>
              <Dropdown.Item index={2}>Arveldamine</Dropdown.Item>
              <Dropdown.Item index={3}>
                <OptionContent icon="logout">
                  <OptionContent.Label>Logi välja</OptionContent.Label>
                </OptionContent>
              </Dropdown.Item>
            </Dropdown.Content>
          </Dropdown>
        </TypeRow>

        <TypeRow label="With separator">
          <Dropdown>
            <Dropdown.Trigger>
              <Button visualType="secondary" iconRight="keyboard_arrow_down">
                Rohkem toiminguid
              </Button>
            </Dropdown.Trigger>
            <Dropdown.Content>
              <Dropdown.Item index={0}>
                <OptionContent icon="edit">
                  <OptionContent.Label>Redigeeri</OptionContent.Label>
                </OptionContent>
              </Dropdown.Item>
              <Dropdown.Item index={1}>
                <OptionContent icon="content_copy">
                  <OptionContent.Label>Kopeeri</OptionContent.Label>
                </OptionContent>
              </Dropdown.Item>
              <Dropdown.Separator />
              <Dropdown.Item index={2}>
                <OptionContent icon="history">
                  <OptionContent.Label>Arhiiv</OptionContent.Label>
                </OptionContent>
              </Dropdown.Item>
              <Dropdown.Item index={3}>
                <OptionContent icon="delete">
                  <OptionContent.Label>Kustuta</OptionContent.Label>
                </OptionContent>
              </Dropdown.Item>
            </Dropdown.Content>
          </Dropdown>
        </TypeRow>

        <TypeRow label="With sticky footer">
          <Dropdown divided>
            <Dropdown.Trigger>
              <Button visualType="secondary" iconLeft={accountIcon} iconRight="keyboard_arrow_down">
                Profiil
              </Button>
            </Dropdown.Trigger>
            <Dropdown.Content>
              <Dropdown.Item index={0}>Profiil</Dropdown.Item>
              <Dropdown.Item index={1}>Ligipääsud</Dropdown.Item>
              <Dropdown.Item index={2}>Arveldamine</Dropdown.Item>
              <Dropdown.Footer>
                <Button visualType="neutral" size="small" iconLeft="logout" fullWidth>
                  Logi välja
                </Button>
              </Dropdown.Footer>
            </Dropdown.Content>
          </Dropdown>
        </TypeRow>

        <TypeRow label="Tree">
          <Dropdown variant="tree">
            <Dropdown.Trigger>
              <Button visualType="secondary" iconLeft={accountIcon} iconRight="keyboard_arrow_down">
                Vali esindatav
              </Button>
            </Dropdown.Trigger>
            <Dropdown.Content>
              {TREE_PEOPLE.map(({ name, relation, indent }, i) => (
                <Dropdown.Item key={name} index={i} indent={indent}>
                  <OptionContent>
                    <OptionContent.Label>{name}</OptionContent.Label>
                    {relation && <OptionContent.Meta>{relation}</OptionContent.Meta>}
                  </OptionContent>
                </Dropdown.Item>
              ))}
            </Dropdown.Content>
          </Dropdown>
          <Dropdown variant="tree">
            <Dropdown.Trigger>
              <Button visualType="secondary" iconRight="keyboard_arrow_down">
                Vali eriala
              </Button>
            </Dropdown.Trigger>
            <Dropdown.Content>
              {TREE_FACULTIES.flatMap(({ name, fields }) =>
                [name, ...fields].map((label, j) => ({ label, indent: j === 0 ? 0 : 1 }))
              ).map(({ label, indent }, i) => (
                <Dropdown.Item key={label} index={i} indent={indent}>
                  {label}
                </Dropdown.Item>
              ))}
            </Dropdown.Content>
          </Dropdown>
        </TypeRow>

        <TypeRow label="With group subtitle">
          <Dropdown>
            <Dropdown.Trigger>
              <Button visualType="secondary" iconLeft={accountIcon} iconRight="keyboard_arrow_down">
                Esindatav
              </Button>
            </Dropdown.Trigger>
            <Dropdown.Content>
              <Dropdown.Item index={0}>Maarika Mets</Dropdown.Item>
              <Dropdown.Group label="Esindatavad">
                {['Kadri Mets', 'Mart Mets', 'Oliver Mets'].map((name, i) => (
                  <Dropdown.Item key={name} index={i + 1}>
                    <OptionContent>
                      <OptionContent.Label>{name}</OptionContent.Label>
                      <OptionContent.Meta>Laps</OptionContent.Meta>
                    </OptionContent>
                  </Dropdown.Item>
                ))}
              </Dropdown.Group>
            </Dropdown.Content>
          </Dropdown>
          <Dropdown>
            <Dropdown.Trigger>
              <Button visualType="secondary" iconRight="keyboard_arrow_down">
                Eriala
              </Button>
            </Dropdown.Trigger>
            <Dropdown.Content>
              {TREE_FACULTIES.map(({ name, fields }, g) => {
                const start = TREE_FACULTIES.slice(0, g).reduce((count, faculty) => count + faculty.fields.length, 0);
                return (
                  <Dropdown.Group key={name} label={name}>
                    {fields.map((field, i) => (
                      <Dropdown.Item key={field} index={start + i}>
                        {field}
                      </Dropdown.Item>
                    ))}
                  </Dropdown.Group>
                );
              })}
            </Dropdown.Content>
          </Dropdown>
        </TypeRow>
      </tbody>
    </StoryTableBox>
  );
};

/**
 * The dropdown's item types.
 *
 * - **Item selected**: the `active` item is shown as selected.
 * - **With separator**: `Dropdown.Separator` draws a line between groups of items.
 * - **With sticky footer**: `Dropdown.Footer` holds content below the items, such as a "Log out" button. It is
 *   not part of the menu, so Tab reaches it from the items, and it stays in place when `maxHeight` scrolls them.
 * - **Tree**: `variant="tree"` draws connector lines from indented items to the item above them.
 * - **With group subtitle**: `Dropdown.Group` shows a title above related items and names the group for
 *   screen readers. Items keep one running `index` across groups.
 */
export const Type: Story = {
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => <TypeTable />,
};

type FilterChoice = { label: string; value: string };

type FilterConfig = {
  label: string;
  options: FilterChoice[];
  defaultSelected: string[];
  searchable?: boolean;
  footer?: string;
};

const FILTERS: FilterConfig[] = [
  {
    label: 'Teenused',
    options: [
      { label: 'Optometristi vastuvõtt', value: 'optometrist' },
      { label: 'Silmaarsti vastuvõtt', value: 'silmaarst' },
      { label: 'Hambaarsti vastuvõtt', value: 'hambaarst' },
    ],
    defaultSelected: ['optometrist', 'silmaarst'],
  },
  {
    label: 'Arst',
    options: [
      { label: 'Dr Anna Tamm', value: 'tamm' },
      { label: 'Dr Mari Kask', value: 'kask' },
      { label: 'Dr Jaan Saar', value: 'saar' },
    ],
    defaultSelected: [],
  },
  {
    label: 'Ajavahemik',
    options: [
      { label: 'Viimane nädal', value: 'week' },
      { label: 'Viimane kuu', value: 'month' },
      { label: 'Viimane aasta', value: 'year' },
    ],
    defaultSelected: [],
  },
  {
    label: 'Raviasutus',
    options: [
      { label: 'Fertilitas', value: 'fertilitas' },
      { label: 'Ida-Tallinna Keskhaigla', value: 'itk' },
      { label: 'Lääne-Tallinna Keskhaigla', value: 'ltkh' },
      { label: 'Põhja-Eesti Regionaalhaigla', value: 'perh' },
      { label: 'Tallinna Lastehaigla', value: 'lastehaigla' },
    ],
    defaultSelected: ['perh', 'lastehaigla'],
    searchable: true,
    footer: 'Lisa asutus',
  },
];

/**
 * Announces the search result: the count for screen readers only, and a visible "no results" row,
 * spaced like an item, when nothing matches.
 */
const SearchStatus = ({ query, count }: { query: string; count: number }) => {
  const { getLabel } = useLabels();

  return (
    <div role="status">
      {query.trim() &&
        (count ? (
          <span className="sr-only">{getLabel('search.results-count', count)}</span>
        ) : (
          <div style={{ paddingTop: 'calc(2 * var(--dropdown-item-padding-y))' }}>
            <Text color="tertiary">{getLabel('search.no-results')}</Text>
          </div>
        ))}
    </div>
  );
};

const FilterDropdown = ({ label, options, defaultSelected, searchable, footer }: FilterConfig) => {
  const [selected, setSelected] = React.useState(defaultSelected);
  const [query, setQuery] = React.useState('');
  const id = `filter-${label.toLowerCase()}`;

  const visible = options.filter((option) => option.label.toLowerCase().includes(query.trim().toLowerCase()));
  const allSelected = visible.length > 0 && visible.every((option) => selected.includes(option.value));
  const someSelected = visible.some((option) => selected.includes(option.value));
  const offset = searchable ? 1 : 0;

  const toggle = (value: string) => (_value: string, checked: boolean) => {
    setSelected((prev) => (checked ? [...prev, value] : prev.filter((v) => v !== value)));
  };

  const toggleAll = (_value: string, checked: boolean) => {
    const values = visible.map((option) => option.value);
    setSelected((prev) =>
      checked ? [...prev.filter((v) => !values.includes(v)), ...values] : prev.filter((v) => !values.includes(v))
    );
  };

  return (
    <Dropdown width={searchable ? 300 : undefined} maxHeight={searchable ? '12rem' : undefined}>
      <Dropdown.Trigger>
        <Button visualType="secondary" size="small" iconRight={{ name: 'arrow_drop_down', filled: true }}>
          <span className="flex align-items-center gap-1">
            {label}
            {selected.length > 0 && <StatusBadge color="brand">{String(selected.length)}</StatusBadge>}
          </span>
        </Button>
      </Dropdown.Trigger>

      <Dropdown.Content>
        {searchable && (
          <Dropdown.Header>
            <Search id={`${id}-search`} label={`Otsi: ${label}`} hideLabel value={query} onChange={setQuery} />
            <SearchStatus query={query} count={visible.length} />
          </Dropdown.Header>
        )}
        {searchable && visible.length > 0 && (
          <Dropdown.Item index={0}>
            <Checkbox
              id={`${id}-all`}
              label="Vali kõik"
              value="all"
              checked={allSelected}
              indeterminate={someSelected && !allSelected}
              onChange={toggleAll}
              name=""
            />
          </Dropdown.Item>
        )}
        {searchable && visible.length > 0 && <Dropdown.Separator />}
        {visible.map((option, i) => (
          <Dropdown.Item key={option.value} index={i + offset}>
            <Checkbox
              id={`${id}-${option.value}`}
              label={option.label}
              value={option.value}
              checked={selected.includes(option.value)}
              onChange={toggle(option.value)}
              name=""
            />
          </Dropdown.Item>
        ))}
        {footer && (
          <Dropdown.Footer>
            <Button visualType="secondary" size="small" iconLeft="add" fullWidth>
              {footer}
            </Button>
          </Dropdown.Footer>
        )}
      </Dropdown.Content>
    </Dropdown>
  );
};

const REPRESENTATIVES = [
  { name: 'Lauri Lepp', code: '49504080254' },
  { name: 'Mart Mardivere', code: '39504080254' },
  { name: 'Madis Mets', code: '39504080254' },
  { name: 'Kalle Kaasik', code: '39504080254' },
  { name: 'Pille Porgand', code: '49504080254' },
  { name: 'Kert Kasemets', code: '39504080254' },
];

const RepresentativeSearch = () => {
  const [query, setQuery] = React.useState('');
  const q = query.trim().toLowerCase();
  const filtered = q
    ? REPRESENTATIVES.filter((rep) => rep.name.toLowerCase().includes(q) || rep.code.includes(q))
    : REPRESENTATIVES;

  return (
    <Dropdown width={300} maxHeight="12rem">
      <Dropdown.Trigger>
        <Button visualType="neutral" iconRight="keyboard_arrow_down">
          Vali esindatav
        </Button>
      </Dropdown.Trigger>

      <Dropdown.Content>
        <Dropdown.Header>
          <Search id="dropdown-search" label="Otsi esindatavat" hideLabel value={query} onChange={setQuery} />
          <SearchStatus query={query} count={filtered.length} />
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

        <Dropdown.Footer>
          <Button visualType="secondary" size="small" iconLeft="add" fullWidth>
            Lisa esindatav
          </Button>
        </Dropdown.Footer>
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
 * Dropdowns in context.
 *
 * - **Filters**: a row of filters, each a `Dropdown` with checkbox items. The last one adds a search field in
 *   `Dropdown.Header`, "Vali kõik" above a separator, a `maxHeight` and a `Dropdown.Footer` action. For a real
 *   filter bar, use `Filter` (see Filter → Examples).
 * - **Search with footer**: a search field in `Dropdown.Header` sits above the items, outside the menu, so the
 *   field keeps its own semantics and gets focus when the user opens the dropdown. ArrowDown moves to the first
 *   item and ArrowUp on the first item comes back.
 *
 * Both announce the search result in a `role="status"` region under the search field: the number of results for
 * screen readers only, and a visible "Tulemusi ei leitud" when nothing matches.
 */
export const UsageExample: Story = {
  name: 'Usage example',
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <div className="flex flex-column gap-3">
      <div style={usageBox}>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((filter) => (
            <FilterDropdown key={filter.label} {...filter} />
          ))}
        </div>
      </div>
      <div style={usageBox}>
        <div className="flex">
          <RepresentativeSearch />
        </div>
      </div>
    </div>
  ),
};

const SORT_OPTIONS = ['Uuemad ees', 'Vanemad ees', 'Taotluse nimi A–Ü', 'Taotluse nimi Ü–A'];

/**
 * Dropdown has no mobile mode of its own. To show the choices in a `Sheet` on small screens, pick the
 * component with `useBreakpoint` and render the options as a `RadioGroup` in the sheet. Choosing an
 * option closes the sheet. Resize the canvas below `md` to see the sheet.
 */
export const MobileSheet: Story = {
  name: 'Mobile sheet',
  parameters: { chromatic: { disableSnapshot: true } },
  render: function MobileSheetStory() {
    const [sort, setSort] = React.useState(SORT_OPTIONS[0]);
    const [sheetOpen, setSheetOpen] = React.useState(false);
    const isMobile = isBreakpointBelow(useBreakpoint(), 'md');

    const trigger = (
      <Button visualType="link" iconRight="expand_more">
        Sorteeri: {sort}
      </Button>
    );

    if (isMobile) {
      return (
        <Sheet open={sheetOpen} onToggle={setSheetOpen}>
          <Sheet.Trigger>{trigger}</Sheet.Trigger>
          <Sheet.Content>
            <Sheet.Header title="Sorteeri" variant="default" />
            <Sheet.Body>
              <RadioGroup
                label="Sorteeri"
                hideLabel
                name="mobile-sheet-sort"
                value={sort}
                onChange={(value) => {
                  setSort(value);
                  setSheetOpen(false);
                }}
              >
                {SORT_OPTIONS.map((option, i) => (
                  <Radio key={option} id={`mobile-sheet-sort-${i}`} value={option} label={option} />
                ))}
              </RadioGroup>
            </Sheet.Body>
          </Sheet.Content>
        </Sheet>
      );
    }

    return (
      <Dropdown>
        <Dropdown.Trigger>{trigger}</Dropdown.Trigger>
        <Dropdown.Content>
          {SORT_OPTIONS.map((option, i) => (
            <Dropdown.Item key={option} index={i} active={sort === option} onClick={() => setSort(option)}>
              {option}
            </Dropdown.Item>
          ))}
        </Dropdown.Content>
      </Dropdown>
    );
  },
};

/**
 * Set `maxHeight` to limit the height of the dropdown's scrollable body. When the content is taller,
 * the body scrolls; accepts a `number` (px) or any CSS length string (e.g. `'20rem'`, `'50vh'`).
 * Prefer rem, so the maximum height scales with the user's font size.
 */
export const MaxHeight: Story = {
  name: 'Max height',
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <Row>
      <Col width="auto">
        <Dropdown maxHeight="15rem" width={280}>
          <Dropdown.Trigger>
            <Button visualType="secondary" iconRight="keyboard_arrow_down">
              Vali raviasutus
            </Button>
          </Dropdown.Trigger>
          <Dropdown.Content>
            {[
              'Fertilitas',
              'Ida-Tallinna Keskhaigla',
              'Lääne-Tallinna Keskhaigla',
              'Põhja-Eesti Regionaalhaigla',
              'Tallinna Lastehaigla',
              'Tartu Ülikooli Kliinikum',
              'Pärnu Haigla',
              'Narva Haigla',
              'Viljandi Haigla',
              'Kuressaare Haigla',
            ].map((label, index) => (
              <Dropdown.Item key={label} index={index}>
                {label}
              </Dropdown.Item>
            ))}
          </Dropdown.Content>
        </Dropdown>
      </Col>
    </Row>
  ),
};

/**
 * With `hideOnScroll`, scrolling the page or any scrollable ancestor closes the dropdown; scrolling
 * the dropdown's own items keeps it open.
 */
export const HideOnScroll: Story = {
  name: 'Hide on scroll',
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <div
      style={{
        height: '15rem',
        overflowY: 'auto',
        border: '1px solid var(--general-border-primary)',
        borderRadius: 'var(--card-radius-rounded)',
      }}
    >
      <div style={{ padding: '1rem 1rem 30rem' }}>
        <Dropdown hideOnScroll maxHeight="10rem" width={280}>
          <Dropdown.Trigger>
            <Button visualType="secondary" iconRight="keyboard_arrow_down">
              Vali raviasutus
            </Button>
          </Dropdown.Trigger>
          <Dropdown.Content>
            {[
              'Fertilitas',
              'Ida-Tallinna Keskhaigla',
              'Lääne-Tallinna Keskhaigla',
              'Põhja-Eesti Regionaalhaigla',
              'Tallinna Lastehaigla',
              'Tartu Ülikooli Kliinikum',
              'Pärnu Haigla',
              'Narva Haigla',
              'Viljandi Haigla',
              'Kuressaare Haigla',
            ].map((label, index) => (
              <Dropdown.Item key={label} index={index}>
                {label}
              </Dropdown.Item>
            ))}
          </Dropdown.Content>
        </Dropdown>
      </div>
    </div>
  ),
};

/**
 * Visual-regression only. Every other story renders a closed trigger, so the menu itself was
 * never captured. These three render the variants open, grouped so the whole surface costs
 * three snapshots instead of one per variant: item content here, container chrome and control
 * items below. Each menu gets an explicit `width` so the open menus keep to their own column.
 */
export const OpenItemsForVisualTest: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: {
    a11y: {
      config: {
        rules: [
          // `aria-hidden-focus`: @floating-ui/react wraps a non-modal floating element in two
          // `data-floating-ui-focus-guard` spans that carry tabindex="0" with aria-hidden="true"
          // by its own design. Pre-existing in every open dropdown.
          { id: 'aria-hidden-focus', enabled: false },
        ],
      },
    },
  },
  render: () => (
    <Row>
      <Col xs={4}>
        <Dropdown defaultOpen width={260}>
          <Dropdown.Trigger>
            <Button visualType="secondary" iconRight="keyboard_arrow_down">
              Loo
            </Button>
          </Dropdown.Trigger>
          <Dropdown.Content>
            <Dropdown.Item index={0}>Juurdepääs terviseandmetele</Dropdown.Item>
            <Dropdown.Item index={1} active>
              Tahteavaldus
            </Dropdown.Item>
            <Dropdown.Item index={2} disabled>
              Kontaktid
            </Dropdown.Item>
          </Dropdown.Content>
        </Dropdown>
      </Col>
      <Col xs={4}>
        <Dropdown defaultOpen width={260}>
          <Dropdown.Trigger>
            <Button visualType="secondary" iconLeft="more_vert">
              Veel
            </Button>
          </Dropdown.Trigger>
          <Dropdown.Content>
            <Dropdown.Item index={0}>
              <OptionContent icon="download">
                <OptionContent.Label>Laadi alla</OptionContent.Label>
              </OptionContent>
            </Dropdown.Item>
            <Dropdown.Item index={1}>
              <OptionContent icon="add">
                <OptionContent.Label>Lisa</OptionContent.Label>
              </OptionContent>
            </Dropdown.Item>
            <Dropdown.Item index={2}>
              <OptionContent icon="delete">
                <OptionContent.Label>Kustuta</OptionContent.Label>
              </OptionContent>
            </Dropdown.Item>
          </Dropdown.Content>
        </Dropdown>
      </Col>
      <Col xs={4}>
        <Dropdown defaultOpen width={320}>
          <Dropdown.Trigger>
            <Button visualType="secondary" iconLeft="share" iconRight="keyboard_arrow_down">
              Jaga juurdepääsu
            </Button>
          </Dropdown.Trigger>
          <Dropdown.Content>
            <Dropdown.Item index={0} active>
              <div className="flex flex-column">
                <Text>Juurdepääs terviseandmetele</Text>
                <Text color="tertiary" modifiers="small">
                  Arstid näevad sinu terviseandmeid
                </Text>
              </div>
            </Dropdown.Item>
            <Dropdown.Item index={1}>
              <div className="flex align-items-center justify-content-between">
                <Text>Tallinn</Text>
                <Text color="tertiary" modifiers="small">
                  3 vaba aega
                </Text>
              </div>
            </Dropdown.Item>
          </Dropdown.Content>
        </Dropdown>
      </Col>
    </Row>
  ),
};

/**
 * Visual-regression only. `divided`, `Dropdown.Separator` and the `maxHeight` scroll cap are all
 * container chrome, invisible until the menu is open.
 */
export const OpenChromeForVisualTest: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: {
    a11y: {
      config: {
        rules: [
          // `aria-hidden-focus`: @floating-ui/react wraps a non-modal floating element in two
          // `data-floating-ui-focus-guard` spans that carry tabindex="0" with aria-hidden="true"
          // by its own design. Pre-existing in every open dropdown.
          { id: 'aria-hidden-focus', enabled: false },
        ],
      },
    },
  },
  render: () => (
    <Row>
      <Col xs={4}>
        <Dropdown defaultOpen divided width={240}>
          <Dropdown.Trigger>
            <Button
              visualType="secondary"
              iconLeft={{ name: 'account_circle', filled: true }}
              iconRight="keyboard_arrow_down"
            >
              Konto
            </Button>
          </Dropdown.Trigger>
          <Dropdown.Content>
            <Dropdown.Item index={0}>Profiil</Dropdown.Item>
            <Dropdown.Item index={1}>Turvalisus</Dropdown.Item>
            <Dropdown.Item index={2}>Arveldus</Dropdown.Item>
          </Dropdown.Content>
        </Dropdown>
      </Col>
      <Col xs={4}>
        <Dropdown defaultOpen width={240}>
          <Dropdown.Trigger>
            <Button visualType="secondary" iconRight="keyboard_arrow_down">
              Rohkem tegevusi
            </Button>
          </Dropdown.Trigger>
          <Dropdown.Content>
            <Dropdown.Item index={0}>
              <OptionContent icon="edit">
                <OptionContent.Label>Muuda</OptionContent.Label>
              </OptionContent>
            </Dropdown.Item>
            <Dropdown.Separator />
            <Dropdown.Item index={1}>
              <OptionContent icon="delete">
                <OptionContent.Label>Kustuta</OptionContent.Label>
              </OptionContent>
            </Dropdown.Item>
          </Dropdown.Content>
        </Dropdown>
      </Col>
      <Col xs={4}>
        <Dropdown defaultOpen maxHeight={200} width={280}>
          <Dropdown.Trigger>
            <Button visualType="secondary" iconRight="keyboard_arrow_down">
              Vali raviasutus
            </Button>
          </Dropdown.Trigger>
          <Dropdown.Content>
            {[
              'Fertilitas',
              'Ida-Tallinna Keskhaigla',
              'Lääne-Tallinna Keskhaigla',
              'Põhja-Eesti Regionaalhaigla',
              'Tallinna Lastehaigla',
              'Tartu Ülikooli Kliinikum',
              'Pärnu Haigla',
            ].map((label, index) => (
              <Dropdown.Item key={label} index={index}>
                {label}
              </Dropdown.Item>
            ))}
          </Dropdown.Content>
        </Dropdown>
      </Col>
    </Row>
  ),
};

/**
 * Visual-regression only. `indent` on Checkbox and Radio items only reads as a hierarchy once the
 * rows are visible next to each other.
 */
export const OpenControlItemsForVisualTest: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: {
    a11y: {
      config: {
        rules: [
          // `aria-hidden-focus`: @floating-ui/react wraps a non-modal floating element in two
          // `data-floating-ui-focus-guard` spans that carry tabindex="0" with aria-hidden="true"
          // by its own design. Pre-existing in every open dropdown.
          { id: 'aria-hidden-focus', enabled: false },
        ],
      },
    },
  },
  render: () => (
    <Row>
      <Col xs={4}>
        <Dropdown defaultOpen width={240}>
          <Dropdown.Trigger>
            <Button visualType="primary" iconRight="keyboard_arrow_down">
              Asukohad (1)
            </Button>
          </Dropdown.Trigger>
          <Dropdown.Content>
            <Dropdown.Item index={0}>
              <Checkbox id="vt-parnu" label="Pärnu" value="parnu" name="" defaultChecked />
            </Dropdown.Item>
            <Dropdown.Item index={1}>
              <Checkbox id="vt-tartu" label="Tartu" value="tartu" name="" />
            </Dropdown.Item>
          </Dropdown.Content>
        </Dropdown>
      </Col>
      <Col xs={4}>
        <Dropdown defaultOpen width={240}>
          <Dropdown.Trigger>
            <Button visualType="link" iconRight="keyboard_arrow_down">
              Linn: Tallinn
            </Button>
          </Dropdown.Trigger>
          <Dropdown.Content>
            <Dropdown.Item index={0}>
              <Radio id="vt-city-tallinn" name="vt-city" value="tallinn" label="Tallinn" defaultChecked />
            </Dropdown.Item>
            <Dropdown.Item index={1}>
              <Radio id="vt-city-tartu" name="vt-city" value="tartu" label="Tartu" />
            </Dropdown.Item>
          </Dropdown.Content>
        </Dropdown>
      </Col>
      <Col xs={4}>
        <Dropdown defaultOpen width={240}>
          <Dropdown.Trigger>
            <Button visualType="secondary" iconRight="keyboard_arrow_down">
              Kõik asukohad
            </Button>
          </Dropdown.Trigger>
          <Dropdown.Content>
            <Dropdown.Item index={0}>
              <Checkbox id="vt-all" label="Kõik asukohad" value="" name="" indeterminate />
            </Dropdown.Item>
            <Dropdown.Item index={1} indent={1}>
              <Checkbox id="vt-ind-tallinn" label="Tallinn" value="tallinn" name="" defaultChecked />
            </Dropdown.Item>
            <Dropdown.Item index={2} indent={1}>
              <Checkbox id="vt-ind-tartu" label="Tartu" value="tartu" name="" />
            </Dropdown.Item>
          </Dropdown.Content>
        </Dropdown>
      </Col>
    </Row>
  ),
};
