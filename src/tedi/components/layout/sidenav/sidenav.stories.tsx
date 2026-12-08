import { Decorator, Meta, StoryFn, StoryObj } from '@storybook/react-vite';
import { Fragment, ReactNode, useState } from 'react';

import {
  getPrimaryComponentProps,
  getSubcomponentProps,
  subcomponentArgTypes,
} from '../../../../../.storybook/subcomponent-controls';
import { isBreakpointBelow, useBreakpoint } from '../../../helpers';
import { Heading } from '../../base/typography/heading/heading';
import { Text } from '../../base/typography/text/text';
import Button from '../../buttons/button/button';
import Toggle from '../../form/toggle/toggle';
import Separator from '../../misc/separator/separator';
import { Tag } from '../../tags/tag/tag';
import { HideAt } from '../hide-at/hide-at';
import { SideNavFooterCollapsedItemProps, SideNavFooterProps } from './components/sidenav-footer/sidenav-footer';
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
import { SideNav, SideNavItemSize } from './sidenav';

/**
 * <a href="https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-READY-2.8.9--work-in-progress-?node-id=6367-171750&m=dev" target="_BLANK">Figma ↗</a><br/>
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
      url: 'https://www.figma.com/design/jWiRIXhHRxwVdMSimKX2FF/TEDI-READY-2.8.9--work-in-progress-?node-id=6367-171750&m=dev',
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

const stateProps = (state: StateName): Partial<SideNavItemProps> => ({
  isActive: state === 'Selected',
  className: `tedi-sidenav-state--${state.toLowerCase()}`,
});

const stateSubItems: SideNavItemProps[] = [{ href: '#', children: 'Eelmised retseptid' }];

// `isDefaultOpen: false` keeps a selected parent closed here; it would open for the current page.
const stateItems = (state: StateName): SideNavItemProps[] => [
  { href: '#', icon: 'event', children: 'Vastuvõtud ja saatekirjad', ...stateProps(state) },
  {
    icon: 'event',
    children: 'Minu tervise ajalugu',
    subItems: stateSubItems,
    isDefaultOpen: false,
    ...stateProps(state),
  },
  {
    href: '#',
    icon: 'event',
    children: 'Minu tervise ajalugu',
    subItems: stateSubItems,
    isDefaultOpen: false,
    ...stateProps(state),
  },
];

const stateSubItem = (state: StateName, target: number): SideNavItemProps => ({
  icon: 'account_circle',
  children: 'Minu tervise ajalugu',
  isDefaultOpen: true,
  subItems: [
    { href: '#', children: 'Eelmised retseptid', ...(target === 0 && stateProps(state)) },
    { children: 'Haiguslugu', subItems: [{ href: '#', children: '2026' }], ...(target === 1 && stateProps(state)) },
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
    font-size: var(--body-small-regular-size);
    color: var(--general-text-secondary);
    border-bottom-width: var(--tedi-borders-02);
  }

  .tedi-sidenav-states__state {
    display: flex;
    align-items: center;
  }

  .tedi-sidenav-states__examples {
    display: flex;
    flex-direction: column;
    gap: var(--layout-grid-gutters-16);
    align-items: flex-start;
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
}: {
  label: string;
  item: SideNavItemProps;
  collapsed?: boolean;
}) => <SideNav ariaLabel={label} navItems={[item]} divided={false} isCollapsible={false} isCollapsed={collapsed} />;

const StateTable = ({
  title,
  examples,
  states = stateNames,
}: {
  title: string;
  examples: (state: StateName) => ReactNode;
  states?: readonly StateName[];
}) => (
  <>
    <Heading element="h3" modifiers="h5" className="tedi-sidenav-states__title">
      {title}
    </Heading>
    <div className="tedi-sidenav-states">
      <div className="tedi-sidenav-states__head">State</div>
      <div className="tedi-sidenav-states__head">Component</div>
      {states.map((state) => (
        <Fragment key={state}>
          <div className="tedi-sidenav-states__state">
            <Tag color="secondary">{state}</Tag>
          </div>
          <div className="tedi-sidenav-states__examples">{examples(state)}</div>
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
    font-size: var(--body-small-regular-size);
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

  /* The examples crop the nav to a set height and scroll its list inside. */
  .tedi-sidenav-variation {
    width: fit-content;
    height: 640px;
  }

  .tedi-sidenav-variation--auto {
    height: auto;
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
  note = 'These are the desktop nav’s properties. Open this story on a screen at least 992px wide.',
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
  size,
  footerCollapsedItem,
  navItems = exampleHeaderFooterMenuItems,
  divided,
  showCollapsedLabels,
  height,
}: {
  label: string;
  /** `auto` lets the nav take its own height, in place of the fixed 640px. */
  height?: 'auto';
  navItems?: SideNavItemProps[];
  divided?: boolean;
  showCollapsedLabels?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  footerCollapsedItem?: ReactNode;
  collapsible?: boolean;
  /** Start collapsed (needs `collapsible`) */
  collapsed?: boolean;
  size?: SideNavItemSize;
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
          showCollapsedLabels={showCollapsedLabels}
          sideNavItemSize={size}
          header={header !== undefined && <SideNav.Header logo={headerLogo}>{header}</SideNav.Header>}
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
    showFooter: {
      description:
        'Story only: render a `SideNav.Footer`; the `SideNav.Footer` and `SideNav.FooterCollapsedItem` controls apply to it.',
      control: 'boolean',
      table: { category: 'story-only', type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
    },
    ...subcomponentArgTypes(SideNav.Footer, { category: 'SideNav.Footer', prefix: 'footer', include: ['sticky'] }),
    ...subcomponentArgTypes(SideNav.FooterCollapsedItem, {
      category: 'SideNav.FooterCollapsedItem',
      prefix: 'footerCollapsed',
      include: ['icon', 'caret'],
    }),
  },
  render: (args) => {
    const { showFooter, ...props } = getPrimaryComponentProps<DemoNavProps & { showFooter?: boolean }>(args);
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

    return <DemoNav {...props} footer={footer} />;
  },
  args: {
    navItems: exampleNavItems,
    ariaLabel: 'Peamenüü',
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
        story: 'The 2nd-level parents are group titles; the whole row expands their subitems.',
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
          'The 2nd-level parents have their own page. On desktop they stay links and a separate button expands their subitems; on mobile the whole row drills into its own view, led by the parent link.',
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
          'The 3rd level\'s parent ("Minu tervise ajalugu" → "Haiguslugu") is a group title; it decides how the 3rd level opens. On desktop the whole row opens it in a secondary sidenav beside the nav.',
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
          'The 3rd level\'s parent ("Minu tervise ajalugu" → "Haiguslugu") has its own page; it decides how the 3rd level opens. On desktop it stays a link and a separate › button opens the 3rd level in a secondary sidenav without a title.',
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
 * Item height comes from the `sideNavItemSize` prop: `default` (large), `medium` or `small`.
 */
export const ItemHeight: Story = {
  parameters: { layout: 'padded' },
  name: 'Item height',
  render: () => (
    <DesktopOnly>
      <Variations>
        <VariationNav label="Large" size="default" />
        <VariationNav label="Medium" size="medium" />
        <VariationNav label="Small" size="small" divided={false} />
      </Variations>
    </DesktopOnly>
  ),
};

/**
 * An `isCollapsible` nav collapses to a rail of icons with labels. A label that doesn't fit is
 * truncated, and the full label shows in the hover tooltip. `collapsedLabel` gives an item a
 * shorter label for the rail. With `showCollapsedLabels={false}` the rail shows icons only.
 */
export const Collapsed: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <DesktopOnly>
      <Variations>
        <VariationNav
          label="False"
          height="auto"
          footer={<div>{footerUserMenu}</div>}
          footerCollapsedItem={footerUserMenuCollapsed}
          collapsible
        />
        <VariationNav
          label="True"
          height="auto"
          footer={<div>{footerUserMenu}</div>}
          footerCollapsedItem={footerUserMenuCollapsed}
          collapsible
          collapsed
        />
        <VariationNav
          label="With collapsedLabel"
          height="auto"
          navItems={exampleShortLabelMenuItems}
          footer={<div>{footerUserMenu}</div>}
          footerCollapsedItem={footerUserMenuCollapsed}
          collapsible
          collapsed
        />
        <VariationNav
          label="Without labels"
          height="auto"
          footer={<div>{footerUserMenu}</div>}
          footerCollapsedItem={footerUserMenuCollapsed}
          collapsible
          collapsed
          showCollapsedLabels={false}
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
 * The parents have their own page. The secondary sidenav leads with the item's link, and
 * "Haiguslugu" stays a link with a separate toggle for its children.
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

/**
 * `header` takes a `SideNav.Header`: an optional logo, the collapse toggle when the nav is
 * collapsible, and your own content below them (e.g. a role or organisation switch). While
 * collapsed, the header is hidden and the floating collapse button expands the nav again.
 */
export const Header: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <DesktopOnly>
      <Variations>
        <VariationNav
          label="Logo"
          header={null}
          footer={<div>{footerUserMenu}</div>}
          footerCollapsedItem={footerUserMenuCollapsed}
          collapsible
        />
        <VariationNav
          label="Logo and slot"
          header={headerSlot}
          footer={<div>{footerUserMenu}</div>}
          footerCollapsedItem={footerUserMenuCollapsed}
          collapsible
        />
      </Variations>
    </DesktopOnly>
  ),
};

/**
 * `footer` takes a `SideNav.Footer`, pinned below the menu. While collapsed, it shows only its
 * `collapsedItem`, or is hidden without one. Collapse an example to see its rail item.
 */
export const Footer: Story = {
  parameters: { layout: 'padded' },
  render: () => (
    <DesktopOnly>
      <Variations perRow={3}>
        <VariationNav
          label="Log in"
          navItems={exampleLogInMenuItems}
          header={null}
          collapsible
          footerCollapsedItem={<SideNav.FooterCollapsedItem icon="login">Sisene</SideNav.FooterCollapsedItem>}
          footer={
            <div>
              <Button visualType="neutral" color="inverted" iconLeft="login">
                Logi sisse
              </Button>
            </div>
          }
        />
        <VariationNav
          label="User menu"
          header={null}
          footer={<div>{footerUserMenu}</div>}
          footerCollapsedItem={footerUserMenuCollapsed}
          collapsible
        />
        <VariationNav
          label="Dark mode"
          header={null}
          collapsible
          footerCollapsedItem={footerUserMenuCollapsed}
          footer={
            <>
              <div>{footerUserMenu}</div>
              <Separator />
              <Toggle id="sidenav-dark-mode" label="Tume režiim" labelPosition="left" />
            </>
          }
        />
        <VariationNav
          label="User and settings"
          header={null}
          collapsible
          footerCollapsedItem={footerUserMenuCollapsed}
          footer={
            <div className="tedi-sidenav-variation__footer-row">
              {footerUserMenu}
              <Button visualType="neutral" color="inverted" icon="settings">
                Seaded
              </Button>
            </div>
          }
        />
        <VariationNav
          label="Settings"
          header={null}
          collapsible
          footerCollapsedItem={
            <SideNav.FooterCollapsedItem icon="settings" caret aria-label="Seaded">
              Seaded
            </SideNav.FooterCollapsedItem>
          }
          footer={
            <div className="tedi-sidenav-variation__footer-row">
              <Button visualType="neutral" color="inverted" iconRight="expand_more">
                Seaded
              </Button>
              <Button visualType="neutral" color="inverted" icon="logout">
                Logi välja
              </Button>
            </div>
          }
        />
        <VariationNav
          label="Slot"
          navItems={exampleSlotMenuItems}
          size="small"
          divided={false}
          header={null}
          collapsible
          footerCollapsedItem={
            <SideNav.FooterCollapsedItem icon="settings" caret aria-label="Admin">
              Admin
            </SideNav.FooterCollapsedItem>
          }
          footer={
            <div className="tedi-sidenav-variation__footer-column">
              <SideNav.FooterTitle>Admin</SideNav.FooterTitle>
              <Button visualType="neutral" color="inverted" iconLeft="settings">
                Seaded
              </Button>
              <Button visualType="neutral" color="inverted" iconLeft="account_circle">
                Minu andmed
              </Button>
            </div>
          }
        />
      </Variations>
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
      <Variations>
        <VariationNav label="Default" navItems={exampleGroupTitle} divided={false} size="small" height="auto" />
        <VariationNav
          label="Collapsed"
          navItems={exampleGroupTitle}
          divided={false}
          size="small"
          height="auto"
          collapsible
          collapsed
        />
        <VariationNav
          label="Info button"
          navItems={exampleGroupTitleInfoButton}
          divided={false}
          size="small"
          height="auto"
        />
        <VariationNav label="Icon" navItems={exampleGroupTitleIcon} divided={false} size="small" height="auto" />
      </Variations>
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
          size="small"
          height="auto"
          collapsible
        />
        {/* The collapsed rail has dividers and the expanded nav none. */}
        <VariationNav label="Collapsed" navItems={exampleHasGroups} size="small" height="auto" collapsible collapsed />
      </Variations>
    </DesktopOnly>
  ),
};

const mobileHeadingItems: SideNavItemProps[] = [
  exampleSecondLevelMenuItems[0],
  {
    href: '#',
    children: 'Minu andmed',
    icon: 'person',
    subItems: [
      { href: '#', children: 'Seadistused' },
      { href: '#', children: 'Esindusõigused' },
      { href: '#', children: 'Teavitused' },
    ],
  },
  exampleSecondLevelMenuItems[3],
  exampleSecondLevelMenuItems[4],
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
`;

/**
 * In the mobile menu an item's sub-items open in a view of their own, headed by the item's name.
 * `showMobileHeadingIcon` adds the item's icon to that heading, or to the item's link when it has
 * its own page and leads the view. The mobile menus are laid out in place, side by side: open
 * "Minu andmed" (its own page) and "Minu tervise ajalugu" (a group title) on each to compare.
 */
export const MobileHeadingIcon: Story = {
  parameters: { layout: 'padded' },
  name: 'Mobile heading icon',
  render: () => (
    <DesktopOnly note="These examples are shown side by side. Open this story on a screen at least 992px wide.">
      <Variations>
        <style>{mobileDemoStyles}</style>
        {[false, true].map((showIcon) => (
          <div className="tedi-sidenav-variations__cell" key={String(showIcon)}>
            <div className="tedi-sidenav-variations__label">{showIcon ? 'True' : 'False'}</div>
            <div className="tedi-sidenav-variations__body">
              {/* `SideNav` switches to this menu on small screens and passes `showMobileHeadingIcon` on to it. */}
              <div className="tedi-sidenav-mobile-demo">
                <SideNav.Mobile
                  ariaLabel={showIcon ? 'True' : 'False'}
                  navItems={mobileHeadingItems}
                  isOpen
                  onClose={() => undefined}
                  showOverlay={false}
                  showHeadingIcon={showIcon}
                />
              </div>
            </div>
          </div>
        ))}
      </Variations>
    </DesktopOnly>
  ),
};

/**
 * Text size of the items in a secondary sidenav comes from the parent item's `subItemsSize`:
 * `default` (16px) or `small` (14px). Open "Minu tervise ajalugu" on each rail to compare.
 * The mobile nav has no secondary sidenav, so the story needs a screen at least 992px wide.
 */
export const SecondaryItemSize: Story = {
  parameters: { layout: 'padded' },
  name: 'Secondary item size',
  render: () => (
    <DesktopOnly note="The mobile nav has no secondary sidenav. Open this story on a screen at least 992px wide.">
      <Variations>
        <VariationNav label="Default" height="auto" navItems={exampleThirdLevelMenuItems} collapsible collapsed />
        <VariationNav label="Small" height="auto" navItems={exampleThirdLevelMenuItemsSmall} collapsible collapsed />
      </Variations>
    </DesktopOnly>
  ),
};

/**
 * The states of the nav's parts: a first-level item, a subitem, an
 * item on the collapsed rail, a secondary sidenav item and the mobile toggle. Hover, active and focus are forced here; try them on the Default story.
 */
export const ItemStates: Story = {
  name: 'States',
  render: () => (
    <>
      <style>{stateStyles}</style>
      <DesktopOnly note="The item states are shown on the desktop nav. Open this story on a screen at least 992px wide to see them.">
        <StateTable
          title="Side navigation item"
          examples={(state) =>
            stateItems(state).map((item, index) => <StateNav key={index} label={`${state} ${index + 1}`} item={item} />)
          }
        />
        <StateTable
          title="Subitem"
          examples={(state) =>
            (state === 'Default' ? [0] : [0, 1]).map((target) => (
              <StateNav key={target} label={`Subitem ${state} ${target + 1}`} item={stateSubItem(state, target)} />
            ))
          }
        />
        <StateTable
          title="Collapsed item"
          examples={(state) => <StateNav label={`Collapsed ${state}`} item={stateItems(state)[0]} collapsed />}
        />
        {/* A row of the secondary sidenav, in a stand-in for its panel (which is fixed beside the nav). */}
        <StateTable
          title="Side navigation item secondary"
          examples={(state) => (
            <div className={`${secondaryStyles['tedi-sidenav-secondary']} tedi-sidenav-states__secondary`}>
              <ul className={secondaryStyles['tedi-sidenav-secondary__list']}>
                <SideNavSecondaryItem item={{ href: '#', children: 'Eelmised retseptid', ...stateProps(state) }} />
              </ul>
            </div>
          )}
        />
      </DesktopOnly>
      <StateTable
        title="Side navigation toggle"
        states={['Default', 'Hover', 'Active', 'Focus', 'Selected']}
        examples={(state) => (
          <div className={`tedi-sidenav-toggle-state--${state.toLowerCase()}`}>
            <SideNav.Toggle menuOpen={state === 'Selected'} toggleMenu={() => undefined} />
          </div>
        )}
      />
    </>
  ),
  parameters: {
    layout: 'padded',
    pseudo: {
      hover: [
        '.tedi-sidenav-state--hover [class*="tedi-sidenav__link"]',
        '.tedi-sidenav-state--hover [class*="tedi-collapse__header"]',
        '.tedi-sidenav-state--hover[class*="tedi-sidenav-secondary__link"]',
        '.tedi-sidenav-toggle-state--hover button',
      ],
      active: '.tedi-sidenav-toggle-state--active button',
      focusVisible: [
        // Only the element that takes keyboard focus first: the item's link, or the arrow button
        // of an item that isn't a link (its ring then shows around the whole row).
        '.tedi-sidenav-state--focus > :is(a, button)[class*="tedi-sidenav__link"]',
        '.tedi-sidenav-state--focus > [class*="tedi-sidenav__collapse"] > [class*="tedi-collapse__header--clickable"] button',
        '.tedi-sidenav-state--focus[class*="tedi-sidenav-secondary__link"]',
        '.tedi-sidenav-toggle-state--focus button',
      ],
    },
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
