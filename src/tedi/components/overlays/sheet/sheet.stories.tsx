import type { Meta, StoryObj } from '@storybook/react-vite';
import { ReactNode, useState } from 'react';
import { expect, waitFor, within } from 'storybook/test';

import {
  getPrimaryComponentProps,
  getSubcomponentProps,
  subcomponentArgTypes,
} from '../../../../../.storybook/subcomponent-controls';
import { VISUAL_TEST_VIEWPORTS } from '../../../../../.storybook/visual-test-story';
import { Icon } from '../../base/icon/icon';
import { Heading } from '../../base/typography/heading/heading';
import { Text } from '../../base/typography/text/text';
import { Button } from '../../buttons/button/button';
import { ClosingButton } from '../../buttons/closing-button/closing-button';
import { Accordion } from '../../content/accordion/accordion';
import { TextGroup } from '../../content/text-group/text-group';
import { Checkbox } from '../../form/checkbox';
import { ChoiceGroup } from '../../form/choice-group/choice-group';
import { DateField } from '../../form/date-field/date-field';
import { Radio } from '../../form/radio';
import { Search } from '../../form/search/search';
import { TextField } from '../../form/textfield/textfield';
import { TimeField } from '../../form/time-field/time-field';
import { VerticalSpacing } from '../../layout/vertical-spacing';
import { Separator } from '../../misc/separator/separator';
import { Tag } from '../../tags/tag/tag';
import { SheetContentProps } from './components/sheet-content/sheet-content';
import { SheetFooterProps } from './components/sheet-footer/sheet-footer';
import { SheetHeaderProps } from './components/sheet-header/sheet-header';
import { Sheet, SheetProps } from './sheet';

const FIGMA_URL = 'https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-READY-2.102.102?node-id=65376-125297&m=dev';

/**
 * <a href="https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-READY-2.102.102?node-id=65376-125297&m=dev" target="_blank">Figma ↗</a><br/>
 * <a href="https://www.tedi.ee/1ee8444b7/p/502b36-sheet" target="_blank">Zeroheight ↗</a>
 */
const meta: Meta<typeof Sheet> = {
  component: Sheet,
  subcomponents: {
    'Sheet.Group': Sheet.Group,
    'Sheet.Trigger': Sheet.Trigger,
    'Sheet.Content': Sheet.Content,
    'Sheet.Header': Sheet.Header,
    'Sheet.Body': Sheet.Body,
    'Sheet.Footer': Sheet.Footer,
    'Sheet.Closer': Sheet.Closer,
  },
  title: 'TEDI-Ready/Components/Overlay/Sheet',
  parameters: {
    chromatic: { disableSnapshot: true },
    design: {
      type: 'figma',
      url: FIGMA_URL,
    },
  },
};

export default meta;
type Story = StoryObj<typeof Sheet>;

const visualTest: Story = {
  parameters: { chromatic: { disableSnapshot: false, viewports: VISUAL_TEST_VIEWPORTS } },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await waitFor(() => expect(body.getByRole('dialog')).toHaveAttribute('data-status', 'open'));
  },
};

// Dropdown-style rows without Dropdown's menu context.
const exampleRowStyles = `
  .sheet-example-row {
    display: flex;
    gap: var(--layout-grid-gutters-08);
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: var(--dropdown-item-padding-y) var(--tedi-sheet-padding-x);
    font: inherit;
    color: var(--dropdown-item-default-text);
    text-align: left;
    cursor: pointer;
    background: none;
    border: none;
  }

  .sheet-example-row:hover {
    color: var(--dropdown-item-hover-text);
    background: var(--dropdown-item-hover-background);
  }

  .sheet-example-row--bleed {
    width: calc(100% + 2 * var(--tedi-sheet-padding-x));
    margin-inline: calc(-1 * var(--tedi-sheet-padding-x));
  }
`;

const SheetSection = ({ children }: { children: ReactNode }): JSX.Element => (
  <div style={{ padding: 'var(--tedi-sheet-padding-x)' }}>{children}</div>
);

const moreActions = (
  <Button visualType="secondary" icon="more_vert">
    Rohkem valikuid
  </Button>
);

const ApplyFooter = ({ more = false }: { more?: boolean }): JSX.Element => (
  <Sheet.Footer fullWidth endSlot={more ? moreActions : undefined}>
    <Sheet.Closer>
      <Button visualType="secondary">Tühista</Button>
    </Sheet.Closer>
    <Button>Rakenda</Button>
  </Sheet.Footer>
);

type TriggerVariant = 'primary' | 'secondary' | 'neutral';

interface TriggerSpec {
  label?: string;
  icon?: string;
  visualType?: TriggerVariant;
}

const labeledTrigger = (
  caption: string | undefined,
  content: JSX.Element,
  trigger: TriggerSpec = {},
  sheetProps: Partial<SheetProps> = {}
) => {
  const { label = 'Seaded', icon = 'tune', visualType = 'secondary' } = trigger;
  return (
    <VerticalSpacing size={0.25} key={caption ?? label}>
      {caption && (
        <Text modifiers="small" color="secondary">
          {caption}
        </Text>
      )}
      {/* Keep Floating UI's focus guards outside VerticalSpacing's child layout. */}
      <div>
        <Sheet {...sheetProps}>
          <Sheet.Trigger>
            <Button visualType={visualType} iconLeft={icon}>
              {label}
            </Button>
          </Sheet.Trigger>
          {content}
        </Sheet>
      </div>
    </VerticalSpacing>
  );
};

interface Example extends TriggerSpec {
  caption: string;
  content: JSX.Element;
  sheetProps?: Partial<SheetProps>;
}

const ExampleRow = ({ children }: { children: ReactNode }): JSX.Element => (
  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '1rem' }}>{children}</div>
);

const exampleRow = (examples: Example[], groupLabel?: string) => (
  <ExampleRow>
    {examples.map((ex) =>
      labeledTrigger(
        // A caption that only repeats the group label is left out.
        ex.caption === groupLabel ? undefined : ex.caption,
        ex.content,
        { label: ex.label, icon: ex.icon, visualType: ex.visualType },
        ex.sheetProps
      )
    )}
  </ExampleRow>
);

const exampleGroup = (label: string, examples: Example[]) => (
  <div key={label}>
    <VerticalSpacing size={0.75}>
      <div>
        <Text modifiers="bold">{label}</Text>
      </div>
      {exampleRow(examples, label)}
    </VerticalSpacing>
  </div>
);

const settingsBody = (idPrefix: string) => (
  <Checkbox.Group label="Seaded" hideLabel name={`${idPrefix}-settings`} defaultValue={['lengths']}>
    <Checkbox id={`${idPrefix}-lengths`} value="lengths" label="Näita pikkusi" />
    <Checkbox id={`${idPrefix}-angles`} value="angles" label="Näita nurki" />
  </Checkbox.Group>
);

const notificationsBody = (
  <VerticalSpacing size={0.75}>
    <TextGroup type="vertical" label="Täna, 09:12" value="Teie taotlus on menetlusse võetud" />
    <TextGroup type="vertical" label="Eile, 16:40" value="Uus dokument on allkirjastamiseks valmis" />
  </VerticalSpacing>
);

const filterChoices = (idPrefix: string) => (
  <>
    <SheetSection>
      <ChoiceGroup
        id={`${idPrefix}-status`}
        name={`${idPrefix}-status`}
        label="Kirjade olek"
        hideLabel
        inputType="radio"
        defaultValue="all"
        items={[
          { id: `${idPrefix}-status-all`, label: 'Kõik', value: 'all' },
          { id: `${idPrefix}-status-unread`, label: 'Ainult lugemata', value: 'unread' },
        ]}
      />
    </SheetSection>
    <Separator spacing={0} />
    <SheetSection>
      <ChoiceGroup
        id={`${idPrefix}-sort`}
        name={`${idPrefix}-sort`}
        label="Järjestus"
        hideLabel
        inputType="radio"
        defaultValue="unread-top"
        items={[
          { id: `${idPrefix}-sort-unread`, label: 'Lugemata kõige üleval', value: 'unread-top' },
          { id: `${idPrefix}-sort-date`, label: 'Kuupäeva järgi', value: 'date' },
        ]}
      />
    </SheetSection>
  </>
);

const dateTimeBody = (idPrefix: string) => (
  <VerticalSpacing size={1}>
    <DateField id={`${idPrefix}-date`} label="Kuupäev" />
    <TimeField id={`${idPrefix}-time`} label="Aeg" />
    <Checkbox id={`${idPrefix}-reminder`} name={`${idPrefix}-reminder`} value="reminder" label="Lisa meeldetuletus" />
  </VerticalSpacing>
);

const headerExample = (idPrefix: string, header: JSX.Element, contentProps: Partial<SheetContentProps> = {}) => (
  <Sheet.Content {...contentProps}>
    {header}
    <Sheet.Body>{settingsBody(idPrefix)}</Sheet.Body>
  </Sheet.Content>
);

const notificationsExample = (header: JSX.Element) => (
  <Sheet.Content>
    {header}
    <Sheet.Body>{notificationsBody}</Sheet.Body>
  </Sheet.Content>
);

const ALL_SENDERS = [
  'SK ID Solutions AS',
  'Politsei- ja Piirivalveamet',
  'Sihtasutus Kutsekoda',
  'Siseministeerium',
  'Riigi Infosüsteemide Amet',
];

const SENDER_GROUPS = [
  { title: 'Maksu- ja Tolliamet', senders: ['Maksu- ja Tolliamet', 'Maksu- ja Tolliamet registrid', 'Tolliosakond'] },
  { title: 'Tartu Maakohus', senders: ['Tartu Maakohus registriosakond', 'Tartu Maakohus kinnistusosakond'] },
];

const SENDERS = [...ALL_SENDERS, ...SENDER_GROUPS.flatMap((group) => group.senders)];

interface SenderSelectionProps {
  idPrefix: string;
  selected: string[];
  onChange: (selected: string[]) => void;
}

const SenderSelection = ({ idPrefix, selected, onChange }: SenderSelectionProps): JSX.Element => {
  const [query, setQuery] = useState('');
  const matches = (label: string) => label.toLowerCase().includes(query.trim().toLowerCase());
  const visibleSenders = ALL_SENDERS.filter(matches);
  const visibleGroups = SENDER_GROUPS.map((group) => ({
    ...group,
    senders: group.senders.filter((sender) => matches(group.title) || matches(sender)),
  })).filter((group) => group.senders.length > 0);

  const senderCheckbox = (sender: string) => (
    <Checkbox key={sender} id={`${idPrefix}-${SENDERS.indexOf(sender)}`} value={sender} label={sender} />
  );

  return (
    <VerticalSpacing size={1}>
      <Search
        id={`${idPrefix}-search`}
        label="Otsi saatjat"
        hideLabel
        placeholder="Otsi"
        value={query}
        onChange={setQuery}
      />
      <Checkbox
        id={`${idPrefix}-all`}
        name={`${idPrefix}-all`}
        value="all"
        label="Kõik saatjad"
        checked={selected.length === SENDERS.length}
        indeterminate={selected.length > 0 && selected.length < SENDERS.length}
        onChange={(_, checked) => onChange(checked ? SENDERS : [])}
      />
      <Separator spacing={0} />
      {visibleSenders.length > 0 && (
        <Checkbox.Group label="Saatjad" hideLabel value={selected} onChange={onChange}>
          {visibleSenders.map(senderCheckbox)}
        </Checkbox.Group>
      )}
      {visibleGroups.length > 0 && (
        <Accordion>
          {visibleGroups.map((group) => (
            <Accordion.Item
              key={group.title}
              defaultExpanded={group.title === 'Tartu Maakohus'}
              expanded={query.trim() ? true : undefined}
            >
              <Accordion.Item.Header
                showExpandLabel={false}
                title={group.title}
                afterTitle={<Tag color="primary">{group.senders.length}</Tag>}
                expandActionPosition="end"
              />
              <Accordion.Item.Content>
                <Checkbox.Group label={group.title} hideLabel value={selected} onChange={onChange}>
                  {group.senders.map(senderCheckbox)}
                </Checkbox.Group>
              </Accordion.Item.Content>
            </Accordion.Item>
          ))}
        </Accordion>
      )}
      {visibleSenders.length === 0 && visibleGroups.length === 0 && <Text>Saatjaid ei leitud.</Text>}
    </VerticalSpacing>
  );
};

/** Navigate between filters and sender selection without losing either form's values. */
function ContentNavigationSheet(): JSX.Element {
  const [step, setStep] = useState<'filters' | 'senders'>('filters');
  const [selected, setSelected] = useState(ALL_SENDERS.slice(0, 2));

  return (
    <Sheet
      onToggle={(open) => {
        if (open) setStep('filters');
      }}
    >
      <style>{exampleRowStyles}</style>
      <Sheet.Trigger>
        <Button visualType="neutral" iconLeft="tune">
          Filtreeri
        </Button>
      </Sheet.Trigger>
      <Sheet.Content>
        <Sheet.Header
          closeButton
          title={step === 'filters' ? 'Filtreerimine' : 'Saatja'}
          variant="default"
          startSlot={
            step === 'senders' ? (
              <Button visualType="neutral" size="small" icon="arrow_back" onClick={() => setStep('filters')}>
                Tagasi
              </Button>
            ) : undefined
          }
        />
        <Sheet.Body padding="none">
          <div hidden={step !== 'filters'}>
            <SheetSection>
              <button
                type="button"
                onClick={() => setStep('senders')}
                className="sheet-example-row sheet-example-row--bleed"
              >
                <Text>Saatja</Text>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {selected.length > 0 && <Tag color="primary">{selected.length}</Tag>}
                  <Icon name="arrow_forward" color="brand" />
                </span>
              </button>
            </SheetSection>
            <Separator spacing={0} />
            {filterChoices('sheet-filter')}
          </div>
          <div hidden={step !== 'senders'}>
            <SheetSection>
              <SenderSelection idPrefix="sheet-filter-senders" selected={selected} onChange={setSelected} />
            </SheetSection>
          </div>
        </Sheet.Body>
        {step === 'filters' ? (
          <ApplyFooter />
        ) : (
          <Sheet.Footer fullWidth>
            <Button visualType="secondary" onClick={() => setStep('filters')}>
              Tagasi
            </Button>
            <Button onClick={() => setStep('filters')}>Rakenda</Button>
          </Sheet.Footer>
        )}
      </Sheet.Content>
    </Sheet>
  );
}

const dockedSheetProps: Partial<SheetProps> = { closeOnBackdropClick: false };
const dockedContentProps: Partial<SheetContentProps> = { trapFocus: false, lockScroll: false };

const MAP_LAYERS = ['Hübriidkaart', 'Reljeef', 'Katastriüksused', 'Kitsendused', 'Aadressandmed'];

const scrollableForm = (
  <VerticalSpacing size={1}>
    {['Eesnimi', 'Perekonnanimi', 'E-post', 'Telefon', 'Aadress', 'Sihtnumber', 'Linn', 'Maakond', 'Lisainfo'].map(
      (label, index) => (
        <TextField key={label} id={`sheet-scroll-field-${index}`} label={label} />
      )
    )}
  </VerticalSpacing>
);

export const Default: StoryObj = {
  argTypes: {
    ...subcomponentArgTypes(Sheet.Content, {
      category: 'Sheet.Content',
      prefix: 'content',
      exclude: ['children', 'initialFocus', 'aria-labelledby', 'aria-label', 'snapPoints', 'defaultSnapPoint'],
    }),
    ...subcomponentArgTypes(Sheet.Header, {
      category: 'Sheet.Header',
      prefix: 'header',
      include: ['title', 'headingLevel', 'variant', 'titlePosition', 'collapsible', 'closeButton'],
    }),
    ...subcomponentArgTypes(Sheet.Footer, {
      category: 'Sheet.Footer',
      prefix: 'footer',
      include: ['align', 'fullWidth'],
    }),
  },
  args: {
    header__title: 'Filtreerimine',
    header__variant: 'default',
    footer__fullWidth: true,
  },
  render: (args: Record<string, unknown>) => (
    <Sheet {...getPrimaryComponentProps<SheetProps>(args)}>
      <Sheet.Trigger>
        <Button visualType="neutral" iconLeft="tune">
          Filtreeri
        </Button>
      </Sheet.Trigger>
      <Sheet.Content {...getSubcomponentProps<SheetContentProps>(args, 'content')}>
        <Sheet.Header {...getSubcomponentProps<SheetHeaderProps>(args, 'header')} />
        <Sheet.Body padding="none">{filterChoices('sheet-default')}</Sheet.Body>
        <Sheet.Footer {...getSubcomponentProps<SheetFooterProps>(args, 'footer')} endSlot={moreActions}>
          <Sheet.Closer>
            <Button visualType="secondary">Tühista</Button>
          </Sheet.Closer>
          <Button>Rakenda</Button>
        </Sheet.Footer>
      </Sheet.Content>
    </Sheet>
  ),
};

export const ActionsSlot: Story = {
  render: () =>
    exampleRow([
      {
        caption: 'With footer',
        content: (
          <Sheet.Content>
            <Sheet.Header closeButton title="Seaded" variant="default" />
            <Sheet.Body>{settingsBody('sheet-actions-footer')}</Sheet.Body>
            <ApplyFooter more />
          </Sheet.Content>
        ),
      },
      {
        caption: 'Without footer',
        label: 'Loe lähemalt',
        icon: 'info',
        content: (
          <Sheet.Content>
            <Sheet.Header closeButton title="Loe lähemalt" variant="default" />
            <Sheet.Body>
              <Text>
                Orav ehk harilik orav ehk punaorav on oravlaste sugukonda kuuluv näriline. See on ainus Eestis
                pärismaisena elav orava perekonna liik. Orava karvastiku värvus varieerub ka Eesti ulatuses: Saaremaal
                on see valdavalt hallikam, mandril punakam.
              </Text>
            </Sheet.Body>
          </Sheet.Content>
        ),
      },
    ]),
};

/** Corner radius also supports breakpoint overrides. */
export const CornerRadius: Story = {
  render: () =>
    exampleRow([
      ...(
        [
          ['24px', 'default'],
          ['4px', 'card'],
          ['0px', 'none'],
        ] as const
      ).map(([caption, radius]) => ({
        caption,
        content: (
          <Sheet.Content radius={radius}>
            <Sheet.Header closeButton title="Seaded" variant="default" />
            <Sheet.Body>{settingsBody(`sheet-radius-${radius}`)}</Sheet.Body>
          </Sheet.Content>
        ),
      })),
      {
        caption: '0px → 4px from md',
        content: (
          <Sheet.Content radius="none" md={{ radius: 'card' }}>
            <Sheet.Header closeButton title="Seaded" variant="default" />
            <Sheet.Body>{settingsBody('sheet-radius-responsive')}</Sheet.Body>
          </Sheet.Content>
        ),
      },
    ]),
};

export const HeaderVariant: Story = {
  render: () =>
    exampleRow([
      {
        caption: 'Default',
        content: (
          <Sheet.Content>
            <Sheet.Header closeButton title="Seaded" variant="default" />
            <Sheet.Body>{settingsBody('sheet-variant-default')}</Sheet.Body>
          </Sheet.Content>
        ),
      },
      {
        caption: 'Brand',
        visualType: 'primary',
        content: (
          <Sheet.Content>
            <Sheet.Header closeButton title="Seaded" variant="brand" />
            <Sheet.Body>{settingsBody('sheet-variant-brand')}</Sheet.Body>
          </Sheet.Content>
        ),
      },
    ]),
};

export const HeaderType: Story = {
  render: () => (
    <VerticalSpacing size={2}>
      {exampleGroup('Default', [
        {
          caption: 'Default',
          content: headerExample('sheet-type-default', <Sheet.Header closeButton title="Seaded" variant="default" />),
        },
      ])}
      {exampleGroup('Collapsible', [
        {
          caption: 'Heading left',
          content: headerExample(
            'sheet-type-collapsible',
            <Sheet.Header closeButton title="Seaded" variant="default" collapsible />
          ),
        },
        {
          caption: 'Heading center',
          content: headerExample(
            'sheet-type-collapsible-center',
            <Sheet.Header closeButton title="Seaded" variant="default" titlePosition="center" collapsible />
          ),
        },
      ])}
      {exampleGroup('Heading center', [
        {
          caption: 'Heading center',
          content: headerExample(
            'sheet-type-center',
            <Sheet.Header closeButton title="Seaded" variant="default" titlePosition="center" />
          ),
        },
      ])}
      {exampleGroup('Without closing button', [
        {
          caption: 'Heading left',
          content: headerExample('sheet-type-no-close', <Sheet.Header title="Seaded" variant="default" />),
        },
        {
          caption: 'Heading center',
          content: headerExample(
            'sheet-type-no-close-center',
            <Sheet.Header title="Seaded" variant="default" titlePosition="center" />
          ),
        },
      ])}
      {exampleGroup('Without handle', [
        {
          caption: 'Heading left',
          content: headerExample(
            'sheet-type-no-handle',
            <Sheet.Header closeButton title="Seaded" variant="default" />,
            {
              showHandle: false,
            }
          ),
        },
        {
          caption: 'Heading center',
          content: headerExample(
            'sheet-type-no-handle-center',
            <Sheet.Header closeButton title="Seaded" variant="default" titlePosition="center" />,
            { showHandle: false }
          ),
        },
      ])}
      {exampleGroup('With custom button', [
        {
          caption: 'Secondary closing button',
          content: headerExample(
            'sheet-type-custom-close',
            <Sheet.Header
              title="Seaded"
              variant="default"
              titlePosition="center"
              actions={
                <Sheet.Closer>
                  <Button visualType="secondary" icon="close">
                    Sulge
                  </Button>
                </Sheet.Closer>
              }
            />
          ),
        },
      ])}
      {exampleGroup('With slot', [
        {
          caption: 'Right slot',
          label: 'Teated',
          icon: 'notifications',
          content: notificationsExample(
            <Sheet.Header
              closeButton
              title="Teated"
              variant="default"
              endSlot={<Tag color="primary">2 uut teadet</Tag>}
            />
          ),
        },
        {
          caption: 'Left slot',
          label: 'Teated',
          icon: 'notifications',
          content: notificationsExample(
            <Sheet.Header closeButton title="Teated" variant="default" startSlot={<Tag color="primary">2</Tag>} />
          ),
        },
        {
          caption: 'Left and right slots',
          label: 'Teated',
          icon: 'notifications',
          content: notificationsExample(
            <Sheet.Header
              closeButton
              title="Teated"
              variant="default"
              titlePosition="center"
              startSlot={
                <Sheet.Closer>
                  <Button visualType="neutral" size="small" icon="arrow_back">
                    Tagasi
                  </Button>
                </Sheet.Closer>
              }
              endSlot={<Tag color="primary">2</Tag>}
            />
          ),
        },
      ])}
      {exampleGroup('Custom header', [
        {
          caption: 'Title with description',
          content: (
            <Sheet.Content aria-labelledby="sheet-type-custom-title">
              <Sheet.Header variant="default">
                <div className="flex flex-grow-1 align-items-center gap-2">
                  <div className="flex-grow-1">
                    <Heading element="h3" modifiers="h6" id="sheet-type-custom-title">
                      Seaded
                    </Heading>
                    <Text modifiers="small" color="secondary">
                      Muudatused salvestatakse automaatselt
                    </Text>
                  </div>
                  <Sheet.Closer>
                    <ClosingButton />
                  </Sheet.Closer>
                </div>
              </Sheet.Header>
              <Sheet.Body>{settingsBody('sheet-type-custom')}</Sheet.Body>
            </Sheet.Content>
          ),
        },
      ])}
    </VerticalSpacing>
  ),
};

/**
 * The sheet can collapse to just its header while the page remains interactive.
 *
 * - Enable `collapsible` on `Sheet.Header`.
 * - Set `trapFocus` and `lockScroll` to `false` on `Sheet.Content`. The backdrop is hidden while the sheet is collapsed.
 * - Set `closeOnBackdropClick` to `false` on `Sheet` so clicks outside don't close it.
 */
export const DockedPeek: Story = {
  render: () => (
    <Sheet {...dockedSheetProps}>
      <Sheet.Trigger>
        <Button iconLeft="calendar_month">Vali aeg</Button>
      </Sheet.Trigger>
      <Sheet.Content {...dockedContentProps}>
        <Sheet.Header closeButton title="Vali aeg" variant="brand" collapsible />
        <Sheet.Body>{dateTimeBody('sheet-docked')}</Sheet.Body>
        <ApplyFooter />
      </Sheet.Content>
    </Sheet>
  ),
};

const MultiSheetExample = ({
  docked = false,
  initiallyOpen = false,
  variant = 'default',
  titlePosition = 'start',
}: {
  docked?: boolean;
  initiallyOpen?: boolean;
  variant?: SheetHeaderProps['variant'];
  titlePosition?: SheetHeaderProps['titlePosition'];
}): JSX.Element => {
  const [measurementOpen, setMeasurementOpen] = useState(initiallyOpen);
  const [drawingOpen, setDrawingOpen] = useState(initiallyOpen);
  const [measurementCollapsed, setMeasurementCollapsed] = useState(docked);
  const [drawingCollapsed, setDrawingCollapsed] = useState(docked);

  return (
    <Sheet.Group>
      <ExampleRow>
        <Button
          onClick={() => {
            setMeasurementCollapsed(docked);
            setDrawingCollapsed(docked);
            setMeasurementOpen(true);
            setDrawingOpen(true);
          }}
        >
          Ava mõlemad paneelid
        </Button>
        <Sheet
          open={measurementOpen}
          onToggle={setMeasurementOpen}
          collapsed={measurementCollapsed}
          onCollapsedChange={setMeasurementCollapsed}
        >
          <Sheet.Trigger toggle={!docked}>
            <Button visualType="secondary" onClick={() => setMeasurementCollapsed(false)}>
              Mõõda
            </Button>
          </Sheet.Trigger>
          <Sheet.Content>
            <Sheet.Header
              title="Mõõtmine"
              variant={variant}
              titlePosition={titlePosition}
              collapsible={docked}
              closeButton={docked}
            />
            <Sheet.Body>
              <Radio.Group label="Mõõtmise tüüp" defaultValue="length">
                <Radio label="Mõõda joone pikkust" value="length" />
                <Radio label="Mõõda pindala" value="area" />
                <Radio label="Mõõda ringina" value="circle" />
              </Radio.Group>
            </Sheet.Body>
            {!docked && <ApplyFooter />}
          </Sheet.Content>
        </Sheet>
        <Sheet
          open={drawingOpen}
          onToggle={setDrawingOpen}
          collapsed={drawingCollapsed}
          onCollapsedChange={setDrawingCollapsed}
        >
          <Sheet.Trigger toggle={!docked}>
            <Button visualType="secondary" onClick={() => setDrawingCollapsed(false)}>
              Joonista
            </Button>
          </Sheet.Trigger>
          <Sheet.Content>
            <Sheet.Header
              title="Joonistamine"
              variant={variant}
              titlePosition={titlePosition}
              collapsible={docked}
              closeButton={docked}
            />
            <Sheet.Body>
              <Radio.Group label="Joonise tüüp" defaultValue="line">
                <Radio label="Joon" value="line" />
                <Radio label="Ring" value="circle" />
                <Radio label="Polügon" value="polygon" />
                <Radio label="Nool" value="arrow" />
              </Radio.Group>
            </Sheet.Body>
            {!docked && <ApplyFooter />}
          </Sheet.Content>
        </Sheet>
      </ExampleRow>
    </Sheet.Group>
  );
};

const multiSheetVariants: {
  caption: string;
  variant: SheetHeaderProps['variant'];
  titlePosition: SheetHeaderProps['titlePosition'];
}[] = [
  { caption: 'Default, heading left', variant: 'default', titlePosition: 'start' },
  { caption: 'Default, heading center', variant: 'default', titlePosition: 'center' },
  { caption: 'Brand, heading left', variant: 'brand', titlePosition: 'start' },
  { caption: 'Brand, heading center', variant: 'brand', titlePosition: 'center' },
];

const MultiSheetVariants = ({ docked = false }: { docked?: boolean }): JSX.Element => (
  <VerticalSpacing size={1.5}>
    {multiSheetVariants.map(({ caption, variant, titlePosition }) => (
      <VerticalSpacing size={0.25} key={caption}>
        <Text modifiers="small" color="secondary">
          {caption}
        </Text>
        {/* Keep Floating UI's focus guards outside VerticalSpacing's child layout. */}
        <div>
          <MultiSheetExample docked={docked} variant={variant} titlePosition={titlePosition} />
        </div>
      </VerticalSpacing>
    ))}
  </VerticalSpacing>
);

/** Select an option, switch sheets using the arrows, and return to the same selection. */
export const MultipleSheets: Story = {
  render: () => <MultiSheetVariants />,
};

/**
 * Docked sheets leave the page usable. The close button appears once a sheet is expanded; set `dockedCloseButton` on
 * `Sheet.Header` to keep it while docked. Mõõda and Joonista expand their sheet.
 */
export const MultipleSheetsDocked: Story = {
  render: () => <MultiSheetVariants docked />,
};

/**
 * Set `snapPoints={[0.4, 0.9]}` on `Sheet.Content` to let the sheet settle at 40% or 90% of the viewport height.
 *
 * - Drag the handle and release to snap to the nearest height.
 * - Drag far enough below the lowest point to close the sheet.
 * - Collapse the sheet to show only its header; expanding restores the previous snap point.
 */
export const SnapPoints: Story = {
  render: () => (
    <Sheet>
      <Sheet.Trigger>
        <Button iconLeft="layers">Kihid</Button>
      </Sheet.Trigger>
      <Sheet.Content snapPoints={[0.4, 0.9]}>
        <Sheet.Header closeButton title="Kihid" variant="default" collapsible />
        <Sheet.Body>
          <Checkbox.Group label="Kihid" hideLabel name="snap-layers">
            {MAP_LAYERS.concat(MAP_LAYERS).map((layer, i) => (
              <Checkbox key={i} id={`snap-layer-${i}`} value={layer} label={layer} />
            ))}
          </Checkbox.Group>
        </Sheet.Body>
      </Sheet.Content>
    </Sheet>
  ),
};

/**
 * `keepMounted` keeps the panel in the DOM (hidden) while closed, so its content and state
 * persist. Type into the field, close the sheet, then reopen - the value is retained.
 */
export const KeepMounted: Story = {
  render: () => (
    <Sheet>
      <Sheet.Trigger>
        <Button iconLeft="edit_note">Märkmed</Button>
      </Sheet.Trigger>
      <Sheet.Content keepMounted>
        <Sheet.Header closeButton title="Märkmed" variant="default" />
        <Sheet.Body>
          <TextField id="sheet-persisted-note" label="Märkus" placeholder="Kirjuta midagi…" />
        </Sheet.Body>
      </Sheet.Content>
    </Sheet>
  ),
};

/** The parent owns visibility via `open` + `onToggle`. */
export const Controlled: Story = {
  render: function ControlledSheet() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Ava seaded</Button>
        <Sheet open={open} onToggle={setOpen}>
          <Sheet.Content>
            <Sheet.Header closeButton title="Seaded" variant="default" />
            <Sheet.Body>{settingsBody('sheet-controlled')}</Sheet.Body>
            <Sheet.Footer fullWidth>
              <Sheet.Closer>
                <Button visualType="secondary">Tühista</Button>
              </Sheet.Closer>
              <Button onClick={() => setOpen(false)}>Salvesta</Button>
            </Sheet.Footer>
          </Sheet.Content>
        </Sheet>
      </>
    );
  },
};

/**
 * `collapsed` + `onCollapsedChange` let the page collapse or expand the sheet
 * from outside - e.g. collapse it while the user draws on the map, then pop it back open once the
 * drawing is confirmed. Collapsing only hides the body, so the form keeps its values; closing removes it.
 */
export const ControlledCollapse: Story = {
  render: function ControlledCollapse() {
    const [open, setOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(false);

    return (
      <VerticalSpacing size={1}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <Button
            visualType="neutral"
            iconLeft="edit"
            onClick={() => {
              setOpen(true);
              setCollapsed(true);
            }}
          >
            Alusta joonistamist
          </Button>
          <Button visualType="neutral" iconLeft="check" onClick={() => setCollapsed(false)} disabled={!open}>
            Kinnita joonis
          </Button>
        </div>
        <Sheet
          open={open}
          onToggle={setOpen}
          collapsed={collapsed}
          onCollapsedChange={setCollapsed}
          {...dockedSheetProps}
        >
          <Sheet.Content {...dockedContentProps}>
            <Sheet.Header closeButton title="Uus ala" variant="brand" collapsible />
            <Sheet.Body>
              <TextField id="sheet-controlled-collapse-name" label="Ala nimi" />
            </Sheet.Body>
            <Sheet.Footer fullWidth>
              <Sheet.Closer>
                <Button visualType="secondary">Tühista</Button>
              </Sheet.Closer>
              <Button>Salvesta</Button>
            </Sheet.Footer>
          </Sheet.Content>
        </Sheet>
      </VerticalSpacing>
    );
  },
};

/**
 * Open **Saatja**, change the selection, then return with **Tagasi**. Both views stay mounted
 * so their form values are preserved when navigating between them.
 */
export const ContentNavigation: Story = {
  render: () => <ContentNavigationSheet />,
};

/**
 * `maxHeight` limits the sheet height. The body scrolls while the header and footer remain visible.
 */
export const ScrollableContent: Story = {
  render: () => (
    <Sheet>
      <Sheet.Trigger>
        <Button iconLeft="edit">Ava vorm</Button>
      </Sheet.Trigger>
      <Sheet.Content maxHeight="32rem">
        <Sheet.Header closeButton title="Andmete sisestamine" variant="default" />
        <Sheet.Body>{scrollableForm}</Sheet.Body>
        <ApplyFooter />
      </Sheet.Content>
    </Sheet>
  ),
};

/**
 * `Sheet.Content`'s `padding` sets the sheet-wide padding scale - header, body and
 * footer tighten together: `default` or `small`. For edge-to-edge body content,
 * reach for `Sheet.Body padding="none"` instead.
 */
export const Padding: Story = {
  render: () => (
    <ExampleRow>
      {(['default', 'small'] as const).map((padding) =>
        labeledTrigger(
          `padding="${padding}"`,
          <Sheet.Content padding={padding}>
            <Sheet.Header closeButton title="Seaded" variant="default" />
            <Sheet.Body>{settingsBody(`sheet-padding-${padding}`)}</Sheet.Body>
            <ApplyFooter more />
          </Sheet.Content>
        )
      )}
    </ExampleRow>
  ),
};

/** `align` places the actions; `fullWidth` stretches them, with or without `right`. */
export const FooterAlignment: Story = {
  render: () => (
    <ExampleRow>
      {(['left', 'center', 'right'] as const).map((align) =>
        labeledTrigger(
          `align="${align}"`,
          <Sheet.Content>
            <Sheet.Header closeButton title="Seaded" variant="default" />
            <Sheet.Body>{settingsBody(`sheet-footer-${align}`)}</Sheet.Body>
            <Sheet.Footer align={align}>
              <Sheet.Closer>
                <Button visualType="secondary">Tühista</Button>
              </Sheet.Closer>
              <Button>Rakenda</Button>
            </Sheet.Footer>
          </Sheet.Content>
        )
      )}
      {labeledTrigger(
        'fullWidth',
        <Sheet.Content>
          <Sheet.Header closeButton title="Seaded" variant="default" />
          <Sheet.Body>{settingsBody('sheet-footer-full')}</Sheet.Body>
          <ApplyFooter />
        </Sheet.Content>
      )}
      {labeledTrigger(
        'fullWidth + right',
        <Sheet.Content>
          <Sheet.Header closeButton title="Seaded" variant="default" />
          <Sheet.Body>{settingsBody('sheet-footer-full-right')}</Sheet.Body>
          <ApplyFooter more />
        </Sheet.Content>
      )}
    </ExampleRow>
  ),
};

export const OpenForVisualTest: Story = {
  ...visualTest,
  tags: ['!dev', '!autodocs'],
  render: () => (
    <Sheet defaultOpen>
      <Sheet.Content>
        <Sheet.Header closeButton title="Filtreerimine" variant="default" />
        <Sheet.Body padding="none">{filterChoices('sheet-visual-default')}</Sheet.Body>
        <ApplyFooter more />
      </Sheet.Content>
    </Sheet>
  ),
};

export const OpenBrandForVisualTest: Story = {
  ...visualTest,
  tags: ['!dev', '!autodocs'],
  render: () => (
    <Sheet defaultOpen>
      <Sheet.Content>
        <Sheet.Header closeButton title="Vali aeg" variant="brand" collapsible />
        <Sheet.Body>{dateTimeBody('sheet-visual-brand')}</Sheet.Body>
        <ApplyFooter />
      </Sheet.Content>
    </Sheet>
  ),
};

export const OpenSmallForVisualTest: Story = {
  ...visualTest,
  tags: ['!dev', '!autodocs'],
  render: () => (
    <Sheet defaultOpen>
      <Sheet.Content padding="small" radius="card">
        <Sheet.Header closeButton title="Teated" variant="default" startSlot={<Tag color="primary">2</Tag>} />
        <Sheet.Body>{notificationsBody}</Sheet.Body>
        <Sheet.Footer align="right">
          <Sheet.Closer>
            <Button visualType="secondary">Tühista</Button>
          </Sheet.Closer>
          <Button>Rakenda</Button>
        </Sheet.Footer>
      </Sheet.Content>
    </Sheet>
  ),
};

export const OpenWithoutHandleForVisualTest: Story = {
  ...visualTest,
  tags: ['!dev', '!autodocs'],
  render: () => (
    <Sheet defaultOpen>
      <Sheet.Content showHandle={false} radius="none">
        <Sheet.Header
          title="Seaded"
          variant="default"
          titlePosition="center"
          actions={
            <Sheet.Closer>
              <Button visualType="secondary" icon="close">
                Sulge
              </Button>
            </Sheet.Closer>
          }
        />
        <Sheet.Body>{settingsBody('sheet-visual-no-handle')}</Sheet.Body>
      </Sheet.Content>
    </Sheet>
  ),
};

export const CollapsedForVisualTest: Story = {
  ...visualTest,
  tags: ['!dev', '!autodocs'],
  render: () => (
    <Sheet defaultOpen defaultCollapsed {...dockedSheetProps}>
      <Sheet.Content {...dockedContentProps}>
        <Sheet.Header closeButton title="Vali aeg" variant="brand" collapsible />
        <Sheet.Body>{dateTimeBody('sheet-visual-collapsed')}</Sheet.Body>
        <ApplyFooter />
      </Sheet.Content>
    </Sheet>
  ),
};

export const MultipleSheetsForVisualTest: Story = {
  ...visualTest,
  tags: ['!dev', '!autodocs'],
  render: () => <MultiSheetExample initiallyOpen />,
};

export const MultipleSheetsDockedForVisualTest: Story = {
  ...visualTest,
  tags: ['!dev', '!autodocs'],
  render: () => <MultiSheetExample initiallyOpen docked />,
};

export const MultipleSheetsBrandCenterForVisualTest: Story = {
  ...visualTest,
  tags: ['!dev', '!autodocs'],
  render: () => <MultiSheetExample initiallyOpen variant="brand" titlePosition="center" />,
};

export const MultipleSheetsDockedBrandCenterForVisualTest: Story = {
  ...visualTest,
  tags: ['!dev', '!autodocs'],
  render: () => <MultiSheetExample initiallyOpen docked variant="brand" titlePosition="center" />,
};

export const OpenSnapPointForVisualTest: Story = {
  ...visualTest,
  tags: ['!dev', '!autodocs'],
  render: () => (
    <Sheet defaultOpen>
      <Sheet.Content snapPoints={[0.4, 0.9]} defaultSnapPoint={0}>
        <Sheet.Header closeButton title="Kihid" variant="default" collapsible />
        <Sheet.Body>
          <Checkbox.Group label="Kihid" hideLabel name="visual-layers">
            {MAP_LAYERS.concat(MAP_LAYERS).map((layer, index) => (
              <Checkbox key={index} id={`visual-layer-${index}`} value={layer} label={layer} />
            ))}
          </Checkbox.Group>
        </Sheet.Body>
      </Sheet.Content>
    </Sheet>
  ),
};

export const OpenScrollableForVisualTest: Story = {
  ...visualTest,
  tags: ['!dev', '!autodocs'],
  render: () => (
    <Sheet defaultOpen>
      <Sheet.Content maxHeight="32rem">
        <Sheet.Header closeButton title="Andmete sisestamine" variant="default" />
        <Sheet.Body>{scrollableForm}</Sheet.Body>
        <ApplyFooter />
      </Sheet.Content>
    </Sheet>
  ),
};
