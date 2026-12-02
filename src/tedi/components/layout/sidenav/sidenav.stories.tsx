import { Decorator, Meta, StoryFn, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Text } from '../../base/typography/text/text';
import { Col, Row } from '../grid';
import { Header } from '../header';
import { HideAt } from '../hide-at/hide-at';
import { SideNavItem } from './components/sidenav-item/sidenav-item';
import {
  exampleDefaultOpen,
  exampleNavCollapsibleItems,
  exampleNavCollapsibleItemsWithLinks,
  exampleNavItems,
  exampleThirdLevelMenuItems,
  exampleThirdLevelMenuItemsLinks,
  exampleThirdLevelMenuItemsLinksWithSubTitles,
  exampleWithGroupTitle,
} from './examples';
import { SideNav } from './sidenav';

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

/**
 * Wraps a story in a fixed-height box that establishes a containing block (via `transform`) for
 * SideNav's `position: fixed` mobile overlay. On the Docs page — where every story shares one scroll
 * container — this scopes the overlay to its own story so it opens under the right header instead of
 * drifting; in Canvas it just frames the story at a realistic viewport height.
 */
const mobileViewportDecorator: Decorator = (Story) => (
  <div style={{ height: 1024, position: 'relative', overflow: 'hidden', transform: 'translateZ(0)' }}>
    <Story />
  </div>
);

const Template: StoryFn<typeof SideNav> = (args, { viewMode }) => {
  const [isOpen, setIsOpen] = useState(viewMode !== 'docs');

  return (
    <>
      <HideAt lg>
        <Header toggle={<SideNav.Toggle menuOpen={isOpen} toggleMenu={() => setIsOpen(!isOpen)} />}>
          <Header.Logo logo={<img src="header-logo.svg" alt="Logo" />} />
        </Header>
      </HideAt>
      <SideNav {...args} isMobileOpen={isOpen} onMenuToggle={setIsOpen} />
    </>
  );
};

export const Default: Story = {
  render: Template,
  args: {
    navItems: exampleNavItems,
    ariaLabel: 'Main',
  },
  decorators: [mobileViewportDecorator],
};

const stateArray = ['Default', 'Hover', 'Focus', 'Active'];

interface TemplateStateProps extends React.ComponentProps<typeof SideNavItem> {
  states: typeof stateArray;
}

const TemplateWithStates: StoryFn<TemplateStateProps> = (args) => {
  const { states, ...sideNavItemProps } = args;

  return (
    <>
      {states.map((state, index) => (
        <Row key={index} className="padding-14-16">
          <Col width={3} className="flex align-items-center">
            <Text modifiers="bold">{state}</Text>
          </Col>
          <Col className="flex align-items-center">
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, width: '240px' }}>
              <SideNavItem
                {...sideNavItemProps}
                isActive={state === 'Active'}
                className={state === 'Focus' ? 'focus-visible' : ''}
                id={state}
              />
            </ul>
          </Col>
        </Row>
      ))}

      <Row className="padding-14-16">
        <Col width={3} className="flex align-items-center">
          <Text modifiers="bold">With Subitems</Text>
        </Col>
        <Col className="flex align-items-center">
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, width: '240px' }}>
            <SideNavItem
              {...sideNavItemProps}
              isDefaultOpen
              subItems={[{ children: 'Alamüksus 1' }, { children: 'Alamüksus 2', isActive: true }]}
            >
              Vanemüksus
            </SideNavItem>
          </ul>
        </Col>
      </Row>
      <Row className="padding-14-16">
        <Col width={3} className="flex align-items-center">
          <Text modifiers="bold">Parent is link with subitems</Text>
        </Col>
        <Col className="flex align-items-center">
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, width: '240px' }}>
            <SideNavItem
              href="#"
              isDefaultOpen
              subItems={[{ children: 'Alamüksus 1' }, { children: 'Alamüksus 2', isActive: true }]}
            >
              Vanemüksus
            </SideNavItem>
          </ul>
        </Col>
      </Row>
      <Row className="padding-14-16">
        <Col width={3} className="flex align-items-center">
          <Text modifiers="bold">Sub item is parent</Text>
        </Col>
        <Col className="flex align-items-center">
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, width: '240px' }}>
            <SideNavItem
              isDefaultOpen
              subItems={[
                { children: 'Teine tase' },
                { children: 'Teine tase' },
                { children: 'Teise taseme vanem', isActive: true, subItems: [{ children: 'Kolmas tase' }] },
              ]}
            >
              Esimene tase
            </SideNavItem>
          </ul>
        </Col>
      </Row>
    </>
  );
};

export const SidenavItemStates: StoryObj<TemplateStateProps> = {
  render: TemplateWithStates,
  args: {
    states: stateArray,
    children: 'Tekst',
    icon: 'dashboard',
  },
  parameters: {
    layout: 'padded',
    pseudo: {
      hover: '#Hover',
      focusVisible: '#Focus',
      active: '#Active',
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

export const SecondLevelMenuItems: Story = {
  render: Template,
  args: {
    navItems: exampleNavCollapsibleItems,
    ariaLabel: 'Main',
  },
  decorators: [mobileViewportDecorator],
};

export const SecondLevelMenuItemsParentsAreLinks: Story = {
  render: Template,
  args: {
    navItems: exampleNavCollapsibleItemsWithLinks,
    ariaLabel: 'Main',
  },
  decorators: [mobileViewportDecorator],
};

export const ThirdLevelMenuItems: Story = {
  render: Template,
  args: {
    navItems: exampleThirdLevelMenuItems,
    ariaLabel: 'Main',
  },
  decorators: [mobileViewportDecorator],
};

export const ThirdLevelMenuItemsParentsAreLinks: Story = {
  render: Template,
  args: {
    navItems: exampleThirdLevelMenuItemsLinks,
    ariaLabel: 'Main',
  },
  decorators: [mobileViewportDecorator],
};

export const CollapsibleToggle: StoryFn<typeof SideNav> = (_args, { viewMode }) => {
  const [isOpen, setIsOpen] = useState(viewMode !== 'docs');

  return (
    <>
      <HideAt lg>
        <Header toggle={<SideNav.Toggle menuOpen={isOpen} toggleMenu={() => setIsOpen(!isOpen)} />}>
          <Header.Logo logo={<img src="header-logo.svg" alt="Logo" />} />
        </Header>
      </HideAt>
      <SideNav
        ariaLabel="Main"
        navItems={exampleThirdLevelMenuItems}
        isCollapsed={true}
        isMobileOpen={isOpen}
        onMenuToggle={setIsOpen}
      />
    </>
  );
};
CollapsibleToggle.decorators = [mobileViewportDecorator];

/**
 * Works only for desktop
 */
export const DefaultOpen: Story = {
  render: Template,
  args: {
    navItems: exampleDefaultOpen,
    ariaLabel: 'Main',
    isMobileOpen: true,
  },
  decorators: [mobileViewportDecorator],
};

export const MediumSideNavItems: Story = {
  render: Template,
  args: {
    navItems: exampleThirdLevelMenuItems,
    ariaLabel: 'Main',
    sideNavItemSize: 'medium',
  },
  decorators: [mobileViewportDecorator],
};

export const SmallSideNavItems: Story = {
  render: Template,
  args: {
    navItems: exampleThirdLevelMenuItems,
    ariaLabel: 'Main',
    sideNavItemSize: 'small',
  },
  decorators: [mobileViewportDecorator],
};

export const SubTitles: Story = {
  render: Template,
  args: {
    navItems: exampleThirdLevelMenuItemsLinksWithSubTitles,
  },
  decorators: [mobileViewportDecorator],
};

/**
 * A `subHeading` on a top-level item starts a new group with that title (e.g. "Tervis",
 * "Üldine"). When the sidenav is collapsed (`isCollapsed`) each group title is replaced by a
 * divider line — see the `CollapsibleToggle` story for the collapsed rail.
 */
export const WithGroupTitle: Story = {
  render: Template,
  args: {
    navItems: exampleWithGroupTitle,
    ariaLabel: 'Menu title',
    showDividers: false,
    sideNavItemSize: 'medium',
  },
  decorators: [
    (Story) => (
      <div style={{ height: '1024px' }}>
        <Story />
      </div>
    ),
  ],
};
