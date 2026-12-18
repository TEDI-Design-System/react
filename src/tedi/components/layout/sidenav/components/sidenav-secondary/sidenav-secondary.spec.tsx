import { fireEvent, render, screen, within } from '@testing-library/react';
import { createRef } from 'react';

import { isBreakpointBelow } from '../../../../../helpers';
import { PrintingProvider } from '../../../../../providers/printing-provider/printing-provider';
import { SideNav, SideNavProps } from '../../sidenav';
import { SideNavContext } from '../../sidenav-context';
import { SideNavItemProps } from '../sidenav-item/sidenav-item';
import { SideNavSecondary, SideNavSecondaryItem } from './sidenav-secondary';

jest.mock('../../../../../helpers', () => ({
  ...jest.requireActual('../../../../../helpers'),
  useBreakpoint: jest.fn(() => 'xl'),
  isBreakpointBelow: jest.fn(() => false),
}));

const groupTitleItems: SideNavItemProps[] = [
  { href: '#', children: 'Töölaud', icon: 'dashboard' },
  {
    children: 'Minu tervise ajalugu',
    icon: 'account_circle',
    isDefaultOpen: true,
    subItems: [
      { href: '#', children: 'Eelmised retseptid' },
      {
        children: 'Haiguslugu',
        subItems: [
          { href: '#2026', children: '2026' },
          { href: '#2025', children: '2025' },
        ],
      },
    ],
  },
  { href: '#', children: 'Minu seaded', icon: 'settings', subItems: [{ href: '#', children: 'Profiil' }] },
];

const linkItems: SideNavItemProps[] = groupTitleItems.map((item) =>
  item.subItems
    ? {
        ...item,
        href: '#parent',
        subItems: item.subItems.map((subItem) => (subItem.subItems ? { ...subItem, href: '#haiguslugu' } : subItem)),
      }
    : item
);

const renderNav = (props: Omit<SideNavProps, 'ariaLabel'>) =>
  render(
    <PrintingProvider>
      <SideNav ariaLabel="Menu" {...props} />
    </PrintingProvider>
  );

const panel = () => document.querySelector<HTMLElement>('[data-name="sidenav-secondary"]');

describe('SideNav secondary sidenav', () => {
  it('closes from the trigger that opened it', () => {
    renderNav({ navItems: groupTitleItems });
    const trigger = screen.getByRole('button', { name: 'Haiguslugu' });

    fireEvent.click(trigger);
    expect(panel()).not.toBeNull();

    fireEvent.click(trigger);
    expect(panel()).toBeNull();
  });

  it('is named by its title when the item\u2019s label is not plain text', () => {
    renderNav({
      navItems: [
        {
          children: <span>Ajalugu</span>,
          icon: 'account_circle',
          subItems: [{ href: '#a', children: 'Retseptid' }],
        },
      ],
      isCollapsible: true,
      defaultCollapsed: true,
    });

    fireEvent.click(screen.getByRole('button', { name: /Ajalugu/ }));

    expect(panel()).not.toHaveAttribute('aria-label');
    expect(screen.getByRole('group', { name: 'Ajalugu' })).toBe(panel());
  });

  it('re-measures once per frame while the page scrolls', () => {
    const frames: FrameRequestCallback[] = [];
    const raf = jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => frames.push(callback));
    let navTop = 84;
    jest.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(900);
    jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return (
        this.dataset.name === 'sidenav' ? { top: navTop, right: 240, left: 0, bottom: 800 } : { top: 0, left: 0 }
      ) as DOMRect;
    });
    renderNav({ navItems: groupTitleItems });
    fireEvent.click(screen.getByRole('button', { name: 'Haiguslugu' }));
    expect(panel()).toHaveStyle({ top: '84px' });

    navTop = 20;
    fireEvent.scroll(window);
    fireEvent.scroll(window);
    expect(raf).toHaveBeenCalledTimes(1);
    frames.splice(0).forEach((frame) => frame(0));

    expect(panel()).toHaveStyle({ top: '20px' });
    jest.restoreAllMocks();
  });

  it('leaves keys other than Tab alone', () => {
    renderNav({ navItems: groupTitleItems });
    fireEvent.click(screen.getByRole('button', { name: 'Haiguslugu' }));
    const link = within(panel() as HTMLElement).getAllByRole('link')[0];

    expect(fireEvent.keyDown(link, { key: 'ArrowDown' })).toBe(true);
    expect(panel()).not.toBeNull();
  });

  it('does not report a menu toggle when a desktop link is clicked', () => {
    const onMenuToggle = jest.fn();
    renderNav({ navItems: groupTitleItems, onMenuToggle });

    fireEvent.click(screen.getByRole('link', { name: 'Töölaud' }));

    expect(onMenuToggle).not.toHaveBeenCalled();
  });

  describe('expanded nav', () => {
    it('opens a group title parent’s 3rd level beside the nav from the whole row', () => {
      renderNav({ navItems: groupTitleItems });
      const trigger = screen.getByRole('button', { name: 'Haiguslugu' });

      expect(panel()).toBeNull();
      fireEvent.click(trigger);

      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(panel()).toHaveAttribute('id', trigger.getAttribute('aria-controls'));
      expect(within(panel() as HTMLElement).getByText('Haiguslugu')).toBeInTheDocument();
      expect(within(panel() as HTMLElement).getByRole('link', { name: '2026' })).toHaveFocus();
    });

    it('keeps a link parent a link and opens its 3rd level from a separate toggle', () => {
      renderNav({ navItems: linkItems });

      expect(screen.getByRole('link', { name: 'Haiguslugu' })).toHaveAttribute('href', '#haiguslugu');
      fireEvent.click(screen.getAllByRole('button', { name: 'sidenav.toggleSubmenuChildren' })[1]);

      const links = within(panel() as HTMLElement).getAllByRole('link');
      expect(links.map((link) => link.textContent)).toEqual(['2026', '2025']);
      expect(screen.getByRole('group', { name: 'Haiguslugu' })).toBe(panel());
    });

    it('marks the 2nd-level parent that holds the current page while its secondary sidenav is closed', () => {
      const withCurrent2026 = (items: SideNavItemProps[]) =>
        items.map((item) => ({
          ...item,
          subItems: item.subItems?.map((subItem) =>
            subItem.subItems
              ? {
                  ...subItem,
                  subItems: subItem.subItems.map((page) => ({ ...page, isActive: page.children === '2026' })),
                }
              : subItem
          ),
        }));

      const { unmount } = renderNav({ navItems: withCurrent2026(groupTitleItems) });
      const trigger = screen.getByRole('button', { name: 'Haiguslugu' });
      expect(trigger).toHaveAttribute('aria-current', 'true');
      expect(trigger.closest('li')).toHaveClass('tedi-sidenav__item--current');
      expect(screen.getByRole('link', { name: 'Eelmised retseptid' })).not.toHaveAttribute('aria-current');
      unmount();

      renderNav({ navItems: withCurrent2026(linkItems) });
      const link = screen.getByRole('link', { name: 'Haiguslugu' });
      expect(link).toHaveAttribute('aria-current', 'true');
      expect(link.closest('li')).toHaveClass('tedi-sidenav__item--current');
    });

    it('closes from the closing button and returns focus to the trigger', () => {
      renderNav({ navItems: groupTitleItems });
      const trigger = screen.getByRole('button', { name: 'Haiguslugu' });
      fireEvent.click(trigger);

      fireEvent.click(within(panel() as HTMLElement).getByRole('button', { name: 'close' }));

      expect(panel()).toBeNull();
      expect(trigger).toHaveFocus();
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('collapsed nav', () => {
    it('opens an item’s subitems beside the rail with the item as title', () => {
      renderNav({ navItems: groupTitleItems, isCollapsible: true, defaultCollapsed: true });

      fireEvent.click(screen.getByRole('button', { name: 'Minu tervise ajalugu' }));

      expect(within(panel() as HTMLElement).getByText('Minu tervise ajalugu')).toBeInTheDocument();
      expect(within(panel() as HTMLElement).getByRole('link', { name: 'Eelmised retseptid' })).toBeInTheDocument();
    });

    it('marks the item that holds the current page while its secondary sidenav is closed', () => {
      const items = groupTitleItems.map((item) =>
        item.children === 'Minu seaded'
          ? { ...item, subItems: [{ href: '#', children: 'Profiil', isActive: true }] }
          : item
      );
      renderNav({ navItems: items, isCollapsible: true, defaultCollapsed: true });

      expect(screen.getByRole('button', { name: 'Minu seaded' })).toHaveAttribute('aria-current', 'true');
      expect(screen.getByRole('button', { name: 'Minu tervise ajalugu' })).not.toHaveAttribute('aria-current');
    });

    it('expands a 2nd-level group title inline', () => {
      renderNav({ navItems: groupTitleItems, isCollapsible: true, defaultCollapsed: true });
      fireEvent.click(screen.getByRole('button', { name: 'Minu tervise ajalugu' }));
      const parent = within(panel() as HTMLElement).getByRole('button', { name: 'Haiguslugu' });

      expect(screen.queryByRole('link', { name: '2026' })).toBeNull();
      fireEvent.click(parent);

      expect(parent).toHaveAttribute('aria-expanded', 'true');
      expect(within(panel() as HTMLElement).getByRole('link', { name: '2026' })).toBeInTheDocument();
    });

    it('leads a link item’s panel with its link and expands a link parent from its toggle', () => {
      renderNav({ navItems: linkItems, isCollapsible: true, defaultCollapsed: true });
      fireEvent.click(screen.getByRole('button', { name: 'Minu tervise ajalugu' }));
      const secondary = within(panel() as HTMLElement);

      expect(secondary.getAllByRole('link')[0]).toHaveAttribute('href', '#parent');
      fireEvent.click(secondary.getByRole('button', { name: 'sidenav.toggleSubmenuChildren' }));

      expect(secondary.getByRole('link', { name: '2025' })).toBeInTheDocument();
    });

    it('titles a link item’s panel above its link, named by the title', () => {
      renderNav({ navItems: linkItems, isCollapsible: true, defaultCollapsed: true });
      fireEvent.click(screen.getByRole('button', { name: 'Minu tervise ajalugu' }));
      const secondary = within(panel() as HTMLElement);

      expect(secondary.getByText('Minu tervise ajalugu', { selector: 'span' })).toBeInTheDocument();
      expect(secondary.getAllByRole('link')[0]).toHaveAttribute('href', '#parent');
      expect(screen.getByRole('group', { name: 'Minu tervise ajalugu' })).toBe(panel());
    });

    it('hides the title with subItemsShowTitle false, still naming the panel by it', () => {
      const untitled = groupTitleItems.map((item) => (item.subItems ? { ...item, subItemsShowTitle: false } : item));
      renderNav({ navItems: untitled, isCollapsible: true, defaultCollapsed: true });
      fireEvent.click(screen.getByRole('button', { name: 'Minu tervise ajalugu' }));

      expect(within(panel() as HTMLElement).getByText('Minu tervise ajalugu')).not.toBeVisible();
      expect(screen.getByRole('group', { name: 'Minu tervise ajalugu' })).toBe(panel());
    });

    it('hides a link item\u2019s title too, still naming the panel by it', () => {
      const untitled = linkItems.map((item) => (item.subItems ? { ...item, subItemsShowTitle: false } : item));
      renderNav({ navItems: untitled, isCollapsible: true, defaultCollapsed: true });
      fireEvent.click(screen.getByRole('button', { name: 'Minu tervise ajalugu' }));
      const secondary = within(panel() as HTMLElement);

      expect(secondary.getByText('Minu tervise ajalugu', { selector: 'span' })).not.toBeVisible();
      expect(secondary.getAllByRole('link')[0]).toHaveAttribute('href', '#parent');
      expect(screen.getByRole('group', { name: 'Minu tervise ajalugu' })).toBe(panel());
    });

    it('names a panel with a JSX label and no shown title', () => {
      const items: SideNavItemProps[] = [
        {
          children: <>Ajalugu</>,
          icon: 'account_circle',
          subItemsShowTitle: false,
          subItems: [{ href: '#', children: 'Eelmised retseptid' }],
        },
      ];
      renderNav({ navItems: items, isCollapsible: true, defaultCollapsed: true });
      fireEvent.click(screen.getByRole('button', { name: 'Ajalugu' }));

      expect(screen.getByRole('group', { name: 'Ajalugu' })).toBe(panel());
    });

    it('keeps one secondary sidenav open at a time', () => {
      renderNav({ navItems: groupTitleItems, isCollapsible: true, defaultCollapsed: true });

      fireEvent.click(screen.getByRole('button', { name: 'Minu tervise ajalugu' }));
      fireEvent.click(screen.getByRole('button', { name: 'Minu seaded' }));

      expect(document.querySelectorAll('[data-name="sidenav-secondary"]')).toHaveLength(1);
      expect(within(panel() as HTMLElement).getByRole('link', { name: 'Profiil' })).toBeInTheDocument();
    });
  });

  describe('closing', () => {
    const open = () => {
      renderNav({ navItems: groupTitleItems, isCollapsible: true, defaultCollapsed: true });
      const trigger = screen.getByRole('button', { name: 'Minu tervise ajalugu' });
      fireEvent.click(trigger);
      return trigger;
    };

    it('closes on Escape and returns focus to the trigger', () => {
      const trigger = open();

      fireEvent.keyDown(document, { key: 'Escape' });

      expect(panel()).toBeNull();
      expect(trigger).toHaveFocus();
    });

    it('closes when focus leaves the panel for the page', () => {
      open();
      const outside = document.body.appendChild(document.createElement('button'));

      fireEvent.blur(within(panel() as HTMLElement).getByRole('link', { name: 'Eelmised retseptid' }), {
        relatedTarget: outside,
      });

      expect(panel()).toBeNull();
      outside.remove();
    });

    it('is a group named by its title', () => {
      open();

      expect(screen.getByRole('group', { name: 'Minu tervise ajalugu' })).toBe(panel());
    });

    it('closes on a click outside', () => {
      open();

      fireEvent.click(document.body);

      expect(panel()).toBeNull();
    });

    it('closes when a link in it is followed and returns focus to the trigger', () => {
      const trigger = open();

      fireEvent.click(within(panel() as HTMLElement).getByRole('link', { name: 'Eelmised retseptid' }));

      expect(panel()).toBeNull();
      expect(trigger).toHaveFocus();
    });

    it('goes on to the nav’s next control on Tab from the panel’s last one', () => {
      open();
      const last = within(panel() as HTMLElement).getByRole('button', { name: 'Haiguslugu' });

      fireEvent.keyDown(last, { key: 'Tab' });

      expect(panel()).toBeNull();
      expect(screen.getByRole('button', { name: 'Minu seaded' })).toHaveFocus();
    });

    it('goes on to a form control after the nav’s items', () => {
      renderNav({
        navItems: groupTitleItems.slice(0, 2),
        footer: <input aria-label="Dark mode" type="checkbox" />,
      });
      fireEvent.click(screen.getByRole('button', { name: 'Haiguslugu' }));
      const links = within(panel() as HTMLElement).getAllByRole('link');

      fireEvent.keyDown(links[links.length - 1], { key: 'Tab' });

      expect(screen.getByRole('checkbox', { name: 'Dark mode' })).toHaveFocus();
    });

    it('shows an item’s own group title above its row', () => {
      renderNav({
        navItems: [
          {
            children: 'Ajalugu',
            icon: 'account_circle',
            subItems: [
              { href: '#a', children: 'Retseptid' },
              { href: '#b', children: 'Arved', subHeading: 'Raha' },
            ],
          },
        ],
        isCollapsible: true,
        defaultCollapsed: true,
      });
      fireEvent.click(screen.getByRole('button', { name: 'Ajalugu' }));

      const rows = Array.from((panel() as HTMLElement).querySelectorAll('li')).map((row) => row.textContent);

      expect(rows).toEqual(['Retseptid', 'Raha', 'Arved']);
    });

    it('shows the icon of an item’s own group title', () => {
      renderNav({
        navItems: [
          {
            children: 'Ajalugu',
            icon: 'account_circle',
            subItems: [
              { href: '#a', children: 'Retseptid' },
              { href: '#b', children: 'Arved', subHeading: 'Raha', subHeadingIcon: 'payments' },
            ],
          },
        ],
        isCollapsible: true,
        defaultCollapsed: true,
      });
      fireEvent.click(screen.getByRole('button', { name: 'Ajalugu' }));

      const title = within(panel() as HTMLElement).getByText('Raha');
      expect(title).toHaveClass('tedi-sidenav-secondary__group-title--with-icon');
      expect(title.querySelector('[data-name="icon"]')).toHaveTextContent('payments');
    });

    it('leaves Tab to the browser when the trigger is the nav’s last control', () => {
      renderNav({ navItems: groupTitleItems.slice(0, 2), isCollapsible: true, defaultCollapsed: true });
      fireEvent.click(screen.getByRole('button', { name: 'Minu tervise ajalugu' }));
      const last = within(panel() as HTMLElement).getByRole('button', { name: 'Haiguslugu' });

      expect(fireEvent.keyDown(last, { key: 'Tab' })).toBe(true);
      expect(panel()).not.toBeNull();
    });

    it('goes back to the trigger on Shift+Tab from the panel’s first control', () => {
      const trigger = open();

      fireEvent.keyDown(within(panel() as HTMLElement).getByRole('button', { name: 'close' }), {
        key: 'Tab',
        shiftKey: true,
      });

      expect(panel()).toBeNull();
      expect(trigger).toHaveFocus();
    });

    it('keeps Tab inside the panel between its controls', () => {
      open();

      fireEvent.keyDown(within(panel() as HTMLElement).getByRole('link', { name: 'Eelmised retseptid' }), {
        key: 'Tab',
      });

      expect(panel()).not.toBeNull();
    });

    it('stays closed after the nav switches to its mobile view and back', () => {
      const nav = () => (
        <PrintingProvider>
          <SideNav ariaLabel="Menu" navItems={groupTitleItems} isCollapsible defaultCollapsed />
        </PrintingProvider>
      );
      const { rerender } = render(nav());
      fireEvent.click(screen.getByRole('button', { name: 'Minu tervise ajalugu' }));
      expect(panel()).not.toBeNull();

      (isBreakpointBelow as jest.Mock).mockReturnValue(true);
      rerender(nav());
      (isBreakpointBelow as jest.Mock).mockReturnValue(false);
      rerender(nav());

      expect(panel()).toBeNull();
      expect(screen.getByRole('button', { name: 'sidenav.collapse' })).toBeInTheDocument();
    });

    it('hides the floating collapse toggle while open and closes when the nav is expanded', () => {
      open();

      expect(screen.queryByRole('button', { name: 'sidenav.collapse' })).toBeNull();
      fireEvent.keyDown(document, { key: 'Escape' });
      fireEvent.click(screen.getByRole('button', { name: 'sidenav.collapse' }));

      expect(panel()).toBeNull();
      expect(screen.queryByRole('button', { name: 'Minu tervise ajalugu' })).toBeNull();
    });
  });

  it('is default-sized and undivided by default, styled by the item’s subItemsTextSize and subItemsDivided', () => {
    const item: SideNavItemProps = {
      children: 'Ajalugu',
      icon: 'account_circle',
      subItems: [{ href: '#', children: 'Retseptid', icon: 'receipt_long' }],
    };
    const { unmount } = renderNav({ navItems: [item], isCollapsible: true, defaultCollapsed: true });
    fireEvent.click(screen.getByRole('button', { name: 'Ajalugu' }));

    expect(panel()?.className).not.toMatch(/--small|--divided/);
    expect(within(panel() as HTMLElement).getByRole('link', { name: /Retseptid/ })).not.toHaveTextContent(
      'receipt_long'
    );
    unmount();

    renderNav({
      navItems: [{ ...item, subItemsTextSize: 'small', subItemsDivided: true }],
      isCollapsible: true,
      defaultCollapsed: true,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ajalugu' }));

    expect(panel()?.className).toMatch(/--small/);
    expect(panel()?.className).toMatch(/--divided/);
    expect(screen.getByRole('button', { name: 'Ajalugu' })).not.toHaveAttribute('subitemssize');
  });

  const mockNavRect = (navRect: Partial<DOMRect>) => {
    jest.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(900);
    jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return (this.dataset.name === 'sidenav' ? navRect : { top: 0, left: 0 }) as DOMRect;
    });
  };

  it('opens beside the nav, from the nav top clamped to the viewport, and ends with the nav', () => {
    mockNavRect({ top: -40, right: 96, left: 0, bottom: 800 });
    renderNav({ navItems: groupTitleItems, isCollapsible: true, defaultCollapsed: true });

    fireEvent.click(screen.getByRole('button', { name: 'Minu tervise ajalugu' }));

    expect(panel()).toHaveStyle({ top: '0px', left: '96px', height: '800px' });
    jest.restoreAllMocks();
  });

  it('moves left over the nav when there is no room beside it', () => {
    jest.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(320);
    jest.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(900);
    jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.dataset.name === 'sidenav') return { top: 0, right: 240, left: 0, bottom: 800 } as DOMRect;
      if (this.dataset.name === 'sidenav-secondary') return { width: 240 } as DOMRect;
      return { top: 0, left: 0 } as DOMRect;
    });
    renderNav({ navItems: groupTitleItems });

    fireEvent.click(screen.getByRole('button', { name: 'Haiguslugu' }));

    expect(panel()).toHaveStyle({ left: '80px' });
    jest.restoreAllMocks();
  });

  it('sizes and divides a nested list on the rail from its own item', () => {
    const items: SideNavItemProps[] = [
      {
        children: 'Ajalugu',
        icon: 'account_circle',
        subItems: [
          {
            children: 'Haiguslugu',
            isDefaultOpen: true,
            subItemsTextSize: 'small',
            subItemsDivided: true,
            subItems: [{ href: '#2026', children: '2026' }],
          },
        ],
      },
    ];
    renderNav({ navItems: items, isCollapsible: true, defaultCollapsed: true });
    fireEvent.click(screen.getByRole('button', { name: 'Ajalugu' }));

    const nested = within(panel() as HTMLElement)
      .getByRole('link', { name: '2026' })
      .closest('ul');

    expect(panel()?.className).not.toMatch(/--small|--divided/);
    expect(nested).toHaveClass('tedi-sidenav-secondary__list--small', 'tedi-sidenav-secondary__list--divided');
  });

  it('ends at the viewport bottom when the nav runs past it', () => {
    mockNavRect({ top: 84, right: 96, left: 0, bottom: 1400 });
    renderNav({ navItems: groupTitleItems, isCollapsible: true, defaultCollapsed: true });

    fireEvent.click(screen.getByRole('button', { name: 'Minu tervise ajalugu' }));

    expect(panel()).toHaveStyle({ top: '84px', height: '816px' });
    jest.restoreAllMocks();
  });

  it('lets go of the open id only when it is its own, once it is removed', () => {
    const setOpenSecondaryId = jest.fn();
    const { unmount } = render(
      <SideNavContext.Provider
        value={{
          isCollapsed: false,
          isCollapsible: false,
          isMobile: false,
          toggleCollapse: () => undefined,
          nav: document.body,
          openSecondaryId: null,
          setOpenSecondaryId,
        }}
      >
        <SideNavSecondary id="own" triggerRef={createRef<HTMLButtonElement>()}>
          <li>Row</li>
        </SideNavSecondary>
      </SideNavContext.Provider>
    );

    unmount();

    const release = setOpenSecondaryId.mock.calls[0][0] as (current: string | null) => string | null;
    expect(release('own')).toBeNull();
    expect(release('other')).toBe('other');
  });

  it('survives a scroll frame that runs after it has closed', () => {
    const frames: FrameRequestCallback[] = [];
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => frames.push(callback));

    try {
      renderNav({ navItems: groupTitleItems });
      const trigger = screen.getByRole('button', { name: 'Haiguslugu' });
      fireEvent.click(trigger);
      fireEvent.scroll(window);
      fireEvent.click(trigger);

      expect(frames).toHaveLength(1);
      expect(() => frames.forEach((frame) => frame(0))).not.toThrow();
      expect(panel()).toBeNull();
    } finally {
      jest.restoreAllMocks();
    }
  });

  it('opens where ResizeObserver is missing', () => {
    const original = globalThis.ResizeObserver;
    Object.defineProperty(globalThis, 'ResizeObserver', { value: undefined, configurable: true, writable: true });

    try {
      renderNav({ navItems: groupTitleItems });
      fireEvent.click(screen.getByRole('button', { name: 'Haiguslugu' }));

      expect(panel()).not.toBeNull();
    } finally {
      Object.defineProperty(globalThis, 'ResizeObserver', { value: original, configurable: true, writable: true });
    }
  });

  it('listens on the document when the nav has no root node', () => {
    renderNav({ navItems: groupTitleItems });
    const nav = document.querySelector('[data-name="sidenav"]') as HTMLElement;
    nav.getRootNode = () => undefined as unknown as Node;
    fireEvent.click(screen.getByRole('button', { name: 'Haiguslugu' }));
    expect(panel()).not.toBeNull();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(panel()).toBeNull();
  });

  it('leaves Shift+Tab to the browser away from the panel\u2019s first control', () => {
    renderNav({ navItems: groupTitleItems });
    fireEvent.click(screen.getByRole('button', { name: 'Haiguslugu' }));
    const links = within(panel() as HTMLElement).getAllByRole('link');

    expect(fireEvent.keyDown(links[links.length - 1], { key: 'Tab', shiftKey: true })).toBe(true);
    expect(panel()).not.toBeNull();
  });

  it('skips a control the browser reports as not visible on Tab from the panel\u2019s last one', () => {
    const visible = jest.fn(function (this: HTMLElement) {
      return this.tagName === 'INPUT';
    });
    Object.defineProperty(HTMLElement.prototype, 'checkVisibility', { value: visible, configurable: true });

    try {
      renderNav({
        navItems: groupTitleItems,
        footer: <input aria-label="Dark mode" type="checkbox" />,
      });
      fireEvent.click(screen.getByRole('button', { name: 'Haiguslugu' }));
      const links = within(panel() as HTMLElement).getAllByRole('link');

      fireEvent.keyDown(links[links.length - 1], { key: 'Tab' });

      expect(visible).toHaveBeenCalled();
      expect(screen.getByRole('checkbox', { name: 'Dark mode' })).toHaveFocus();
    } finally {
      delete (HTMLElement.prototype as { checkVisibility?: unknown }).checkVisibility;
    }
  });

  it('shows a group\u2019s title above its rows', () => {
    renderNav({
      navItems: [
        {
          children: 'Ajalugu',
          icon: 'account_circle',
          subItemGroups: [{ subHeading: 'Raha', subItems: [{ href: '#a', children: 'Arved' }] }],
        },
      ],
      isCollapsible: true,
      defaultCollapsed: true,
    });

    fireEvent.click(screen.getByRole('button', { name: /Ajalugu/ }));

    expect(within(panel() as HTMLElement).getByText('Raha')).toHaveAttribute('role', 'presentation');
  });

  describe('without the overlay', () => {
    const overlay = () => document.querySelector('[class*="tedi-sidenav-secondary__overlay"]');
    const open = (showSecondaryOverlay?: boolean) => {
      renderNav({ navItems: groupTitleItems, showSecondaryOverlay });
      const trigger = screen.getByRole('button', { name: 'Haiguslugu' });
      fireEvent.click(trigger);
      return trigger;
    };

    it('dims the page by default', () => {
      open();

      expect(overlay()).not.toBeNull();
    });

    it('leaves the page undimmed and stays open when the page is clicked', () => {
      open(false);
      expect(panel()).not.toBeNull();
      expect(overlay()).toBeNull();

      fireEvent.click(document.body);

      expect(panel()).not.toBeNull();
    });

    it('still closes from its trigger, from another nav control and on Escape', () => {
      const trigger = open(false);
      fireEvent.click(trigger);
      expect(panel()).toBeNull();

      fireEvent.click(trigger);
      fireEvent.click(screen.getByRole('link', { name: 'Töölaud' }));
      expect(panel()).toBeNull();

      fireEvent.click(trigger);
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(panel()).toBeNull();
    });
  });

  describe('SideNavSecondaryItem', () => {
    it('marks an active link as the current page, off the tree by default', () => {
      render(
        <ul>
          <SideNavSecondaryItem item={{ href: '#a', children: 'Arved', isActive: true }} />
        </ul>
      );

      expect(screen.getByRole('link', { name: 'Arved' })).toHaveAttribute('aria-current', 'page');
      expect(screen.getByRole('listitem').className).not.toContain('--tree');
    });

    it('marks an active group title parent as current', () => {
      render(
        <ul>
          <SideNavSecondaryItem
            item={{ children: 'Haiguslugu', isActive: true, subItems: [{ href: '#2026', children: '2026' }] }}
          />
        </ul>
      );

      expect(screen.getByRole('button', { name: /Haiguslugu/ })).toHaveAttribute('aria-current', 'true');
    });
  });
});
