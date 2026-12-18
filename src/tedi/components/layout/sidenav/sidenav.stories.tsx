import { Decorator, Meta, StoryFn, StoryObj } from '@storybook/react-vite';
import cn from 'classnames';
import { Fragment, ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';

import {
  getPrimaryComponentProps,
  getSubcomponentProps,
  subcomponentArgTypes,
} from '../../../../../.storybook/subcomponent-controls';
import { isBreakpointBelow, useBreakpoint } from '../../../helpers';
import { Icon } from '../../base/icon/icon';
import { Heading } from '../../base/typography/heading/heading';
import { Text } from '../../base/typography/text/text';
import Button from '../../buttons/button/button';
import { Tag } from '../../tags/tag/tag';
import { HideAt } from '../hide-at/hide-at';
import { SideNavFooterCollapsedItemProps, SideNavFooterProps } from './components/sidenav-footer/sidenav-footer';
import { SideNavHeaderProps } from './components/sidenav-header/sidenav-header';
import { SideNavItemProps } from './components/sidenav-item/sidenav-item';
import { secondaryStyles, SideNavSecondaryItem } from './components/sidenav-secondary/sidenav-secondary';
import {
  exampleBottomItemWithSubItems,
  exampleCollapsedMenuItems,
  exampleCollapsedMenuItemsLinks,
  exampleGroupTitle,
  exampleGroupTitleIcon,
  exampleGroupTitleInfoButton,
  exampleHasGroups,
  exampleHeaderFooterMenuItems,
  exampleLogInMenuItems,
  exampleNavItems,
  exampleSecondLevelMenuItems,
  exampleSecondLevelMenuItemsLinks,
  exampleSecondLevelMenuItemsOpen,
  exampleShortLabelMenuItems,
  exampleSlotMenuItems,
  exampleThirdLevelMenuItems,
  exampleThirdLevelMenuItemsLinks,
  exampleThirdLevelMenuItemsSmall,
} from './examples';
import { SideNav, SideNavDensity, SideNavTextSize } from './sidenav';
import sidenavStyles from './sidenav.module.scss';

/**
 * <a href="https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-Ready-2.115.107?node-id=6380-61718&m=dev" target="_BLANK">Figma ↗</a><br/>
 * <a href="https://www.tedi.ee/1ee8444b7/p/136091-side-navigation" target="_BLANK">Zeroheight ↗</a>
 *
 * To test the mobile layout, either resize your browser window or use Storybook's built-in viewport tools.
 */

const meta: Meta<typeof SideNav> = {
  component: SideNav,
  title: 'TEDI-Ready/Layout/SideNav',
  subcomponents: {
    'SideNav.Item': SideNav.Item,
    'SideNav.Toggle': SideNav.Toggle,
    'SideNav.Dropdown': SideNav.Dropdown,
    'SideNav.Mobile': SideNav.Mobile,
    'SideNav.Header': SideNav.Header,
    'SideNav.Footer': SideNav.Footer,
    'SideNav.FooterTitle': SideNav.FooterTitle,
    'SideNav.FooterCollapsedItem': SideNav.FooterCollapsedItem,
  },
  parameters: {
    // The sidenav (and its mobile menu) sits flush to the viewport edge, so render stories
    // full-bleed — otherwise the mobile menu is inset by the canvas padding (issue #757.7).
    layout: 'fullscreen',
    docs: {
      source: {
        transform: (code: string) => {
          return code
            .replaceAll('SideNavItem', 'SideNav.Item')
            .replaceAll('SideNavToggle', 'SideNav.Toggle')
            .replaceAll('SideNavDropdown', 'SideNav.Dropdown')
            .replaceAll('SideNavMobile', 'SideNav.Mobile');
        },
      },
    },
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-Ready-2.115.107?node-id=6380-61718&m=dev',
    },
    status: {
      type: [{ name: 'breakpointSupport', url: '?path=/docs/helpers-usebreakpointprops--usebreakpointprops' }],
    },
  },
};

export default meta;
type Story = StoryObj<typeof SideNav>;

const layoutStyles = `
  .tedi-sidenav-story-viewport {
    position: relative;
    height: 100dvh;
    overflow: hidden;
    transform: translateZ(0);
  }

  .tedi-sidenav-story-viewport--docs {
    height: 1024px;
  }

  /* Desktop: a menu taller than the frame scrolls in it. The mobile menu keeps the frame clipped. */
  @media (width >= 62rem) {
    .tedi-sidenav-story-viewport {
      overflow-y: auto;
    }
  }

  .tedi-sidenav-story-page {
    display: flex;
    min-height: 100%;
  }

  .tedi-sidenav-story-note {
    margin-bottom: var(--layout-grid-gutters-16);
  }

  .tedi-sidenav-story-note--padded {
    padding: var(--layout-grid-gutters-16);
  }
`;

/**
 * Wraps a story in a fixed-height box that establishes a containing block (via `transform`) for
 * SideNav's `position: fixed` mobile overlay. On the Docs page — where every story shares one scroll
 * container — this scopes the overlay to its own story so it opens under the right header instead of
 * drifting. In Canvas it fills the viewport, so a short viewport doesn't scroll.
 */
const mobileViewportDecorator: Decorator = (Story, { viewMode }) => (
  <>
    <style>{layoutStyles}</style>
    <div
      className={
        viewMode === 'docs'
          ? 'tedi-sidenav-story-viewport tedi-sidenav-story-viewport--docs'
          : 'tedi-sidenav-story-viewport'
      }
    >
      <Story />
    </div>
  </>
);

// The demo page: a column at least as tall as the viewport (or the story's frame) that the nav
// stretches to fill and can outgrow, as in a page layout.
const DemoPage = ({ children }: { children: ReactNode }) => (
  <>
    <style>{layoutStyles}</style>
    <div className="tedi-sidenav-story-page">{children}</div>
  </>
);

type DemoNavProps = Parameters<typeof SideNav>[0];

const DemoNav = (args: DemoNavProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <HideAt lg>
        <SideNav.Toggle menuOpen={isOpen} toggleMenu={() => setIsOpen(!isOpen)} />
      </HideAt>
      <DemoPage>
        {/* `defaultCollapsed` is read once, so the nav mounts again when the control changes. */}
        <SideNav key={String(args.defaultCollapsed)} {...args} isMobileOpen={isOpen} onMenuToggle={setIsOpen} />
      </DemoPage>
    </>
  );
};

const Template: StoryFn<typeof SideNav> = (args) => <DemoNav {...args} />;

const stateNames = ['Default', 'Hover', 'Selected', 'Focus'] as const;
type StateName = (typeof stateNames)[number] | 'Active';

const stateProps = (state: StateName): Pick<SideNavItemProps, 'isActive' | 'className'> => ({
  isActive: state === 'Selected',
  className: `tedi-sidenav-state--${state.toLowerCase()}`,
});

const stateSubItems: SideNavItemProps[] = [{ href: '#', children: 'Minu tervis' }];

// `isDefaultOpen: false` keeps a selected parent closed here; it would open for the current page.
const stateItems = (state: StateName): SideNavItemProps[] => [
  { href: '#', icon: 'event', children: 'Minu tervis', ...stateProps(state) },
  {
    icon: 'event',
    children: 'Minu tervis',
    subItems: stateSubItems,
    isDefaultOpen: false,
    ...stateProps(state),
  },
  {
    href: '#',
    icon: 'event',
    children: 'Minu tervis',
    subItems: stateSubItems,
    isDefaultOpen: false,
    ...stateProps(state),
  },
];

const stateSubItem = (state: StateName, target: number): SideNavItemProps => ({
  icon: 'account_circle',
  children: 'Minu tervis',
  isDefaultOpen: true,
  subItems: [
    { href: '#', children: 'Minu tervis', ...(target === 0 && stateProps(state)) },
    { children: 'Minu tervis', subItems: [{ href: '#', children: '2026' }], ...(target === 1 && stateProps(state)) },
  ],
});

const stateStyles = `
  .tedi-sidenav-states {
    display: grid;
    grid-template-columns: minmax(6rem, 12.5rem) 1fr;
    margin-bottom: var(--layout-grid-gutters-24);
    overflow: hidden;
    background: var(--general-surface-primary);
    border: var(--tedi-borders-01) solid var(--general-border-primary);
    border-bottom: 0;
    border-radius: var(--card-radius-rounded);
  }

  .tedi-sidenav-states > * {
    padding: var(--layout-grid-gutters-12) var(--layout-grid-gutters-16);
    border-bottom: var(--tedi-borders-01) solid var(--general-border-primary);
  }

  .tedi-sidenav-states__head {
    font-size: var(--body-regular-size);
    color: var(--general-text-secondary);
    border-bottom-width: var(--tedi-borders-02);
  }

  .tedi-sidenav-states__state {
    display: flex;
    align-items: center;
  }

  .tedi-sidenav-states--density {
    grid-template-columns: minmax(6rem, 9.5rem) repeat(3, minmax(max-content, 1fr));
    overflow-x: auto;
  }

  .tedi-sidenav-states--density .tedi-sidenav-states__examples {
    gap: var(--layout-grid-gutters-08);
    justify-content: center;
  }

  .tedi-sidenav-states--sizes,
  .tedi-sidenav-states--collapsed {
    grid-template-columns: minmax(6rem, 9.5rem) repeat(2, minmax(max-content, 1fr));
    overflow-x: auto;
  }

  /* A secondary item is as wide as an item of the nav. */
  .tedi-sidenav-states--sizes .tedi-sidenav-states__secondary {
    width: 15rem;
  }

  /* The arrow button alone, in a piece of the nav or of the secondary sidenav. */
  .tedi-sidenav-states .tedi-sidenav-states__arrow {
    position: static;
    display: flex;
    width: fit-content;
    min-height: 0;
    border: 0;
    box-shadow: none;
  }

  .tedi-sidenav-states__arrow-item {
    display: flex;
    padding: var(--layout-grid-gutters-16);
  }

  .tedi-sidenav-states__arrow-item > button {
    width: 1.5rem;
    height: 1.5rem;
    margin: 0;
  }

  /* The button alone has no selected item around it, so it takes that item's colours here. */
  .tedi-sidenav-states__arrow-item--selected > button[class*='tedi-sidenav-secondary__toggle'] {
    color: var(--dropdown-item-active-text);
    background: var(--_selected-hover);
  }

  /* A combined state shows as one tag per part. */
  .tedi-sidenav-states__tags {
    display: flex;
    flex-direction: column;
    gap: var(--layout-grid-gutters-04);
    align-items: flex-start;
  }

  .tedi-sidenav-states__examples {
    display: flex;
    flex-direction: column;
    gap: var(--layout-grid-gutters-16);
    align-items: flex-start;
  }

  /* The dark theme's nav has the page's own tones, so an outline keeps every state apart from it. */
  .tedi-theme--dark .tedi-sidenav-states__examples :is(nav, .tedi-sidenav-states__arrow, .tedi-sidenav-states__secondary) {
    outline: var(--tedi-borders-01) solid var(--general-border-primary);
  }

  .tedi-sidenav-states__title {
    margin-bottom: var(--layout-grid-gutters-08);
  }

  .tedi-sidenav-states__examples nav {
    min-height: auto;
  }

  /* The toggle hides itself on desktop; show it at any width here. */
  .tedi-sidenav-states [data-name='mobile-nav-toggle'] {
    display: inline-flex;
  }

  /* The secondary sidenav's panel, laid out in place for its item's states. */
  .tedi-sidenav-states__secondary {
    position: static;
    width: 240px;
    border-top: 0;
    box-shadow: none;
  }

  /* Narrow screens: the state above its examples. */
  @media (width < 576px) {
    .tedi-sidenav-states {
      grid-template-columns: minmax(0, 1fr);
    }

    .tedi-sidenav-states__head {
      display: none;
    }

    .tedi-sidenav-states > .tedi-sidenav-states__state {
      padding-bottom: 0;
      border-bottom: 0;
    }

    .tedi-sidenav-states__examples nav,
      .tedi-sidenav-states__secondary {
      max-width: 100%;
    }
  }
`;

const StateNav = ({
  label,
  item,
  collapsed = false,
  collapsedIconsOnly,
  density,
  textSize,
}: {
  label: string;
  item: SideNavItemProps;
  collapsed?: boolean;
  collapsedIconsOnly?: boolean;
  density?: SideNavDensity;
  textSize?: SideNavTextSize;
}) => (
  <SideNav
    ariaLabel={label}
    navItems={[item]}
    divided={false}
    isCollapsible={false}
    isCollapsed={collapsed}
    collapsedIconsOnly={collapsedIconsOnly}
    density={density}
    textSize={textSize}
  />
);

type StateRow = { label: string; className?: string; selected?: boolean };

const itemStateRows: StateRow[] = [
  { label: 'Default' },
  { label: 'Hover', className: 'tedi-sidenav-state--hover' },
  { label: 'Selected', selected: true },
  { label: 'Focus', className: 'tedi-sidenav-state--focus' },
];

// A parent with its own page: the link and the arrow button have their own states.
const splitStateRows: StateRow[] = [
  { label: 'Default' },
  { label: 'Hover', className: 'tedi-sidenav-state--link-hover' },
  { label: 'Focus', className: 'tedi-sidenav-state--link-focus' },
  { label: 'Selected', selected: true },
  { label: 'Selected – Hover', className: 'tedi-sidenav-state--link-hover', selected: true },
  { label: 'Selected – Focus', className: 'tedi-sidenav-state--link-focus', selected: true },
  { label: 'Button hover', className: 'tedi-sidenav-state--button-hover' },
  { label: 'Button active', className: 'tedi-sidenav-state--button-active' },
  { label: 'Button focus', className: 'tedi-sidenav-state--button-focus' },
  { label: 'Selected – Button hover', className: 'tedi-sidenav-state--button-hover', selected: true },
  { label: 'Selected – Button focus', className: 'tedi-sidenav-state--button-focus', selected: true },
];

const stateDensities: { density: SideNavDensity; textSizes: SideNavTextSize[] }[] = [
  { density: 'default', textSizes: ['default'] },
  { density: 'medium', textSizes: ['default', 'small'] },
  { density: 'compact', textSizes: ['default', 'small'] },
];

const DensityStateTable = ({ title, rows, type }: { title: string; rows: StateRow[]; type: number }) => (
  <>
    <Heading element="h4" modifiers="h4" className="tedi-sidenav-states__title">
      {title}
    </Heading>
    <div className="tedi-sidenav-states tedi-sidenav-states--density">
      <div className="tedi-sidenav-states__head">State</div>
      <div className="tedi-sidenav-states__head">Default (16 px)</div>
      <div className="tedi-sidenav-states__head">Medium (16 / 14 px)</div>
      <div className="tedi-sidenav-states__head">Compact (16 / 14 px)</div>
      {rows.map((row) => (
        <Fragment key={row.label}>
          <div className="tedi-sidenav-states__state">
            <StateTags label={row.label} />
          </div>
          {stateDensities.map(({ density, textSizes }) => (
            <div className="tedi-sidenav-states__examples" key={density}>
              {textSizes.map((textSize) => (
                <StateNav
                  key={textSize}
                  label={`${title}, ${row.label}, ${density}, ${textSize} text`}
                  item={{
                    ...stateItems('Default')[type],
                    isActive: row.selected,
                    className: row.className,
                  }}
                  density={density}
                  textSize={textSize}
                />
              ))}
            </div>
          ))}
        </Fragment>
      ))}
    </div>
  </>
);

const StateTags = ({ label }: { label: string }) => (
  <div className="tedi-sidenav-states__tags">
    {label.split(' – ').map((part) => (
      <Tag color="secondary" key={part}>
        {part}
      </Tag>
    ))}
  </div>
);

// A subitem parent with its own page: the link and the arrow button have their own states.
const subitemSplitRows: StateRow[] = [
  { label: 'Hover link', className: 'tedi-sidenav-state--sublink-hover' },
  { label: 'Hover button', className: 'tedi-sidenav-state--subbutton-hover' },
  { label: 'Focus link', className: 'tedi-sidenav-state--sublink-focus' },
  { label: 'Focus button', className: 'tedi-sidenav-state--subbutton-focus' },
  { label: 'Selected – Hover button', className: 'tedi-sidenav-state--subbutton-hover', selected: true },
  { label: 'Selected – Focus link', className: 'tedi-sidenav-state--sublink-focus', selected: true },
  { label: 'Selected – Focus button', className: 'tedi-sidenav-state--subbutton-focus', selected: true },
];

const splitSubItem = (row: StateRow): SideNavItemProps => ({
  icon: 'account_circle',
  children: 'Minu tervis',
  isDefaultOpen: true,
  subItems: [
    {
      href: '#',
      children: 'Minu tervis',
      subItems: [{ href: '#', children: '2026' }],
      isActive: row.selected,
      className: row.className,
    },
  ],
});

// The secondary sidenav's items by type: a link, a parent, and a parent with its own page.
const secondaryStateItems: SideNavItemProps[] = [
  { href: '#', children: 'Minu tervis' },
  { children: 'Minu tervis', subItems: [{ href: '#', children: '2026' }], isDefaultOpen: false },
  { href: '#', children: 'Minu tervis', subItems: [{ href: '#', children: '2026' }], isDefaultOpen: false },
];

const secondaryItemRows: StateRow[] = [
  { label: 'Default' },
  { label: 'Hover', className: 'tedi-sidenav-secondary-state--hover' },
  { label: 'Selected', selected: true },
  { label: 'Focus', className: 'tedi-sidenav-secondary-state--focus' },
];

const secondarySplitRows: StateRow[] = [
  { label: 'Default' },
  { label: 'Hover', className: 'tedi-sidenav-secondary-state--hover' },
  { label: 'Focus', className: 'tedi-sidenav-secondary-state--focus' },
  { label: 'Selected', selected: true },
  { label: 'Selected – Hover', className: 'tedi-sidenav-secondary-state--hover', selected: true },
  { label: 'Selected – Focus', className: 'tedi-sidenav-secondary-state--focus', selected: true },
  { label: 'Button hover', className: 'tedi-sidenav-secondary-state--button-hover' },
  { label: 'Button active', className: 'tedi-sidenav-secondary-state--button-active' },
  { label: 'Button focus', className: 'tedi-sidenav-secondary-state--button-focus' },
  { label: 'Selected – Button hover', className: 'tedi-sidenav-secondary-state--button-hover', selected: true },
  { label: 'Selected – Button focus', className: 'tedi-sidenav-secondary-state--button-focus', selected: true },
];

// A row of the secondary sidenav, in a stand-in for its panel (which is fixed beside the nav).
const SecondaryExample = ({ row, type, small }: { row: StateRow; type: number; small?: boolean }) => (
  <div
    className={cn(
      secondaryStyles['tedi-sidenav-secondary'],
      small && secondaryStyles['tedi-sidenav-secondary--small'],
      'tedi-sidenav-states__secondary',
      row.className
    )}
  >
    <ul className={secondaryStyles['tedi-sidenav-secondary__list']}>
      <SideNavSecondaryItem item={{ ...secondaryStateItems[type], isActive: row.selected }} />
    </ul>
  </div>
);

const SecondaryStateTable = ({ title, rows, type }: { title: string; rows: StateRow[]; type: number }) => (
  <>
    <Heading element="h4" modifiers="h4" className="tedi-sidenav-states__title">
      {title}
    </Heading>
    <div className="tedi-sidenav-states tedi-sidenav-states--sizes">
      <div className="tedi-sidenav-states__head">State</div>
      <div className="tedi-sidenav-states__head">Default (16 px)</div>
      <div className="tedi-sidenav-states__head">Small (14 px)</div>
      {rows.map((row) => (
        <Fragment key={row.label}>
          <div className="tedi-sidenav-states__state">
            <StateTags label={row.label} />
          </div>
          <div className="tedi-sidenav-states__examples">
            <SecondaryExample row={row} type={type} />
          </div>
          <div className="tedi-sidenav-states__examples">
            <SecondaryExample row={row} type={type} small />
          </div>
        </Fragment>
      ))}
    </div>
  </>
);

// The arrow button on its own: on the nav (primary) and in the secondary sidenav.
const arrowStates = ['Default', 'Hover', 'Active', 'Focus', 'Hover selected'];

const ArrowStateTable = () => (
  <>
    <Heading element="h3" modifiers="h4" className="tedi-sidenav-states__title">
      Side navigation collapse
    </Heading>
    <div className="tedi-sidenav-states tedi-sidenav-states--sizes">
      <div className="tedi-sidenav-states__head">State</div>
      <div className="tedi-sidenav-states__head">Primary</div>
      <div className="tedi-sidenav-states__head">Secondary</div>
      {arrowStates.map((state) => {
        const stateClass = `tedi-sidenav-arrow-state--${state.split(' ')[0].toLowerCase()}`;

        return (
          <Fragment key={state}>
            <div className="tedi-sidenav-states__state">
              <StateTags label={state} />
            </div>
            <div className="tedi-sidenav-states__examples">
              <div className={cn(sidenavStyles['tedi-sidenav'], 'tedi-sidenav-states__arrow')}>
                <div
                  className={cn(
                    sidenavStyles['tedi-sidenav__item'],
                    state.endsWith('selected') && sidenavStyles['tedi-sidenav__item--current'],
                    'tedi-sidenav-states__arrow-item',
                    stateClass
                  )}
                >
                  <button type="button" className={sidenavStyles['tedi-sidenav__secondary-toggle']} aria-label={state}>
                    <Icon name="expand_more" color="inherit" />
                  </button>
                </div>
              </div>
            </div>
            <div className="tedi-sidenav-states__examples">
              <div className={cn(secondaryStyles['tedi-sidenav-secondary'], 'tedi-sidenav-states__arrow')}>
                <div
                  className={cn(
                    'tedi-sidenav-states__arrow-item',
                    state.endsWith('selected') && 'tedi-sidenav-states__arrow-item--selected',
                    stateClass
                  )}
                >
                  <button
                    type="button"
                    className={secondaryStyles['tedi-sidenav-secondary__toggle']}
                    aria-label={state}
                  >
                    <Icon name="expand_more" color="inherit" />
                  </button>
                </div>
              </div>
            </div>
          </Fragment>
        );
      })}
    </div>
  </>
);

const toggleStates: readonly StateName[] = ['Default', 'Hover', 'Active', 'Focus', 'Selected'];

const ToggleStateTable = () => (
  <>
    <Heading element="h3" modifiers="h4" className="tedi-sidenav-states__title">
      Side navigation toggle
    </Heading>
    <div className="tedi-sidenav-states tedi-sidenav-states--sizes">
      <div className="tedi-sidenav-states__head">State</div>
      <div className="tedi-sidenav-states__head">Show text = False</div>
      <div className="tedi-sidenav-states__head">Show text = True</div>
      {toggleStates.map((state) => (
        <Fragment key={state}>
          <div className="tedi-sidenav-states__state">
            <StateTags label={state} />
          </div>
          {[false, true].map((showLabel) => (
            <div className="tedi-sidenav-states__examples" key={String(showLabel)}>
              <div className={`tedi-sidenav-toggle-state--${state.toLowerCase()}`}>
                <SideNav.Toggle menuOpen={state === 'Selected'} toggleMenu={() => undefined} showLabel={showLabel} />
              </div>
            </div>
          ))}
        </Fragment>
      ))}
    </div>
  </>
);

const StateTable = ({
  title,
  examples,
  states = stateNames,
  extraRows = [],
}: {
  title: string;
  examples: (state: StateName) => ReactNode;
  states?: readonly StateName[];
  /** Rows after the states, each with its own example */
  extraRows?: { label: string; example: ReactNode }[];
}) => (
  <>
    <Heading element="h3" modifiers="h4" className="tedi-sidenav-states__title">
      {title}
    </Heading>
    <div className="tedi-sidenav-states">
      <div className="tedi-sidenav-states__head">State</div>
      <div className="tedi-sidenav-states__head">Component</div>
      {states.map((state) => (
        <Fragment key={state}>
          <div className="tedi-sidenav-states__state">
            <StateTags label={state} />
          </div>
          <div className="tedi-sidenav-states__examples">{examples(state)}</div>
        </Fragment>
      ))}
      {extraRows.map(({ label, example }) => (
        <Fragment key={label}>
          <div className="tedi-sidenav-states__state">
            <StateTags label={label} />
          </div>
          <div className="tedi-sidenav-states__examples">{example}</div>
        </Fragment>
      ))}
    </div>
  </>
);

const CollapsedStateTable = () => (
  <>
    <Heading element="h3" modifiers="h4" className="tedi-sidenav-states__title">
      Collapsed item
    </Heading>
    <div className="tedi-sidenav-states tedi-sidenav-states--collapsed">
      <div className="tedi-sidenav-states__head">State</div>
      <div className="tedi-sidenav-states__head">With text</div>
      <div className="tedi-sidenav-states__head">Icon only</div>
      {stateNames.map((state) => (
        <Fragment key={state}>
          <div className="tedi-sidenav-states__state">
            <StateTags label={state} />
          </div>
          {[false, true].map((iconOnly) => (
            <div className="tedi-sidenav-states__examples" key={String(iconOnly)}>
              <StateNav
                label={`Collapsed ${state}${iconOnly ? ', icon only' : ''}`}
                item={{ ...stateItems(state)[0], children: 'Minu tervis' }}
                collapsed
                collapsedIconsOnly={iconOnly}
              />
            </div>
          ))}
        </Fragment>
      ))}
    </div>
  </>
);

const headerLogo = <img src="header-logo-white.svg" alt="Süsteeminimetus" />;

const headerSlot = (
  <Button visualType="secondary" color="inverted" fullWidth iconRight="expand_more">
    Metsavedu OÜ
  </Button>
);

const footerUserMenu = (
  <Button visualType="neutral" color="inverted" iconRight="expand_more">
    Mari Maasikas
  </Button>
);

const variationStyles = `
  /* The variations as a table: a heading row over the examples.
     A column fits a whole nav, which is wider below lg, so the examples wrap instead of overlapping. */
  .tedi-sidenav-variations {
    --tedi-sidenav-variation-min: calc(var(--navigation-vertical-item-width-default) + 2 * var(--layout-grid-gutters-16));

    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(var(--tedi-sidenav-variation-min), 1fr));
    overflow: hidden;
    isolation: isolate;
    background: var(--general-surface-primary);
    border: var(--tedi-borders-01) solid var(--general-border-primary);
    border-bottom: 0;
    border-radius: var(--card-radius-rounded);
  }

  /* At most three examples in a row. */
  .tedi-sidenav-variations-next {
    margin-top: var(--layout-grid-gutters-16);
  }

  .tedi-sidenav-variations--three {
    grid-template-columns: repeat(auto-fit, minmax(max(var(--tedi-sidenav-variation-min), 100% / 3), 1fr));
  }

  .tedi-sidenav-variations__cell {
    display: flex;
    flex-direction: column;
  }

  .tedi-sidenav-variations__label,
  .tedi-sidenav-variations__body {
    position: relative;
    padding: var(--layout-grid-gutters-08) var(--layout-grid-gutters-16);
  }

  .tedi-sidenav-variations__label {
    font-size: var(--body-regular-size);
    color: var(--general-text-secondary);
    white-space: nowrap;
  }

  .tedi-sidenav-variations__body {
    flex: 1;
    padding-bottom: var(--layout-grid-gutters-16);
  }

  /* Row lines run the full width of the table, past the last example of a row. */
  .tedi-sidenav-variations__label::before,
  .tedi-sidenav-variations__body::before {
    position: absolute;
    inset: 0 -100vw;
    z-index: -1;
    content: "";
    border-bottom: var(--tedi-borders-01) solid var(--general-border-primary);
  }

  .tedi-sidenav-variations__label::before {
    border-bottom-width: var(--tedi-borders-02);
  }

  .tedi-sidenav-table {
    display: grid;
    grid-template-columns: minmax(8rem, 200px) repeat(2, minmax(max-content, 1fr));
    overflow-x: auto;
    background: var(--general-surface-primary);
    border: var(--tedi-borders-01) solid var(--general-border-primary);
    border-radius: var(--card-radius-rounded);
  }

  .tedi-sidenav-table__head,
  .tedi-sidenav-table__cell {
    display: flex;
    align-items: center;
    padding: var(--layout-grid-gutters-08) var(--layout-grid-gutters-16);
    border-bottom: var(--tedi-borders-01) solid var(--general-border-primary);
  }

  .tedi-sidenav-table__head {
    font-size: var(--body-regular-size);
    color: var(--general-text-secondary);
    border-bottom-width: var(--tedi-borders-02);
  }

  .tedi-sidenav-table__cell {
    align-items: flex-start;
    padding-block: var(--layout-grid-gutters-16);
  }

  .tedi-sidenav-table__cell--center {
    align-items: center;
  }

  .tedi-sidenav-table__cell:nth-last-child(-n + 3) {
    border-bottom: 0;
  }

  .tedi-sidenav-table nav {
    min-height: 640px;
  }

  /* One column of examples: each row shows its navs side by side at their own height. */
  .tedi-sidenav-table--group-title {
    grid-template-columns: minmax(8rem, 200px) minmax(max-content, 1fr);
  }

  .tedi-sidenav-table--group-title .tedi-sidenav-table__cell {
    gap: var(--layout-grid-gutters-32);
  }

  .tedi-sidenav-table--group-title .tedi-sidenav-table__cell:nth-last-child(3) {
    border-bottom: var(--tedi-borders-01) solid var(--general-border-primary);
  }

  .tedi-sidenav-table--group-title nav {
    min-height: auto;
  }

  .tedi-sidenav-table__mobile {
    width: 320px;
    max-width: 100%;
  }

  .tedi-sidenav-table__mobile > nav {
    width: 100%;
    min-height: auto;
  }

  /* The example names are longer than the density ones. */
  .tedi-sidenav-table--footer {
    grid-template-columns: minmax(8rem, 280px) repeat(2, minmax(max-content, 1fr));
  }

  /* The desktop and the mobile nav of a row share its height. */
  .tedi-sidenav-table--footer .tedi-sidenav-table__cell:not(.tedi-sidenav-table__cell--center) {
    align-items: stretch;
  }

  .tedi-sidenav-table--footer .tedi-sidenav-table__mobile {
    display: flex;
  }

  .tedi-sidenav-table--footer .tedi-sidenav-table__mobile > nav {
    min-height: 640px;
  }

  /* The examples crop the nav to a set height and scroll its list inside. */
  .tedi-sidenav-variation {
    width: fit-content;
    height: 640px;
  }

  .tedi-sidenav-variation--auto {
    height: 100%;
  }

  .tedi-sidenav-variation__footer-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .tedi-sidenav-variation__footer-column {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }

  .tedi-sidenav-variation nav {
    height: 100%;
    min-height: 0;
  }

  .tedi-sidenav-variation nav > ul {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    /* A thin scrollbar that shows on hover. */
    scrollbar-width: thin;
    scrollbar-color: transparent transparent;
  }

  .tedi-sidenav-variation nav > ul:hover {
    scrollbar-color: var(--navigation-vertical-tree-brand-default) transparent;
  }

  /* No page behind the examples to dim, so no overlay with an open secondary sidenav (as in Angular's stories). */
  .tedi-sidenav-variations [class*='tedi-sidenav-secondary__overlay'] {
    display: none;
  }
`;

const Variations = ({ children, perRow }: { children: ReactNode; perRow?: 3 }) => (
  <>
    <style>{variationStyles}</style>
    <div
      className={perRow === 3 ? 'tedi-sidenav-variations tedi-sidenav-variations--three' : 'tedi-sidenav-variations'}
    >
      {children}
    </div>
  </>
);

// The property and state tables show the desktop nav. Below `lg`, where the nav is the mobile one by
// default, a note replaces them: a desktop nav squeezed onto a small screen would take the mobile
// menu's token values and show a state that does not exist in the product.
const DesktopOnly = ({
  children,
  note = 'This story shows the desktop side navigation. Open it on a screen at least 992px wide.',
  fullscreen = false,
}: {
  children: ReactNode;
  note?: string;
  /** Pads the note in a story without Storybook's padding. */
  fullscreen?: boolean;
}) =>
  isBreakpointBelow(useBreakpoint(), 'lg') ? (
    <>
      <style>{layoutStyles}</style>
      <Text
        color="secondary"
        className={fullscreen ? 'tedi-sidenav-story-note tedi-sidenav-story-note--padded' : 'tedi-sidenav-story-note'}
      >
        {note}
      </Text>
    </>
  ) : (
    <>{children}</>
  );

const VariationNav = ({
  label,
  header,
  footer,
  collapsible = false,
  collapsed = false,
  density,
  textSize,
  footerCollapsedItem,
  navItems = exampleHeaderFooterMenuItems,
  divided,
  collapsedIconsOnly,
  height,
  headerSeparator,
}: {
  label: string;
  headerSeparator?: boolean;
  /** `auto` lets the nav take its own height, in place of the fixed 640px. */
  height?: 'auto';
  navItems?: SideNavItemProps[];
  divided?: boolean;
  collapsedIconsOnly?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  footerCollapsedItem?: ReactNode;
  collapsible?: boolean;
  /** Start collapsed (needs `collapsible`) */
  collapsed?: boolean;
  density?: SideNavDensity;
  textSize?: SideNavTextSize;
}) => (
  <div className="tedi-sidenav-variations__cell">
    <div className="tedi-sidenav-variations__label">{label}</div>
    <div className="tedi-sidenav-variations__body">
      <div
        className={height === 'auto' ? 'tedi-sidenav-variation tedi-sidenav-variation--auto' : 'tedi-sidenav-variation'}
      >
        <SideNav
          ariaLabel={label}
          navItems={navItems}
          divided={divided}
          isCollapsible={collapsible}
          defaultCollapsed={collapsed}
          collapsedIconsOnly={collapsedIconsOnly}
          density={density}
          textSize={textSize}
          header={
            header !== undefined && (
              <SideNav.Header logo={headerLogo} separator={headerSeparator}>
                {header}
              </SideNav.Header>
            )
          }
          footer={footer !== undefined && <SideNav.Footer collapsedItem={footerCollapsedItem}>{footer}</SideNav.Footer>}
        />
      </div>
    </div>
  </div>
);

const footerUserMenuCollapsed = (
  <SideNav.FooterCollapsedItem icon="account_circle" caret aria-label="Mari Maasikas">
    Mari
  </SideNav.FooterCollapsedItem>
);

export const Default: StoryObj = {
  argTypes: {
    showHeader: {
      description: 'Story only: render a `SideNav.Header` with a logo; the `SideNav.Header` control applies to it.',
      control: 'boolean',
      table: { category: 'story-only', type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
    },
    showFooter: {
      description:
        'Story only: render a `SideNav.Footer`; the `SideNav.Footer` and `SideNav.FooterCollapsedItem` controls apply to it.',
      control: 'boolean',
      table: { category: 'story-only', type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
    },
    ...subcomponentArgTypes(SideNav.Header, { category: 'SideNav.Header', prefix: 'header', include: ['separator'] }),
    ...subcomponentArgTypes(SideNav.Footer, { category: 'SideNav.Footer', prefix: 'footer', include: ['sticky'] }),
    ...subcomponentArgTypes(SideNav.FooterCollapsedItem, {
      category: 'SideNav.FooterCollapsedItem',
      prefix: 'footerCollapsed',
      include: ['icon', 'caret'],
    }),
  },
  render: (args) => {
    const { showHeader, showFooter, ...props } = getPrimaryComponentProps<
      DemoNavProps & { showHeader?: boolean; showFooter?: boolean }
    >(args);
    const header = showHeader ? (
      <SideNav.Header logo={headerLogo} {...getSubcomponentProps<Partial<SideNavHeaderProps>>(args, 'header')} />
    ) : undefined;
    const footer = showFooter ? (
      <SideNav.Footer
        {...getSubcomponentProps<SideNavFooterProps>(args, 'footer')}
        collapsedItem={
          <SideNav.FooterCollapsedItem
            icon="account_circle"
            {...getSubcomponentProps<Partial<SideNavFooterCollapsedItemProps>>(args, 'footerCollapsed')}
            aria-label="Mari Maasikas"
          >
            Mari
          </SideNav.FooterCollapsedItem>
        }
      >
        {footerUserMenu}
      </SideNav.Footer>
    ) : undefined;

    return <DemoNav {...props} header={header} footer={footer} />;
  },
  args: {
    navItems: exampleNavItems,
    ariaLabel: 'Peamenüü',
    showHeader: false,
    header__separator: true,
    showFooter: false,
    footer__sticky: true,
    footerCollapsed__icon: 'account_circle',
    footerCollapsed__caret: true,
  },
  decorators: [mobileViewportDecorator],
};

export const SecondLevelParentIsAGroupTitle: Story = {
  name: 'Second level: parent is a group title',
  parameters: {
    docs: {
      description: {
        story:
          'The 2nd level\'s parent ("Tervise ajalugu") is a group title. On desktop the whole row expands its subitems inline; on mobile it drills into its own view, with the parent as the view\'s heading.',
      },
    },
  },
  render: Template,
  args: {
    navItems: exampleSecondLevelMenuItems,
    ariaLabel: 'Peamenüü',
  },
  decorators: [mobileViewportDecorator],
};

export const SecondLevelParentHasItsOwnPage: Story = {
  name: 'Second level: parent has its own page',
  parameters: {
    docs: {
      description: {
        story:
          'The 2nd level\'s parent ("Tervise ajalugu") has its own page. On desktop it stays a link and a separate arrow button expands its subitems inline; on mobile it drills into its own view, with the parent link as the first row.',
      },
    },
  },
  render: Template,
  args: {
    navItems: exampleSecondLevelMenuItemsLinks,
    ariaLabel: 'Peamenüü',
  },
  decorators: [mobileViewportDecorator],
};

export const ThirdLevelParentIsAGroupTitle: Story = {
  name: 'Third level: parent is a group title',
  parameters: {
    docs: {
      description: {
        story:
          'The 3rd level\'s parent ("Tervise ajalugu" → "Haiguslugu") is a group title; it decides how the 3rd level opens. On desktop the whole row opens it in a secondary sidenav beside the nav; on mobile it drills into its own view.',
      },
    },
  },
  render: Template,
  args: {
    navItems: exampleThirdLevelMenuItems,
    ariaLabel: 'Peamenüü',
  },
  decorators: [mobileViewportDecorator],
};

export const ThirdLevelParentHasItsOwnPage: Story = {
  name: 'Third level: parent has its own page',
  parameters: {
    docs: {
      description: {
        story:
          'The 3rd level\'s parent ("Tervise ajalugu" → "Haiguslugu") has its own page; it decides how the 3rd level opens. On desktop it stays a link and a separate › button opens the 3rd level in a secondary sidenav; on mobile the whole row drills into its own view, with the parent link as the first row.',
      },
    },
  },
  render: Template,
  args: {
    navItems: exampleThirdLevelMenuItemsLinks,
    ariaLabel: 'Peamenüü',
  },
  decorators: [mobileViewportDecorator],
};

/**
 * Story-only: gives an element the small-screen values of the design tokens. The tokens take them
 * from the width of the viewport (`@media (width < …)` on `:root`), so a mobile nav shown on a wide
 * screen would otherwise keep the desktop values.
 */
const applyMobileTokens = (element: HTMLElement, width = 320) => {
  const found: [number, CSSStyleDeclaration][] = [];

  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRule[];

    try {
      rules = Array.from(sheet.cssRules);
    } catch {
      continue;
    }

    for (const rule of rules) {
      const limit = rule instanceof CSSMediaRule && /width\s*<\s*([\d.]+)rem/.exec(rule.conditionText);

      if (!limit || width >= Number(limit[1]) * 16) {
        continue;
      }

      for (const inner of Array.from((rule as CSSMediaRule).cssRules)) {
        if (inner instanceof CSSStyleRule && inner.selectorText.includes(':root')) {
          found.push([Number(limit[1]), inner.style]);
        }
      }
    }
  }

  // The widest breakpoint first, so a narrower one overrides it, as in the cascade.
  found
    .sort((a, b) => b[0] - a[0])
    .forEach(([, style]) =>
      Array.from(style)
        .filter((name) => name.startsWith('--'))
        .forEach((name) => element.style.setProperty(name, style.getPropertyValue(name)))
    );
};

const MobileTokens = ({ children, className }: { children: ReactNode; className?: string }) => {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (ref.current) {
      applyMobileTokens(ref.current);
    }
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};

const densities: SideNavDensity[] = ['default', 'medium', 'compact'];
const textSizes: SideNavTextSize[] = ['default', 'small'];

/**
 * `density` sets the height of the items and `textSize` the size of their text. Small text is for
 * the `medium` and `compact` density. The mobile menu has a density of its own.
 */
export const Density: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <DesktopOnly>
      <style>{variationStyles}</style>
      <div className="tedi-sidenav-table">
        <div className="tedi-sidenav-table__head">Density</div>
        <div className="tedi-sidenav-table__head">Text size – Default</div>
        <div className="tedi-sidenav-table__head">Text size – Small</div>
        {densities.map((density) => (
          <Fragment key={density}>
            <div className="tedi-sidenav-table__cell tedi-sidenav-table__cell--center">
              <Tag color="secondary">{density.charAt(0).toUpperCase() + density.slice(1)}</Tag>
            </div>
            {textSizes.map((textSize) =>
              density === 'default' && textSize === 'small' ? (
                <div className="tedi-sidenav-table__cell tedi-sidenav-table__cell--center" key={textSize}>
                  –
                </div>
              ) : (
                <div className="tedi-sidenav-table__cell" key={textSize}>
                  <SideNav
                    ariaLabel={`Main navigation, ${density} density, ${textSize} text`}
                    navItems={exampleHeaderFooterMenuItems}
                    density={density}
                    textSize={textSize}
                  />
                </div>
              )
            )}
          </Fragment>
        ))}
        <div className="tedi-sidenav-table__cell tedi-sidenav-table__cell--center">
          <Tag color="secondary">Mobile</Tag>
        </div>
        <div className="tedi-sidenav-table__cell">
          <MobileTokens className="tedi-sidenav-table__mobile">
            <SideNav.Mobile
              ariaLabel="Main navigation, mobile"
              navItems={exampleHeaderFooterMenuItems}
              isOpen
              onClose={() => undefined}
              showOverlay={false}
            />
          </MobileTokens>
        </div>
        <div className="tedi-sidenav-table__cell tedi-sidenav-table__cell--center">–</div>
      </div>
    </DesktopOnly>
  ),
};

/**
 * An `isCollapsible` nav collapses to a rail of icons with labels. A label that doesn't fit is
 * truncated, and the full label shows in the hover tooltip. `collapsedLabel` gives an item a
 * shorter label for the rail. With `collapsedIconsOnly` the rail shows icons only.
 */
export const Collapsed: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <DesktopOnly>
      <Variations>
        <VariationNav label="False" height="auto" density="medium" divided={false} collapsible />
        <VariationNav label="True" height="auto" collapsible collapsed />
        <VariationNav label="True, collapsedIconsOnly" height="auto" collapsible collapsed collapsedIconsOnly />
        <VariationNav
          label="With collapsedLabel"
          height="auto"
          navItems={exampleShortLabelMenuItems}
          collapsible
          collapsed
        />
      </Variations>
    </DesktopOnly>
  ),
};

/**
 * On the collapsed rail an item with subitems opens them in a secondary sidenav beside the rail,
 * where a group title parent ("Haiguslugu") expands its children inline.
 */
export const CollapsedParentIsAGroupTitle: Story = {
  name: 'Collapsed: parent is a group title',
  render: Template,
  args: {
    ariaLabel: 'Peamenüü',
    navItems: exampleCollapsedMenuItems,
    isCollapsible: true,
    defaultCollapsed: true,
  },
  decorators: [mobileViewportDecorator],
};

/**
 * The parents have their own page. The secondary sidenav's first row, under its title, is the
 * item's link, and "Haiguslugu" stays a link with a separate toggle for its children.
 */
export const CollapsedParentHasItsOwnPage: Story = {
  name: 'Collapsed: parent has its own page',
  render: Template,
  args: {
    ariaLabel: 'Peamenüü',
    navItems: exampleCollapsedMenuItemsLinks,
    isCollapsible: true,
    defaultCollapsed: true,
  },
  decorators: [mobileViewportDecorator],
};

// Short labels, so the items read well when a reader collapses an example.
const headerExample = {
  density: 'medium',
  divided: false,
  collapsible: true,
  navItems: exampleShortLabelMenuItems,
  footer: <div>{footerUserMenu}</div>,
  footerCollapsedItem: footerUserMenuCollapsed,
} as const;

/**
 * `header` takes a `SideNav.Header`: an optional logo, the collapse toggle when the nav is
 * collapsible, and your own content below them (e.g. a role or organisation switch). `separator`
 * draws the line below the header. While collapsed, the header is hidden and the floating collapse
 * button expands the nav again.
 *
 * Use the sidenav header only when the page has no
 * <a href="./?path=/docs/tedi-ready-layout-header--docs" target="_top">Header</a> component.
 * With a Header on the page, the logo belongs there.
 */
export const Header: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <DesktopOnly>
      <Variations>
        <VariationNav label="Logo" header={null} {...headerExample} />
        <VariationNav label="Logo and slot" header={headerSlot} {...headerExample} />
      </Variations>
      <div className="tedi-sidenav-variations-next">
        <Variations>
          <VariationNav label="Separator = True" header={null} {...headerExample} />
          <VariationNav label="Separator = False" header={null} headerSeparator={false} {...headerExample} />
        </Variations>
      </div>
    </DesktopOnly>
  ),
};

type FooterExample = {
  label: string;
  footer: ReactNode;
  collapsedItem?: ReactNode;
  navItems?: SideNavItemProps[];
  compact?: boolean;
};

const footerExamples: FooterExample[] = [
  {
    label: 'Log in',
    navItems: exampleLogInMenuItems,
    collapsedItem: <SideNav.FooterCollapsedItem icon="login">Sisene</SideNav.FooterCollapsedItem>,
    footer: (
      <div>
        <Button visualType="neutral" color="inverted" iconLeft="login">
          Logi sisse
        </Button>
      </div>
    ),
  },
  {
    label: 'Profile',
    collapsedItem: footerUserMenuCollapsed,
    footer: <div>{footerUserMenu}</div>,
  },
  {
    label: 'User and settings',
    collapsedItem: footerUserMenuCollapsed,
    footer: (
      <div className="tedi-sidenav-variation__footer-row">
        {footerUserMenu}
        <Button visualType="neutral" color="inverted" icon="settings">
          Seaded
        </Button>
      </div>
    ),
  },
  {
    label: 'Language',
    collapsedItem: (
      <SideNav.FooterCollapsedItem icon="language" caret aria-label="EN, keel: English">
        EN
      </SideNav.FooterCollapsedItem>
    ),
    footer: (
      <div>
        <Button visualType="neutral" color="inverted" iconRight="expand_more" aria-label="EN, keel: English">
          EN
        </Button>
      </div>
    ),
  },
  {
    label: 'Admin',
    navItems: exampleSlotMenuItems,
    compact: true,
    collapsedItem: (
      <SideNav.FooterCollapsedItem icon="settings" caret aria-label="Admin">
        Admin
      </SideNav.FooterCollapsedItem>
    ),
    footer: (
      <div className="tedi-sidenav-variation__footer-column">
        <SideNav.FooterTitle>Halda</SideNav.FooterTitle>
        <Button visualType="neutral" color="inverted" iconLeft="settings">
          Seaded
        </Button>
        <Button visualType="neutral" color="inverted" iconLeft="account_circle">
          Minu andmed
        </Button>
      </div>
    ),
  },
  {
    label: 'User and log out',
    collapsedItem: (
      <SideNav.FooterCollapsedItem icon="account_circle" aria-label="Mari Maasikas">
        Mari
      </SideNav.FooterCollapsedItem>
    ),
    footer: (
      <div className="tedi-sidenav-variation__footer-row">
        <Button visualType="neutral" color="inverted" iconLeft="account_circle">
          Mari Maasikas
        </Button>
        <Button visualType="neutral" color="inverted" icon="logout">
          Logi välja
        </Button>
      </div>
    ),
  },
  {
    label: 'Help and log out',
    navItems: exampleSlotMenuItems,
    compact: true,
    collapsedItem: <SideNav.FooterCollapsedItem icon="logout">Välju</SideNav.FooterCollapsedItem>,
    footer: (
      <div className="tedi-sidenav-variation__footer-column">
        <Button visualType="neutral" color="inverted" iconLeft="help">
          Abi
        </Button>
        <Button visualType="neutral" color="inverted" iconLeft="logout">
          Logi välja
        </Button>
      </div>
    ),
  },
];

/**
 * `footer` takes a `SideNav.Footer`, pinned below the menu, on the desktop and the mobile nav.
 * While collapsed, it shows only its `collapsedItem`, or is hidden without one. Collapse a desktop
 * example to see its rail item.
 *
 * Use the sidenav footer only when the page has no
 * <a href="./?path=/docs/tedi-ready-layout-header--docs" target="_top">Header</a> component.
 * With a Header on the page, the user actions belong there.
 */
export const Footer: Story = {
  parameters: { layout: 'padded' },
  // The table is taller than the screen, so a sticky footer in it would leave its nav and follow the page.
  render: () => (
    <DesktopOnly note="These examples are shown side by side. Open this story on a screen at least 992px wide.">
      <style>{variationStyles}</style>
      <div className="tedi-sidenav-table tedi-sidenav-table--footer">
        <div className="tedi-sidenav-table__head">Example</div>
        <div className="tedi-sidenav-table__head">Desktop</div>
        <div className="tedi-sidenav-table__head">Mobile</div>
        {footerExamples.map(({ label, footer, collapsedItem, navItems = exampleHeaderFooterMenuItems, compact }) => (
          <Fragment key={label}>
            <div className="tedi-sidenav-table__cell tedi-sidenav-table__cell--center">
              <Tag color="secondary">{label}</Tag>
            </div>
            <div className="tedi-sidenav-table__cell">
              <SideNav
                ariaLabel={`Main navigation, ${label}, desktop`}
                navItems={navItems}
                density={compact ? 'compact' : 'medium'}
                divided={false}
                isCollapsible
                header={<SideNav.Header logo={headerLogo} />}
                footer={
                  <SideNav.Footer collapsedItem={collapsedItem} sticky={false}>
                    {footer}
                  </SideNav.Footer>
                }
              />
            </div>
            <div className="tedi-sidenav-table__cell">
              <MobileTokens className="tedi-sidenav-table__mobile">
                <SideNav.Mobile
                  ariaLabel={`Main navigation, ${label}, mobile`}
                  navItems={navItems}
                  divided={!compact}
                  isOpen
                  onClose={() => undefined}
                  showOverlay={false}
                  header={<SideNav.Header logo={headerLogo} />}
                  footer={<SideNav.Footer sticky={false}>{footer}</SideNav.Footer>}
                />
              </MobileTokens>
            </div>
          </Fragment>
        ))}
      </div>
    </DesktopOnly>
  ),
};

/**
 * `divided` draws a line between the first-level items. Subitems have no lines either way.
 */
export const Divided: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <DesktopOnly>
      <Variations>
        <VariationNav label="True" navItems={exampleSecondLevelMenuItemsOpen} height="auto" />
        <VariationNav label="False" navItems={exampleSecondLevelMenuItemsOpen} divided={false} height="auto" />
      </Variations>
    </DesktopOnly>
  ),
};

const groupTitleRows: { label: string; examples: SideNavItemProps[][]; collapsed?: boolean }[] = [
  { label: 'Default', examples: exampleGroupTitle },
  { label: 'Has icon', examples: exampleGroupTitleIcon },
  { label: 'Has info button', examples: exampleGroupTitleInfoButton },
  { label: 'Collapsed', examples: exampleGroupTitle, collapsed: true },
];

/**
 * A `subHeading` on a top-level item starts a group with that title, optionally with a
 * `subHeadingIcon` before it. On the collapsed rail the title becomes a divider line. It takes any
 * content, e.g. an info tooltip.
 */
export const WithGroupTitle: Story = {
  parameters: { layout: 'padded' },
  name: 'Group title',
  render: () => (
    <DesktopOnly>
      <style>{variationStyles}</style>
      <div className="tedi-sidenav-table tedi-sidenav-table--group-title">
        <div className="tedi-sidenav-table__head">Sidenav type</div>
        <div className="tedi-sidenav-table__head">Component</div>
        {groupTitleRows.map(({ label, examples, collapsed }) => (
          <Fragment key={label}>
            <div className="tedi-sidenav-table__cell tedi-sidenav-table__cell--center">
              <Tag color="secondary">{label}</Tag>
            </div>
            <div className="tedi-sidenav-table__cell">
              {examples.map((navItems, index) => (
                <SideNav
                  key={index}
                  ariaLabel={`${label}, ${index ? 'after an item' : 'first'}`}
                  navItems={navItems}
                  divided={false}
                  density="compact"
                  isCollapsible={collapsed}
                  defaultCollapsed={collapsed}
                />
              ))}
            </div>
          </Fragment>
        ))}
      </div>
    </DesktopOnly>
  ),
};

export const HasGroups: Story = {
  parameters: { layout: 'padded' },
  name: 'Has groups',
  render: () => (
    <DesktopOnly>
      <Variations>
        <VariationNav
          label="Expanded"
          navItems={exampleHasGroups}
          divided={false}
          density="compact"
          textSize="small"
          height="auto"
          collapsible
        />
        {/* The collapsed rail has dividers and the expanded nav none. */}
        <VariationNav
          label="Collapsed"
          navItems={exampleHasGroups}
          density="compact"
          textSize="small"
          height="auto"
          collapsible
          collapsed
        />
      </Variations>
    </DesktopOnly>
  ),
};

const mobileHeadingItems = (items: SideNavItemProps[]) => [items[0], items[3], items[4]];

const mobileHeadingRows = [
  { parent: 'Parent is a group title', navItems: mobileHeadingItems(exampleSecondLevelMenuItems) },
  { parent: 'Parent has its own page', navItems: mobileHeadingItems(exampleSecondLevelMenuItemsLinks) },
];

const mobileDemoStyles = `
  .tedi-sidenav-mobile-demo {
    display: flex;
    width: 320px;
    max-width: 100%;
    min-height: 16rem;
  }

  .tedi-sidenav-mobile-demo > nav {
    width: 100%;
  }

  .tedi-sidenav-mobile-demo__title {
    margin-bottom: var(--layout-grid-gutters-08);
  }

  .tedi-sidenav-mobile-demo__table + .tedi-sidenav-mobile-demo__table {
    margin-top: var(--layout-grid-gutters-24);
  }
`;

/**
 * In the mobile menu an item's sub-items open in a view of their own, headed by the item's name.
 * `showMobileHeadingIcon` adds the item's icon to that heading, or to the item's link when it has
 * its own page and leads the view. The mobile menus are laid out in place: without the icon on
 * the left and with it on the right. Open "Tervise ajalugu" on each to compare. It is a group
 * title in the first table and has its own page in the second.
 */
export const MobileHeadingIcon: Story = {
  parameters: { layout: 'padded' },
  name: 'Mobile heading icon',
  render: () => (
    <DesktopOnly note="These examples are shown side by side. Open this story on a screen at least 992px wide.">
      <style>{mobileDemoStyles}</style>
      {mobileHeadingRows.map(({ parent, navItems }) => (
        <div className="tedi-sidenav-mobile-demo__table" key={parent}>
          <Heading element="h4" modifiers="h4" className="tedi-sidenav-mobile-demo__title">
            {parent}
          </Heading>
          <Variations>
            {[false, true].map((showIcon) => {
              const value = showIcon ? 'With icon' : 'Without icon';
              const label = `${parent}, ${value}`;
              return (
                <div className="tedi-sidenav-variations__cell" key={label}>
                  <div className="tedi-sidenav-variations__label">{value}</div>
                  <div className="tedi-sidenav-variations__body">
                    {/* `SideNav` switches to this menu on small screens and passes `showMobileHeadingIcon` on to it. */}
                    <MobileTokens className="tedi-sidenav-mobile-demo">
                      <SideNav.Mobile
                        ariaLabel={label}
                        navItems={navItems}
                        isOpen
                        onClose={() => undefined}
                        showOverlay={false}
                        showHeadingIcon={showIcon}
                      />
                    </MobileTokens>
                  </div>
                </div>
              );
            })}
          </Variations>
        </div>
      ))}
    </DesktopOnly>
  ),
};

/**
 * Text size of the items in a secondary sidenav comes from the parent item's `subItemsTextSize`:
 * `default` (16px) or `small` (14px). Open "Tervise ajalugu" on each rail to compare.
 * The mobile nav has no secondary sidenav, so the story needs a screen at least 992px wide.
 */
export const SecondaryItemTextSize: Story = {
  parameters: { layout: 'padded' },
  name: 'Secondary item text size',
  render: () => (
    <DesktopOnly note="The mobile nav has no secondary sidenav. Open this story on a screen at least 992px wide.">
      <Variations>
        <VariationNav label="Default" height="auto" navItems={exampleThirdLevelMenuItems} collapsible collapsed />
        <VariationNav label="Small" height="auto" navItems={exampleThirdLevelMenuItemsSmall} collapsible collapsed />
      </Variations>
    </DesktopOnly>
  ),
};

const secondaryExampleStyles = `
  /* A column fits a secondary sidenav. */
  .tedi-sidenav-variations--secondary .tedi-sidenav-variations {
    --tedi-sidenav-variation-min: calc(
      var(--navigation-vertical-item-width-default) + 2 * var(--layout-grid-gutters-16)
    );
  }

  .tedi-sidenav-variation.tedi-sidenav-secondary-example {
    height: 22.5rem;
  }

  /* Only the secondary sidenav of each example: the rail it opens from is hidden. */
  .tedi-sidenav-secondary-example [data-name="sidenav"] {
    width: var(--navigation-vertical-item-width-default);
    min-height: 100%;
    background: transparent;
  }

  .tedi-sidenav-secondary-example [data-name="sidenav"] > ul,
  .tedi-sidenav-secondary-example [data-sidenav-collapse] {
    display: none;
  }

  .tedi-sidenav-secondary-example [data-name="sidenav"] > [class*="tedi-sidenav-secondary"] {
    position: static !important;
    width: 100% !important;
    height: 100% !important;
  }
`;

const secondaryExampleRows: SideNavItemProps[] = [
  { href: '#', children: 'Eelmised retseptid' },
  { href: '#', children: 'Haiguslugu' },
];

// With `parentLink`, "Haiguslugu" has its own page too.
const secondaryExampleNestedRows = (parentLink = false): SideNavItemProps[] => [
  { href: '#', children: 'Eelmised retseptid' },
  {
    children: 'Haiguslugu',
    ...(parentLink && { href: '#' }),
    isDefaultOpen: true,
    subItems: [
      { href: '#', children: '2026' },
      { href: '#', children: '2025' },
    ],
  },
];

// A collapsed nav with one item, whose secondary sidenav the story opens. Without the overlay a
// click on the page leaves it open, so the examples stay open side by side.
const SecondaryNavExample = ({
  label,
  rows,
  parentLink = false,
  showTitle = true,
}: {
  label: string;
  rows: SideNavItemProps[];
  parentLink?: boolean;
  showTitle?: boolean;
}) => (
  <div className="tedi-sidenav-variations__cell">
    <div className="tedi-sidenav-variations__label">{label}</div>
    <div className="tedi-sidenav-variations__body">
      <div className="tedi-sidenav-variation tedi-sidenav-secondary-example">
        <SideNav
          ariaLabel={label}
          isCollapsible
          defaultCollapsed
          showSecondaryOverlay={false}
          navItems={[
            {
              children: 'Tervise ajalugu',
              icon: 'account_circle',
              ...(parentLink && { href: '#' }),
              subItemsShowTitle: showTitle,
              subItems: rows,
            },
          ]}
        />
      </div>
    </div>
  </div>
);

// Opens each example's secondary sidenav once, as a click on its item would. The items open a
// secondary sidenav only once the nav knows it is on a desktop screen, so this waits for them. An
// open secondary sidenav takes focus, and closes when focus leaves it for another one, so they open
// one at a time, each giving focus back before the next; the scroll position goes back at the end.
const OpenSecondaryOnLoad = ({ children }: { children: ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;

    if (!root) {
      return;
    }

    const { scrollX, scrollY } = window;
    let timeout = 0;
    const triggers = () =>
      Array.from(root.querySelectorAll<HTMLButtonElement>('[data-name="sidenav-item"] button[aria-controls]'));
    const openFrom = (index: number) => {
      const trigger = triggers()[index];

      if (!trigger) {
        window.scrollTo(scrollX, scrollY);
        return;
      }

      trigger.click();
      timeout = window.setTimeout(() => {
        (document.activeElement as HTMLElement | null)?.blur();
        openFrom(index + 1);
      });
    };
    const start = () => {
      if (triggers().length) {
        observer.disconnect();
        openFrom(0);
      }
    };
    const observer = new MutationObserver(start);

    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-controls'] });
    start();

    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
    };
  }, []);

  return <div ref={ref}>{children}</div>;
};

/**
 * On the collapsed rail a parent with its own page leads its panel with its link, and the parent's
 * `subItemsShowTitle: false` leaves out the title either way. Each example is a collapsed nav with
 * its secondary sidenav open; close it and open it again from the rail.
 */
export const SecondarySidenav: Story = {
  name: 'Secondary sidenav',
  parameters: { layout: 'padded' },
  render: () => (
    <DesktopOnly>
      <style>{secondaryExampleStyles}</style>
      <OpenSecondaryOnLoad>
        <Heading element="h3" modifiers="h4">
          Subitems
        </Heading>
        <div className="tedi-sidenav-variations--secondary">
          <Variations>
            <SecondaryNavExample label="Without subitems" rows={secondaryExampleRows} />
            <SecondaryNavExample label="With subitems" rows={secondaryExampleNestedRows()} />
            <SecondaryNavExample label="Parent is clickable" rows={secondaryExampleNestedRows(true)} parentLink />
          </Variations>
        </div>
        <div className="tedi-sidenav-variations-next tedi-sidenav-variations--secondary">
          <Heading element="h3" modifiers="h4">
            Show title
          </Heading>
          <Variations>
            <SecondaryNavExample label="True" rows={secondaryExampleRows} />
            <SecondaryNavExample label="False" rows={secondaryExampleRows} showTitle={false} />
          </Variations>
        </div>
      </OpenSecondaryOnLoad>
    </DesktopOnly>
  ),
};

/**
 * The states of the nav's parts: a first-level item by type (a parent with its own page has separate states
 * for its link and its arrow button), a subitem, an item on the collapsed rail, a secondary sidenav item and
 * the mobile toggle. Hover, active and focus are forced here; try them on the Default story.
 */
export const ItemStates: Story = {
  name: 'States',
  render: () => (
    <>
      <style>{stateStyles}</style>
      <DesktopOnly note="The item states are shown on the desktop side navigation. Open this story on a screen at least 992px wide.">
        <Heading element="h3" modifiers="h4" className="tedi-sidenav-states__title">
          Side navigation item
        </Heading>
        <DensityStateTable title="Default" rows={itemStateRows} type={0} />
        <DensityStateTable title="Has child items" rows={itemStateRows} type={1} />
        <DensityStateTable title="Has child items and is separate page" rows={splitStateRows} type={2} />
        <StateTable
          title="Subitem"
          examples={(state) =>
            (state === 'Default' ? [0] : [0, 1]).map((target) => (
              <StateNav key={target} label={`Subitem ${state} ${target + 1}`} item={stateSubItem(state, target)} />
            ))
          }
          extraRows={subitemSplitRows.map((row) => ({
            label: row.label,
            example: <StateNav label={`Subitem ${row.label}`} item={splitSubItem(row)} />,
          }))}
        />
        <CollapsedStateTable />
        <Heading element="h3" modifiers="h4" className="tedi-sidenav-states__title">
          Side navigation item secondary
        </Heading>
        <SecondaryStateTable title="Default" rows={secondaryItemRows} type={0} />
        <SecondaryStateTable title="Has child items" rows={secondaryItemRows} type={1} />
        <SecondaryStateTable title="Has child items and is separate page" rows={secondarySplitRows} type={2} />
        <ArrowStateTable />
      </DesktopOnly>
      <ToggleStateTable />
    </>
  ),
  // A global, not a parameter: the addon copies a `pseudo` parameter into the globals, which renders
  // the story twice and makes the test runner move on before the next story is done.
  globals: {
    pseudo: {
      hover: [
        '.tedi-sidenav-state--hover [class*="tedi-sidenav__link"]',
        '.tedi-sidenav-state--hover [class*="tedi-collapse__header"]',
        '.tedi-sidenav-state--hover[class*="tedi-sidenav-secondary__link"]',
        '.tedi-sidenav-toggle-state--hover button',
        '.tedi-sidenav-state--link-hover > a[class*="tedi-sidenav__link"]',
        '.tedi-sidenav-state--button-hover > [class*="tedi-sidenav__link-collapse-wrapper"] button[class*="tedi-collapse-button"]',
        '.tedi-sidenav-state--sublink-hover > a[class*="tedi-sidenav__link"]',
        '.tedi-sidenav-state--subbutton-hover > [class*="tedi-sidenav__secondary-toggle"]',
        '.tedi-sidenav-secondary-state--hover [class*="tedi-sidenav-secondary__link"]',
        '.tedi-sidenav-secondary-state--button-hover [class*="tedi-sidenav-secondary__toggle"]',
        '.tedi-sidenav-arrow-state--hover > button',
      ],
      active: [
        '.tedi-sidenav-toggle-state--active button',
        '.tedi-sidenav-state--button-active > [class*="tedi-sidenav__link-collapse-wrapper"] button[class*="tedi-collapse-button"]',
        '.tedi-sidenav-secondary-state--button-active [class*="tedi-sidenav-secondary__toggle"]',
        '.tedi-sidenav-arrow-state--active > button',
      ],
      focusVisible: [
        '.tedi-sidenav-state--link-focus > a[class*="tedi-sidenav__link"]',
        '.tedi-sidenav-state--sublink-focus > a[class*="tedi-sidenav__link"]',
        '.tedi-sidenav-state--subbutton-focus > [class*="tedi-sidenav__secondary-toggle"]',
        '.tedi-sidenav-secondary-state--focus [class*="tedi-sidenav-secondary__link"]',
        '.tedi-sidenav-secondary-state--button-focus [class*="tedi-sidenav-secondary__toggle"]',
        '.tedi-sidenav-arrow-state--focus > button',
        '.tedi-sidenav-state--button-focus > [class*="tedi-sidenav__link-collapse-wrapper"] button[class*="tedi-collapse-button"]',
        // Only the element that takes keyboard focus first: the item's link, or the arrow button
        // of an item that isn't a link (its ring then shows around the whole row).
        '.tedi-sidenav-state--focus > :is(a, button)[class*="tedi-sidenav__link"]',
        '.tedi-sidenav-state--focus > [class*="tedi-sidenav__collapse"] > [class*="tedi-collapse__header--clickable"] button',
        '.tedi-sidenav-state--focus[class*="tedi-sidenav-secondary__link"]',
        '.tedi-sidenav-toggle-state--focus button',
      ],
    },
  },
  parameters: {
    layout: 'padded',
    a11y: {
      config: {
        rules: [
          { id: 'region', enabled: false },
          { id: 'landmark-unique', enabled: false },
        ],
      },
    },
  },
};

const scrolledPageStyles = `
  .tedi-sidenav-scrolled-page__top,
  .tedi-sidenav-scrolled-page__main {
    padding: var(--layout-grid-gutters-24) var(--layout-grid-gutters-16);
  }

  .tedi-sidenav-scrolled-page__main {
    flex: 1;
    min-height: 150dvh;
  }
`;

/**
 * The last item, "Minu seaded", has subitems. Opening it on the collapsed rail keeps the page where
 * it is: the secondary sidenav fills the viewport from the nav's top.
 */
export const SecondarySidenavOnScrolledPage: Story = {
  name: 'Secondary sidenav on a scrolled page',
  render: (args) => (
    <DesktopOnly
      note="The mobile nav has no secondary sidenav. Open this story on a screen at least 992px wide."
      fullscreen
    >
      <style>{scrolledPageStyles}</style>
      <div className="tedi-sidenav-scrolled-page__top">
        <Text>Page content above the nav. Scroll down and open &quot;Minu seaded&quot;.</Text>
      </div>
      <DemoPage>
        <SideNav {...args} />
        <main className="tedi-sidenav-scrolled-page__main">
          <Text>Page content</Text>
        </main>
      </DemoPage>
    </DesktopOnly>
  ),
  args: {
    ariaLabel: 'Peamenüü',
    navItems: exampleBottomItemWithSubItems,
    isCollapsible: true,
    defaultCollapsed: true,
  },
};

/**
 * A side navigation with a header that follows the screen size, as it does on a page. On a wide
 * screen it is the desktop nav. On a small screen it is the mobile menu, opened with
 * `SideNav.Toggle`.
 */
export const ResponsiveHeader: Story = {
  name: 'Responsive header',
  parameters: { controls: { disable: true } },
  render: (args) => <DemoNav {...args} />,
  args: {
    ariaLabel: 'Peamenüü',
    navItems: exampleShortLabelMenuItems,
    isCollapsible: true,
    header: <SideNav.Header logo={headerLogo}>{headerSlot}</SideNav.Header>,
  },
  decorators: [mobileViewportDecorator],
};

/**
 * A side navigation with a footer that follows the screen size, as it does on a page. On a wide
 * screen it is the desktop nav. On a small screen it is the mobile menu, opened with
 * `SideNav.Toggle`.
 */
export const ResponsiveFooter: Story = {
  name: 'Responsive footer',
  parameters: { controls: { disable: true } },
  render: (args) => (
    <>
      <style>{variationStyles}</style>
      <DemoNav {...args} />
    </>
  ),
  args: {
    ariaLabel: 'Peamenüü',
    navItems: exampleShortLabelMenuItems,
    isCollapsible: true,
    header: <SideNav.Header logo={headerLogo} />,
    footer: (
      <SideNav.Footer collapsedItem={footerUserMenuCollapsed}>
        <div className="tedi-sidenav-variation__footer-row">
          {footerUserMenu}
          <Button visualType="neutral" color="inverted" icon="settings">
            Seaded
          </Button>
        </div>
      </SideNav.Footer>
    ),
  },
  decorators: [mobileViewportDecorator],
};

// One real nav for trying `showMobileHeadingIcon` in the mobile menu, with "Tervise ajalugu" as
// the parent to open.
const responsiveMobileHeadingIcon = (navItems: SideNavItemProps[]): Story => ({
  parameters: { controls: { include: ['showMobileHeadingIcon'] } },
  render: (args) => <DemoNav {...args} />,
  args: {
    ariaLabel: 'Peamenüü',
    showMobileHeadingIcon: true,
    navItems: mobileHeadingItems(navItems),
  },
  decorators: [mobileViewportDecorator],
});

/**
 * A side navigation that follows the screen size, for trying `showMobileHeadingIcon` in the mobile
 * menu: open this story on a small screen, as the setting has no effect on the desktop nav. Open
 * "Tervise ajalugu", a group title, to see the icon next to the heading of its view.
 */
export const ResponsiveMobileHeadingIconParentIsAGroupTitle: Story = {
  ...responsiveMobileHeadingIcon(exampleSecondLevelMenuItems),
  name: 'Responsive mobile heading icon: parent is a group title',
};

/**
 * A side navigation that follows the screen size, for trying `showMobileHeadingIcon` in the mobile
 * menu: open this story on a small screen, as the setting has no effect on the desktop nav. Open
 * "Tervise ajalugu", which has its own page, to see the icon on its link at the top of its view.
 */
export const ResponsiveMobileHeadingIconParentHasItsOwnPage: Story = {
  ...responsiveMobileHeadingIcon(exampleSecondLevelMenuItemsLinks),
  name: 'Responsive mobile heading icon: parent has its own page',
};
