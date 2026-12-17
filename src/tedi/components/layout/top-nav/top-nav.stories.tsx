import { Meta, StoryFn, StoryObj } from '@storybook/react-vite';
import React, { createContext, Fragment, useContext, useEffect, useState } from 'react';

import { isBreakpointBelow, useBreakpoint } from '../../../helpers';
import { Heading } from '../../base/typography/heading/heading';
import { Text } from '../../base/typography/text/text';
import { Affix } from '../../misc/affix/affix';
import HeaderSeparator from '../../misc/separator/separator';
import { StatusBadge } from '../../tags/status-badge/status-badge';
import { Tag } from '../../tags/tag/tag';
import { Representative } from '../header/components/header-role/header-role-representatives';
import { Header } from '../header/header';
import { HideAt } from '../hide-at/hide-at';
import { ShowAt } from '../show-at/show-at';
import { SideNav } from '../sidenav/sidenav';
import { VerticalSpacing } from '../vertical-spacing';
import { TopNav, TopNavProps } from './top-nav';
import styles from './top-nav.module.scss';

/**
 * Mobile-menu state shared by the toggle the meta decorator renders and every `Template`-based
 * story, so the toggle opens that story's menu below `mobileBreakpoint`.
 */
const MobileNavStateContext = createContext<{
  open: boolean;
  setOpen: (open: boolean) => void;
} | null>(null);

/**
 * Keeps the navs on one page apart: a press inside one doesn't reach the others, which would take
 * it for a press outside and close their submenu.
 */
const keepOtherNavsOpen = (event: React.MouseEvent) => event.stopPropagation();

/**
 * <a href="https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-Ready-2.115.107?node-id=33421-141352&m=dev" target="_BLANK">Figma ↗</a><br />
 * <a href="https://www.tedi.ee/1ee8444b7/p/033a20-top-navigation" target="_BLANK">Zeroheight ↗</a>
 */
const meta: Meta<typeof TopNav> = {
  component: TopNav,
  title: 'TEDI-Ready/Layout/TopNav',
  subcomponents: {
    'TopNav.Item': TopNav.Item,
    'TopNav.Group': TopNav.Group,
    'TopNav.SubItem': TopNav.SubItem,
    'TopNav.Separator': TopNav.Separator,
  } as never,
  decorators: [
    function MobileToggleDecorator(Story, context) {
      const [open, setOpen] = useState(false);
      if (context.parameters?.noToggle) return <Story />;
      return (
        <MobileNavStateContext.Provider value={{ open, setOpen }}>
          <div onMouseDown={keepOtherNavsOpen}>
            <HideAt md>
              <SideNav.Toggle menuOpen={open} toggleMenu={setOpen} />
            </HideAt>
            <Story />
          </div>
        </MobileNavStateContext.Provider>
      );
    },
  ],
  parameters: {
    layout: 'fullscreen',
    status: {
      type: 'mobileViewDifference',
    },
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-Ready-2.115.107?node-id=33421-141352&m=dev',
    },
  },
};
export default meta;

type Story = StoryObj<TopNavProps>;

const Template: StoryFn<TopNavProps> = (args) => {
  const mobileState = useContext(MobileNavStateContext);
  const integratedProps =
    mobileState && args.isMobileOpen === undefined
      ? {
          isMobileOpen: mobileState.open,
          onMenuToggle: (open: boolean) => {
            mobileState.setOpen(open);
            args.onMenuToggle?.(open);
          },
        }
      : null;
  return <TopNav {...args} {...integratedProps} />;
};

type SubmenuGroup = { title?: string; icon?: string; links: string[] };

const marriage: SubmenuGroup = {
  title: 'Abielu',
  links: ['Abiellumine', 'Abielu lahutamine', 'Kooselu registreerimine'],
};

const familyGroups: SubmenuGroup[] = [
  marriage,
  {
    title: 'Dokumendid',
    links: [
      'Perekonnasündmuse tõend ja abieluvõimetõend',
      'Rahvastikuregistri väljavõte',
      'Teatis ja perekonnaseisundi kinnitatud koopia',
    ],
  },
  {
    title: 'Lapse saamine',
    links: ['Lapsendamine', 'Raseduse planeerimine', 'Viljatus ja kunstlik viljastamine'],
  },
  {
    title: 'Sünnitus',
    links: [
      'Ennetähtaegse lapse sünd ja toetused',
      'Erivajadusega lapse sünd',
      'Kodusünnitus',
      'Lapsest loobumine',
      'Rasedus, rasedusega arvele võtmine ja sünnitus',
    ],
  },
  {
    title: 'Abi',
    links: [
      'Kohaliku omavalitsuse sotsiaalabi',
      'Kohaliku omavalitsuse sünnitoetus',
      'Lasteaiakoht ja selle taotlemine',
    ],
  },
  {
    title: 'Vanemas eas toimetulek',
    links: ['Eakate toimetulek ja hoolekanne', 'Tervishoid vanemas eas'],
  },
  {
    title: 'Elulised muutused',
    links: ['Nime muutmine', 'Soo muutmine', 'Surma registreerimine ja matused', 'Lemmikloom'],
  },
];

const documents: SubmenuGroup = {
  title: 'Dokumendid',
  links: ['Lastega perede nõustamine', 'Lapsendamine', 'Terviseprobleemiga laps'],
};

const renderGroups = (groups: SubmenuGroup[], selected?: string) => (
  <>
    {groups.map(({ title, icon, links }, index) => (
      <TopNav.Group key={title ?? index} title={title} icon={icon}>
        {links.map((link) => (
          <TopNav.SubItem key={link} href="#" isActive={link === selected}>
            {link}
          </TopNav.SubItem>
        ))}
      </TopNav.Group>
    ))}
  </>
);

/** The bar of the examples; `submenu` turns "Perekond" into an open submenu item. */
const familyItems = (submenu?: React.ReactNode) => (
  <>
    <TopNav.Item href="#">Avaleht</TopNav.Item>
    {submenu ? (
      <TopNav.Item isActive submenu={submenu}>
        Perekond
      </TopNav.Item>
    ) : (
      <TopNav.Item href="#" isActive>
        Perekond
      </TopNav.Item>
    )}
    <TopNav.Item href="#">Hüvitised ja toetused</TopNav.Item>
    <TopNav.Item href="#">Töö ja töösuhted</TopNav.Item>
    <TopNav.Item href="#">Liiklus ja sõidukid</TopNav.Item>
    <TopNav.Item href="#">Minu andmed</TopNav.Item>
  </>
);

const itemList = (children: React.ReactNode) => (
  <ul style={{ display: 'flex', listStyle: 'none', margin: 0, padding: 0 }}>{children}</ul>
);

const panelStyles = `
  .story-top-nav-panel {
    display: inline-flex;
    padding: var(--layout-grid-gutters-16);
    background-color: var(--navigation-horizontal-submenu-background);
    border-radius: var(--card-radius-rounded);
  }

  @media (width < 576px) {
    .story-top-nav-panel {
      padding: var(--layout-grid-gutters-08);
    }
  }
`;

const submenuPanel = (children: React.ReactNode) => (
  <>
    <style>{panelStyles}</style>
    <div className="story-top-nav-panel">{children}</div>
  </>
);

const tableStyles = `
  .story-top-nav-table {
    display: grid;
    grid-template-columns: minmax(8rem, 200px) minmax(max-content, 1fr);
    overflow-x: auto;
    background: var(--general-surface-primary);
    border: var(--tedi-borders-01) solid var(--general-border-primary);
    border-radius: var(--card-radius-rounded);
  }

  .story-top-nav-table__head,
  .story-top-nav-table__cell {
    display: flex;
    align-items: center;
    padding: var(--layout-grid-gutters-08) var(--layout-grid-gutters-16);
    border-bottom: var(--tedi-borders-01) solid var(--general-border-primary);
  }

  .story-top-nav-table__head {
    font-size: var(--body-regular-size);
    color: var(--general-text-secondary);
    border-bottom-width: var(--tedi-borders-02);
  }

  .story-top-nav-table__cell {
    padding-block: var(--layout-grid-gutters-16);
  }

  .story-top-nav-table__cell:nth-last-child(-n + 2) {
    border-bottom: 0;
  }

  /* The component column takes the rest of the width, for a navigation that fills it. */
  .story-top-nav-table--fill {
    grid-template-columns: minmax(8rem, 200px) minmax(0, 1fr);
  }

  .story-top-nav-table--fill .story-top-nav-table__cell {
    align-items: flex-start;
  }

  .story-top-nav-fill {
    flex: 1;
    min-width: 0;
  }

  /* A content-width submenu opens over the page, so its row grows to hold it while it is open. */
  .story-top-nav-fill:has([data-name="top-nav-submenu"]) {
    min-height: 15rem;
  }

  /* Narrow screens: the label above its example. */
  @media (width < 576px) {
    .story-top-nav-table,
    .story-top-nav-table--fill {
      grid-template-columns: minmax(0, 1fr);
    }

    .story-top-nav-table__head {
      display: none;
    }

    .story-top-nav-table__cell:nth-child(odd) {
      padding-bottom: 0;
      border-bottom: 0;
    }

    .story-top-nav-table__cell {
      padding-inline: var(--layout-grid-gutters-08);
    }

    .story-top-nav-table__cell:nth-child(even) {
      overflow-x: auto;
    }
  }
`;

const StoryTable = ({
  head,
  rows,
  fill = false,
}: {
  head: string;
  rows: Array<{ label: string; content: React.ReactNode }>;
  fill?: boolean;
}) => (
  <>
    <style>{tableStyles}</style>
    <div
      className={fill ? 'story-top-nav-table story-top-nav-table--fill' : 'story-top-nav-table'}
      onMouseDown={keepOtherNavsOpen}
    >
      <div className="story-top-nav-table__head">{head}</div>
      <div className="story-top-nav-table__head">Component</div>
      {rows.map(({ label, content }) => (
        <Fragment key={label}>
          <div className="story-top-nav-table__cell">
            <Tag color="secondary">{label}</Tag>
          </div>
          <div className="story-top-nav-table__cell">{content}</div>
        </Fragment>
      ))}
    </div>
  </>
);

export const Default: Story = {
  render: Template,
  // Framed on the docs page, so the mobile menu has a page of its own to open in on a narrow screen.
  parameters: { docs: { story: { inline: false, height: '24rem' } } },
  args: {
    ariaLabel: 'Peamenüü',
    children: (
      <>
        <TopNav.Item href="#">Avaleht</TopNav.Item>
        <TopNav.Item submenu={renderGroups(familyGroups)}>Perekond</TopNav.Item>
        <TopNav.Item href="#">Hüvitised ja toetused</TopNav.Item>
        <TopNav.Item href="#">Töö ja töösuhted</TopNav.Item>
        <TopNav.Item href="#">Liiklus ja sõidukid</TopNav.Item>
        <TopNav.Item href="#">Minu andmed</TopNav.Item>
      </>
    ),
  },
};

export const Properties: StoryObj = {
  parameters: { noToggle: true, layout: 'padded' },
  render: () => (
    <StoryTable
      head="Property"
      rows={[
        {
          label: 'Show icon left',
          content: itemList(
            <TopNav.Item href="#" iconLeft="home">
              Töölaud
            </TopNav.Item>
          ),
        },
        {
          label: 'Show icon right',
          content: itemList(
            <TopNav.Item href="https://www.tedi.ee" target="_blank" rel="noopener noreferrer" iconRight="arrow_outward">
              Haridus
            </TopNav.Item>
          ),
        },
        {
          label: 'Has subitems',
          content: itemList(
            <TopNav.Item href="#" hasSubmenu>
              Perekond
            </TopNav.Item>
          ),
        },
        {
          label: 'Show slot start',
          content: itemList(
            <TopNav.Item href="#">
              <StatusBadge color="success" icon="check" />
              Isikuandmed
            </TopNav.Item>
          ),
        },
        {
          label: 'Show slot end',
          content: itemList(
            <TopNav.Item href="#">
              Töölaud <Tag>Uus</Tag>
            </TopNav.Item>
          ),
        },
      ]}
    />
  ),
};

/** Below `md` the items are in the mobile menu, so the desktop examples give way to a note. */
const DesktopOnly = ({ children, subject = 'submenu' }: { children: React.ReactNode; subject?: string }) =>
  !isBreakpointBelow(useBreakpoint(), 'md') ? (
    <>{children}</>
  ) : (
    <Text color="secondary">This story shows the desktop {subject}. Open it on a screen at least 768px wide.</Text>
  );

const textSizes = ['default', 'small'] as const;

// The classes `textSize="small"` and `submenuTextSize="small"` put on the navigation around its parts.
const smallText = (small: boolean) => (small ? styles['tedi-top-nav--text-small'] : undefined);
const smallSubmenuText = (small: boolean) => (small ? styles['tedi-top-nav--submenu-text-small'] : undefined);

export const ItemTextSize: StoryObj = {
  name: 'Item text size',
  parameters: { noToggle: true, layout: 'padded' },
  render: () => (
    <StoryTable
      head="Text size"
      rows={textSizes.map((size) => ({
        label: size === 'default' ? 'Default' : 'Small',
        // The item alone, so its arrow shows and nothing opens.
        content: (
          <ul
            className={smallText(size === 'small')}
            style={{ display: 'flex', listStyle: 'none', margin: 0, padding: 0 }}
          >
            <TopNav.Item href="#" hasSubmenu>
              Perekond
            </TopNav.Item>
          </ul>
        ),
      }))}
    />
  ),
};

export const Separator: Story = {
  render: Template,
  parameters: { docs: { story: { inline: false, height: '24rem' } } },
  args: {
    ariaLabel: 'Peamenüü',
    children: (
      <>
        <TopNav.Item href="#">Töölaud</TopNav.Item>
        <TopNav.Item href="#">Minu taotlused</TopNav.Item>
        <TopNav.Item href="#">Minu dokumendid</TopNav.Item>
        <TopNav.Item href="#">Koolitused</TopNav.Item>
        <TopNav.Separator />
        <TopNav.Item href="#" iconLeft="settings">
          Seaded
        </TopNav.Item>
      </>
    ),
  },
};

const submenuRow = (
  label: string,
  ariaLabel: string,
  submenuFit: TopNavProps['submenuFit'],
  submenu: React.ReactNode
) => ({
  label,
  content: (
    <div className="story-top-nav-fill" onMouseDown={keepOtherNavsOpen}>
      <TopNav ariaLabel={ariaLabel} mobileBreakpoint="xs" maxWidth="none" submenuFit={submenuFit}>
        {familyItems(submenu)}
      </TopNav>
    </div>
  ),
});

export const Submenu: StoryObj = {
  parameters: { noToggle: true, layout: 'padded' },
  render: () => (
    <DesktopOnly>
      <StoryTable
        fill
        head="Submenu"
        rows={[
          submenuRow(
            'Full width – 7 groups',
            'Peamenüü 1',
            'full',
            renderGroups(familyGroups, 'Kooselu registreerimine')
          ),
          submenuRow(
            'Full width – 5 groups',
            'Peamenüü 2',
            'full',
            renderGroups(familyGroups.slice(0, 5), 'Abielu lahutamine')
          ),
          submenuRow('Content width – 2 groups', 'Peamenüü 3', 'content', renderGroups([marriage, documents])),
          submenuRow(
            'Content width – 1 group, no title',
            'Peamenüü 4',
            'content',
            renderGroups([{ links: marriage.links }])
          ),
        ]}
      />
    </DesktopOnly>
  ),
};

export const SubitemTextSize: StoryObj = {
  name: 'Subitem text size',
  parameters: { noToggle: true, layout: 'padded' },
  render: () => (
    <StoryTable
      head="Text size"
      rows={textSizes.map((size) => ({
        label: size === 'default' ? 'Default' : 'Small',
        // The groups alone, with the class `submenuTextSize="small"` puts on the navigation around them.
        content: submenuPanel(
          <div className={size === 'small' ? styles['tedi-top-nav--submenu-text-small'] : undefined}>
            {renderGroups([{ ...marriage, icon: 'favorite' }])}
          </div>
        ),
      }))}
    />
  ),
};

export const Subgroup: StoryObj = {
  parameters: { noToggle: true, layout: 'padded' },
  render: () => (
    <StoryTable
      head="Has title"
      rows={[
        { label: 'Has title: false', content: submenuPanel(renderGroups([{ links: marriage.links }])) },
        { label: 'Has title: true', content: submenuPanel(renderGroups([marriage])) },
        { label: 'Show icon: true', content: submenuPanel(renderGroups([{ ...marriage, icon: 'favorite' }])) },
      ]}
    />
  ),
};

const responsivenessStyles = `
  .story-top-nav-frame-area {
    padding: var(--layout-grid-gutters-16);
  }

  .story-top-nav-frame {
    display: block;
    width: 375px;
    height: 25rem;
    border: var(--tedi-borders-01) solid var(--general-border-primary);
  }

  /* The desktop page needs the width of the row: the label goes above its example sooner than in the other tables. */
  @media (width < 75rem) {
    .story-top-nav-frame-area .story-top-nav-table {
      grid-template-columns: minmax(0, 1fr);
    }

    .story-top-nav-frame-area .story-top-nav-table__head {
      display: none;
    }

    .story-top-nav-frame-area .story-top-nav-table__cell:nth-child(odd) {
      padding-bottom: 0;
      border-bottom: 0;
    }
  }

  /* Below the example's mobile breakpoint: only the mobile page, across the whole screen. */
  @media (width < 62rem) {
    .story-top-nav-frame-area {
      padding: 0;
    }

    .story-top-nav-frame-area .story-top-nav-table {
      display: block;
      border: 0;
      border-radius: 0;
    }

    .story-top-nav-frame-area .story-top-nav-table > :not(:last-child) {
      display: none;
    }

    .story-top-nav-frame-area .story-top-nav-table > :last-child {
      padding: 0;
      overflow: visible;
    }

    .story-top-nav-frame {
      width: 100%;
      height: 100vh;
      border: 0;
    }
  }
`;

/**
 * Below `mobileBreakpoint` the items move to the mobile menu, the same one the side navigation uses. The mobile row
 * shows the page in a 375px wide frame; on a small screen the story shows only that page.
 */
export const Responsiveness: StoryObj = {
  parameters: {
    noToggle: true,
    // axe cannot reach into the frame; the page in it is the "Responsiveness frame" story, which is checked as a
    // story of its own.
    a11y: { config: { rules: [{ id: 'frame-tested', enabled: false }] } },
  },
  render: () => (
    <div className="story-top-nav-frame-area">
      <style>{responsivenessStyles}</style>
      <StoryTable
        fill
        head="Mode"
        rows={[
          {
            label: 'Desktop',
            content: (
              <div className="story-top-nav-fill">
                {/* The six items need more room than `md` gives them, so this navigation goes mobile below `lg`. */}
                <UsageExampleBlock ariaLabel="Peamenüü" mobileBreakpoint="lg">
                  {familyItems()}
                </UsageExampleBlock>
              </div>
            ),
          },
          {
            label: 'Mobile',
            content: (
              <iframe
                className="story-top-nav-frame"
                title="Mobile"
                src="iframe.html?id=tedi-ready-layout-topnav--responsiveness-frame&viewMode=story"
              />
            ),
          },
        ]}
      />
    </div>
  ),
};

/** The frame is a page of its own, so it takes its theme from the page around it. */
const FramedPage = ({ children }: { children: React.ReactNode }) => {
  const theme = usePageTheme(window.parent.document);

  return (
    <FrameThemeContext.Provider value={theme}>
      <div
        className={`tedi-theme--${theme}`}
        style={{ minHeight: '100vh', background: 'var(--general-surface-primary)' }}
      >
        {children}
      </div>
    </FrameThemeContext.Provider>
  );
};

/** The page `Responsiveness` frames. */
export const ResponsivenessFrame: StoryObj = {
  name: 'Responsiveness frame',
  tags: ['!dev', '!autodocs'],
  parameters: { noToggle: true, layout: 'fullscreen' },
  render: () => (
    <FramedPage>
      <UsageExampleBlock ariaLabel="Peamenüü" mobileBreakpoint="lg">
        {familyItems()}
      </UsageExampleBlock>
    </FramedPage>
  ),
};

const itemStateRows = ['Default', 'Hover', 'Active', 'Selected', 'Focus'] as const;
type ItemStateRow = (typeof itemStateRows)[number];

const itemColumns: Array<{ key: string; label: string; icon?: string; withSubmenu?: boolean }> = [
  { key: 'plain', label: 'Avaleht' },
  { key: 'with-icon', label: 'Töölaud', icon: 'home' },
  { key: 'with-submenu', label: 'Perekond', icon: 'home', withSubmenu: true },
];

const itemStateClass = (state: ItemStateRow, column: string) =>
  `tedi-sb-horiz-nav-item--${state.toLowerCase()}-${column}`;

const subItemStateClass = (state: ItemStateRow) => `tedi-sb-horiz-nav-subitem--${state.toLowerCase()}`;

const statesStyles = `
  .story-top-nav-title {
    margin-bottom: var(--layout-grid-gutters-08);
  }

  .story-top-nav-table + .story-top-nav-title {
    margin-top: var(--layout-grid-gutters-24);
  }

  .story-top-nav-table--sizes {
    grid-template-columns: minmax(8rem, 200px) repeat(2, minmax(max-content, 1fr));
  }

  /* Narrow screens: the three columns stay, and the table scrolls sideways. */
  @media (width < 576px) {
    .story-top-nav-table--sizes {
      grid-template-columns: repeat(3, max-content);
    }

    .story-top-nav-table--sizes .story-top-nav-table__head {
      display: flex;
    }

    .story-top-nav-table--sizes .story-top-nav-table__cell:nth-child(odd) {
      padding-bottom: var(--layout-grid-gutters-16);
      border-bottom: var(--tedi-borders-01) solid var(--general-border-primary);
    }
  }

  .story-top-nav-table--sizes .story-top-nav-table__cell:nth-last-child(-n + 3) {
    border-bottom: 0;
  }
`;

const StatesTitle = ({ children }: { children: string }) => (
  <Heading element="h3" modifiers="h4" className="story-top-nav-title">
    {children}
  </Heading>
);

/** A states table with a column for each text size; `cell` renders a row at one size. */
const SizesTable = ({ rows }: { rows: Array<{ label: string; cell: (small: boolean) => React.ReactNode }> }) => (
  <>
    <style>{tableStyles}</style>
    <style>{statesStyles}</style>
    <div className="story-top-nav-table story-top-nav-table--sizes">
      <div className="story-top-nav-table__head">State</div>
      <div className="story-top-nav-table__head">Default text size</div>
      <div className="story-top-nav-table__head">Small text size</div>
      {rows.map(({ label, cell }) => (
        <Fragment key={label}>
          <div className="story-top-nav-table__cell">
            <Tag color="secondary">{label}</Tag>
          </div>
          <div className="story-top-nav-table__cell">{cell(false)}</div>
          <div className="story-top-nav-table__cell">{cell(true)}</div>
        </Fragment>
      ))}
    </div>
  </>
);

export const States: StoryObj = {
  render: () => (
    <>
      <StatesTitle>Top navigation item</StatesTitle>
      <SizesTable
        rows={itemStateRows.map((state) => ({
          label: state,
          cell: (small) => (
            <ul
              className={smallText(small)}
              style={{ display: 'flex', gap: '1rem', listStyle: 'none', margin: 0, padding: 0 }}
            >
              {itemColumns.map(({ key, label, icon, withSubmenu }) => (
                <TopNav.Item
                  key={key}
                  href="#"
                  iconLeft={icon}
                  hasSubmenu={withSubmenu}
                  isActive={state === 'Selected'}
                  className={itemStateClass(state, key)}
                >
                  {label}
                </TopNav.Item>
              ))}
            </ul>
          ),
        }))}
      />
      <StatesTitle>Top navigation subitem</StatesTitle>
      <SizesTable
        rows={itemStateRows.map((state) => ({
          label: state,
          cell: (small) =>
            submenuPanel(
              <ul
                className={smallSubmenuText(small)}
                style={{ listStyle: 'none', margin: 0, padding: 0, width: '240px' }}
              >
                <TopNav.SubItem href="#" isActive={state === 'Selected'} className={subItemStateClass(state)}>
                  Abiellumine
                </TopNav.SubItem>
              </ul>
            ),
        }))}
      />
      <StatesTitle>Top navigation subgroup</StatesTitle>
      <SizesTable
        rows={[
          {
            label: 'Default',
            cell: (small) => submenuPanel(<div className={smallSubmenuText(small)}>{renderGroups([marriage])}</div>),
          },
        ]}
      />
    </>
  ),
  parameters: {
    noToggle: true,
    layout: 'padded',
    pseudo: {
      hover: [...itemColumns.map(({ key }) => `.${itemStateClass('Hover', key)}`), `.${subItemStateClass('Hover')}`],
      active: [...itemColumns.map(({ key }) => `.${itemStateClass('Active', key)}`), `.${subItemStateClass('Active')}`],
      focusVisible: [
        ...itemColumns.map(({ key }) => `.${itemStateClass('Focus', key)}`),
        `.${subItemStateClass('Focus')}`,
      ],
    },
  },
};

const headerLanguages = [
  { 'aria-label': 'Estonian', label: 'EST', locale: 'et' as const },
  { 'aria-label': 'English', label: 'ENG', locale: 'en' as const },
  { 'aria-label': 'Russian', label: 'RUS', locale: 'ru' as const },
];

const headerRepresentatives: Representative[] = [
  { id: '1', name: 'Mari Maasikas', description: '49504080934', icon: { name: 'person', size: 24 } },
  { id: '2', name: 'Juulia Sarapuu', description: '62004122984', icon: { name: 'supervised_user_circle', size: 24 } },
];

/** The theme a page is painted in, read from its root element and kept up to date. */
const usePageTheme = (page: Document) => {
  const [theme, setTheme] = useState('default');

  useEffect(() => {
    const root = page.documentElement;
    const read = () => setTheme(root.classList.contains('tedi-theme--dark') ? 'dark' : 'default');
    const observer = new MutationObserver(read);

    read();
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [page]);

  return theme;
};

/** The theme of a framed page, which differs from the one of its own document. */
const FrameThemeContext = createContext<string | null>(null);

/** A page header with the mobile menu toggle, above the navigation. */
const UsageExampleBlock = ({
  ariaLabel,
  children,
  mobileBreakpoint = 'md',
}: {
  ariaLabel: string;
  children: React.ReactNode;
  mobileBreakpoint?: 'md' | 'lg';
}) => {
  const [open, setOpen] = useState(false);
  const pageTheme = usePageTheme(document);
  const dark = (useContext(FrameThemeContext) ?? pageTheme) === 'dark';
  const example = (
    <>
      <Header
        toggle={
          <HideAt {...{ [mobileBreakpoint]: true }}>
            <SideNav.Toggle menuOpen={open} toggleMenu={setOpen} showLabel label="Menüü" />
          </HideAt>
        }
      >
        <Header.Logo logo={<img src={dark ? 'header-logo-white.svg' : 'header-logo.svg'} alt="Logo" />} href="#" />
        <Header.Center>{null}</Header.Center>
        <Header.Actions>
          <ShowAt lg>
            <Header.Role representatives={headerRepresentatives} label="Isikukood:" />
            <HeaderSeparator axis="vertical" />
          </ShowAt>
          <Header.Language languages={headerLanguages} currentLanguage="EST" />
          <ShowAt lg>
            <HeaderSeparator axis="vertical" />
          </ShowAt>
          <Header.Profile label="Profiil">
            <Text>Mari Maasikas</Text>
          </Header.Profile>
        </Header.Actions>
      </Header>
      <TopNav ariaLabel={ariaLabel} mobileBreakpoint={mobileBreakpoint} isMobileOpen={open} onMenuToggle={setOpen}>
        {children}
      </TopNav>
    </>
  );

  return <div onMouseDown={keepOtherNavsOpen}>{example}</div>;
};

/** Writes elements out as the JSX a consumer would type: string, number and boolean props, and elements as props. */
const jsxSource = (node: React.ReactNode, depth = 0): string => {
  const pad = '  '.repeat(depth);

  if (typeof node === 'string' || typeof node === 'number') {
    const text = String(node).trim();
    return text ? pad + text : '';
  }
  if (Array.isArray(node)) {
    return node
      .map((child) => jsxSource(child, depth))
      .filter(Boolean)
      .join('\n');
  }
  if (!React.isValidElement(node)) return '';

  const { children, ...props } = node.props as Record<string, unknown>;
  if (node.type === Fragment) return jsxSource(children as React.ReactNode, depth);

  const type = node.type as string | { displayName?: string; name?: string; render?: { name?: string } };
  // The docs build names the sub-components after their export (`TopNavItem`), not as they are used.
  const name = (
    typeof type === 'string' ? type : type.displayName ?? type.name ?? type.render?.name ?? 'Component'
  ).replace(/^TopNav(?=[A-Z])/, 'TopNav.');
  const attributes = Object.entries(props)
    .map(([key, value]) => {
      if (value === true) return key;
      if (typeof value === 'string') return `${key}="${value}"`;
      if (typeof value === 'number') return `${key}={${value}}`;
      if (React.isValidElement(value)) {
        return `${key}={\n${pad}    <>\n${jsxSource(value, depth + 3)}\n${pad}    </>\n${pad}  }`;
      }
      return '';
    })
    .filter(Boolean);
  const open = [`${pad}<${name}`, ...attributes].join(' ');
  if (typeof children === 'string') return `${open}>${children.trim()}</${name}>`;

  const inner = jsxSource(children as React.ReactNode, depth + 1);

  return inner ? `${open}>\n${inner}\n${pad}</${name}>` : `${open} />`;
};

/** A page with a header above the navigation. Below `md` the header's toggle opens the items as the mobile menu. */
const usageStory = (items: React.ReactNode, height = '24rem'): StoryObj => ({
  parameters: {
    noToggle: true,
    docs: {
      story: { inline: false, height },
      // The navigation of the example; the header around it is the story's page.
      source: { language: 'tsx', code: jsxSource(<TopNav ariaLabel="Peamenüü">{items}</TopNav>) },
    },
  },
  render: () => <UsageExampleBlock ariaLabel="Peamenüü">{items}</UsageExampleBlock>,
});

export const UsageExampleDefault: StoryObj = {
  ...usageStory(familyItems()),
  name: 'Usage example: default',
};

export const UsageExampleWithSubmenu: StoryObj = {
  ...usageStory(familyItems(renderGroups(familyGroups, 'Kooselu registreerimine')), '44rem'),
  name: 'Usage example: with submenu',
};

export const UsageExampleIconsLeft: StoryObj = {
  ...usageStory(
    <>
      <TopNav.Item href="#" iconLeft="home">
        Töölaud
      </TopNav.Item>
      <TopNav.Item href="#" iconLeft="list_alt">
        Minu taotlused
      </TopNav.Item>
      <TopNav.Item href="#" iconLeft="insert_chart">
        Ülevaade
      </TopNav.Item>
    </>
  ),
  name: 'Usage example: icons left',
};

export const UsageExampleIconRight: StoryObj = {
  ...usageStory(
    <>
      <TopNav.Item href="#">Töölaud</TopNav.Item>
      <TopNav.Item href="#">Taotlused</TopNav.Item>
      <TopNav.Item href="#">Dokumendid</TopNav.Item>
      <TopNav.Item href="https://www.tedi.ee" target="_blank" rel="noopener noreferrer" iconRight="arrow_outward">
        Haridus
      </TopNav.Item>
    </>
  ),
  name: 'Usage example: icon right',
};

export const UsageExampleSlotEndWithTag: StoryObj = {
  ...usageStory(
    <>
      <TopNav.Item href="#">
        Töölaud <Tag>Uus</Tag>
      </TopNav.Item>
      <TopNav.Item href="#">Taotlused</TopNav.Item>
      <TopNav.Item href="#">Dokumendid</TopNav.Item>
      <TopNav.Item href="https://www.tedi.ee" target="_blank" rel="noopener noreferrer" iconRight="arrow_outward">
        Haridus
      </TopNav.Item>
    </>
  ),
  name: 'Usage example: slot end with tag',
};

export const UsageExampleSlotEndWithTagsAndCounter: StoryObj = {
  ...usageStory(
    <>
      <TopNav.Item href="#">Töölaud</TopNav.Item>
      <TopNav.Item href="#">
        Isikuandmed{' '}
        <StatusBadge color="success" icon="check">
          Kinnitatud
        </StatusBadge>
      </TopNav.Item>
      <TopNav.Item href="#">Dokumendid</TopNav.Item>
      <TopNav.Item href="#">
        Sõnumid <Tag>3</Tag>
      </TopNav.Item>
    </>
  ),
  name: 'Usage example: slot end with tags and counter',
};

const stickyDemoItems = (
  <>
    <TopNav.Item href="#" isActive>
      Avaleht
    </TopNav.Item>
    <TopNav.Item href="#">Perekond</TopNav.Item>
    <TopNav.Item href="#">Hüvitised ja toetused</TopNav.Item>
    <TopNav.Item href="#">Töö ja töösuhted</TopNav.Item>
    <TopNav.Item href="#">Minu andmed</TopNav.Item>
  </>
);

const stickyDemoNav = <TopNav ariaLabel="Peamenüü">{stickyDemoItems}</TopNav>;

const stickyDemoFiller = (
  <VerticalSpacing size={1}>
    {Array.from({ length: 30 }).map((_, i) => (
      <Text key={i}>
        Scroll content row {i + 1}. Scroll the page to see how the nav above behaves with the chosen stickiness
        strategy.
      </Text>
    ))}
  </VerticalSpacing>
);

/**
 * Sticking is left to the page, so the navigation can stick together with the header: put them in a
 * `position: sticky` container.
 */
export const Sticky: StoryObj = {
  parameters: { noToggle: true, docs: { story: { inline: false, height: '24rem' } } },
  render: () => (
    <>
      <div style={{ position: 'sticky', top: 0, zIndex: 10 }}>
        <UsageExampleBlock ariaLabel="Peamenüü">{stickyDemoItems}</UsageExampleBlock>
      </div>
      <div style={{ padding: '1.5rem' }}>{stickyDemoFiller}</div>
    </>
  ),
};

/**
 * Pin via `Affix` once the nav reaches the top of the viewport. Below `mobileBreakpoint` the bar is the mobile
 * menu and nothing sticks, so a small screen shows a note instead.
 */
export const StickyOnScroll: StoryObj = {
  name: 'Sticky on scroll',
  parameters: { noToggle: true, docs: { story: { inline: false, height: '24rem' } } },
  render: () => (
    <DesktopOnly subject="navigation">
      <div style={{ padding: '1.5rem' }}>
        <Text>Scroll down — once the nav reaches the top of the viewport it sticks via `Affix`.</Text>
      </div>
      <Affix top={0}>{stickyDemoNav}</Affix>
      <div style={{ padding: '1.5rem' }}>{stickyDemoFiller}</div>
    </DesktopOnly>
  ),
};
