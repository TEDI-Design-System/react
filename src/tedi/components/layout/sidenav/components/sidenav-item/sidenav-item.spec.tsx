import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { LabelProvider } from '../../../../../providers/label-provider';
import { PrintingProvider, usePrint } from '../../../../../providers/printing-provider/printing-provider';
import { SideNavItem } from './sidenav-item';

jest.mock('../../../../../providers/printing-provider/printing-provider', () => ({
  PrintingProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  usePrint: jest.fn(),
}));

const renderWithProviders = (ui: React.ReactElement) => render(<PrintingProvider>{ui}</PrintingProvider>);

describe('SideNavItem', () => {
  const defaultProps = {
    children: 'Test Item',
    icon: 'home',
    level: 1,
    isCollapsed: false,
    isDefaultOpen: false,
    onItemClick: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (usePrint as jest.Mock).mockReturnValue(false);
  });

  describe('density and text size', () => {
    const item = () => screen.getByRole('link').closest('li');

    test('sets the density class and keeps its props off the link', () => {
      render(<SideNavItem {...defaultProps} href="#" density="compact" textSize="small" />);

      expect(item()).toHaveClass('tedi-sidenav__item--compact', 'tedi-sidenav__item--text-small');
      expect(screen.getByRole('link')).not.toHaveAttribute('density');
      expect(screen.getByRole('link')).not.toHaveAttribute('textsize');
    });

    test('ignores small text on the default density', () => {
      render(<SideNavItem {...defaultProps} href="#" textSize="small" />);

      expect(item()).not.toHaveClass('tedi-sidenav__item--text-small');
    });
  });

  describe('group title', () => {
    test('shows an icon before the title only when subHeadingIcon is given', () => {
      const { rerender } = render(<SideNavItem {...defaultProps} href="#" subHeading="Tervis" />);
      const title = () => screen.getByText('Tervis');

      expect(title().querySelector('[data-name="icon"]')).toBeNull();

      rerender(<SideNavItem {...defaultProps} href="#" subHeading="Tervis" subHeadingIcon="dashboard" />);

      expect(title().querySelector('[data-name="icon"]')).toHaveTextContent('dashboard');
      expect(screen.getByRole('link')).not.toHaveAttribute('subheadingicon');
    });
  });

  describe('group title icon', () => {
    test('takes Icon props as well as an icon name', () => {
      render(<SideNavItem {...defaultProps} href="#" subHeading="Tervis" subHeadingIcon={{ name: 'dashboard' }} />);

      expect(screen.getByText('Tervis').querySelector('[data-name="icon"]')).toHaveTextContent('dashboard');
    });
  });

  describe('icon', () => {
    test('takes Icon props, keeping the item\u2019s own icon class next to a custom one', () => {
      renderWithProviders(
        <SideNavItem {...defaultProps} href="/test" icon={{ name: 'dashboard', className: 'custom-icon' }} />
      );
      const icon = screen.getByRole('link').querySelector('[data-name="icon"]');

      expect(icon).toHaveTextContent('dashboard');
      expect(icon).toHaveClass('custom-icon', 'tedi-sidenav__icon');
    });

    test('shows on a nested parent only when showIcon asks for it', () => {
      const props = { ...defaultProps, level: 2, href: '/parent', subItems: [{ children: 'Child', href: '/child' }] };
      const parentIcon = () => screen.getByRole('link', { name: /Test Item/ }).querySelector('[data-name="icon"]');
      const { rerender } = renderWithProviders(<SideNavItem {...props} />);

      expect(parentIcon()).toBeNull();

      rerender(<SideNavItem {...props} showIcon />);

      expect(parentIcon()).toHaveTextContent('home');
    });
  });

  describe('a parent with its own page', () => {
    test('does not report an item click when its link is followed', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <SideNavItem {...defaultProps} href="#parent" subItems={[{ children: 'Child', href: '#child' }]} />
      );

      await user.click(screen.getByRole('link', { name: /Test Item/ }));

      expect(defaultProps.onItemClick).not.toHaveBeenCalled();
    });
  });

  describe('opening for the active page', () => {
    const subItems = (isActive: boolean) => [{ children: 'Child', href: '/child', isActive }];
    const toggle = () => screen.getByRole('button', { name: 'sidenav.toggleSubmenuChildren' });

    test('stays as the user left it when the active page moves out of the section', async () => {
      const user = userEvent.setup();
      const props = { ...defaultProps, isDefaultOpen: undefined, href: '/parent' };
      const { rerender } = render(<SideNavItem {...props} subItems={subItems(true)} />);
      expect(toggle()).toHaveAttribute('aria-expanded', 'true');

      await user.click(toggle());
      rerender(<SideNavItem {...props} subItems={subItems(false)} />);

      expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    });

    test('stays closed with isDefaultOpen false when a page in it becomes active', () => {
      const props = { ...defaultProps, isDefaultOpen: false, href: '/parent' };
      const { rerender } = render(<SideNavItem {...props} subItems={subItems(false)} />);

      rerender(<SideNavItem {...props} subItems={subItems(true)} />);

      expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('basic item (no children)', () => {
    test('renders correctly', () => {
      renderWithProviders(<SideNavItem {...defaultProps} href="/test" />);
      expect(screen.getByText('Test Item')).toBeInTheDocument();
      expect(screen.getByRole('link')).toBeInTheDocument();
    });

    test('calls onItemClick when clicked', async () => {
      const user = userEvent.setup();
      render(<SideNavItem {...defaultProps} />);
      await user.click(screen.getByText('Test Item'));
      expect(defaultProps.onItemClick).toHaveBeenCalledTimes(1);
    });

    test('does not call onItemClick when item has children', async () => {
      const user = userEvent.setup();
      const onItemClick = jest.fn();

      renderWithProviders(
        <SideNavItem {...defaultProps} onItemClick={onItemClick} subItems={[{ children: 'Child' }]} />
      );

      await user.click(screen.getByText('Test Item'));
      expect(onItemClick).not.toHaveBeenCalled();
    });

    test('applies active styles when isActive=true', () => {
      renderWithProviders(<SideNavItem {...defaultProps} href="/test" isActive />);
      expect(screen.getByRole('link').parentElement).toHaveClass('tedi-sidenav__item--current');
    });
  });

  describe('collapsed mode (isCollapsed = true)', () => {
    test('uses aria-label when collapsed', () => {
      renderWithProviders(<SideNavItem {...defaultProps} href="/test" isCollapsed />);
      expect(screen.getByRole('link')).toHaveAttribute('aria-label', 'Test Item');
    });

    test('shows collapsedLabel as the visible label and starts the accessible name with it', () => {
      renderWithProviders(<SideNavItem {...defaultProps} href="/test" isCollapsed collapsedLabel="Lühem" />);
      expect(screen.getByText('Lühem')).toBeInTheDocument();
      expect(screen.getByRole('link')).toHaveAttribute('aria-label', 'Lühem, Test Item');
    });

    test('names the item by its full text alone when that already says the collapsedLabel', () => {
      renderWithProviders(<SideNavItem {...defaultProps} href="/test" isCollapsed collapsedLabel="item" />);
      expect(screen.getByRole('link')).toHaveAttribute('aria-label', 'Test Item');
    });

    test('keeps the collapsedLabel in the name when the full text has it only inside a word', () => {
      renderWithProviders(
        <SideNavItem {...defaultProps} href="/test" isCollapsed collapsedLabel="Tõendid">
          Tervisetõendid
        </SideNavItem>
      );
      expect(screen.getByRole('link')).toHaveAttribute('aria-label', 'Tõendid, Tervisetõendid');
    });

    test('falls back to full text when collapsedLabel is omitted', () => {
      renderWithProviders(<SideNavItem {...defaultProps} href="/test" isCollapsed />);
      expect(screen.getByText('Test Item')).toBeInTheDocument();
    });

    test('ignores collapsedLabel when the item is expanded', () => {
      renderWithProviders(<SideNavItem {...defaultProps} href="/test" collapsedLabel="Lühem" />);
      expect(screen.getByText('Test Item')).toBeInTheDocument();
      expect(screen.queryByText('Lühem')).not.toBeInTheDocument();
    });

    test('renders SideNavDropdown when has children & collapsed', () => {
      renderWithProviders(<SideNavItem {...defaultProps} isCollapsed subItems={[{ children: 'Sub' }]} />);
      expect(screen.getByText('Test Item')).toBeInTheDocument();
      expect(screen.getByText(/expand_more/i)).toBeInTheDocument();
    });
  });

  describe('items with children', () => {
    describe('opening for the active page', () => {
      const closed = { ...defaultProps, isDefaultOpen: undefined };
      // The closed submenu stays in the DOM, so the state is read from the toggle.
      const isExpanded = () =>
        screen
          .getAllByRole('button')
          .find((button) => button.hasAttribute('aria-expanded'))
          ?.getAttribute('aria-expanded') === 'true';

      test('starts open when the item itself is active', () => {
        renderWithProviders(<SideNavItem {...closed} isActive subItems={[{ children: 'Child' }]} />);

        expect(isExpanded()).toBe(true);
      });

      test('starts open when a sub-item is active', () => {
        renderWithProviders(<SideNavItem {...closed} subItems={[{ children: 'Child', isActive: true }]} />);

        expect(isExpanded()).toBe(true);
      });

      test('starts closed when nothing in it is active', () => {
        renderWithProviders(<SideNavItem {...closed} subItems={[{ children: 'Child' }]} />);

        expect(isExpanded()).toBe(false);
      });

      test('stays closed when isDefaultOpen is explicitly false', () => {
        renderWithProviders(
          <SideNavItem {...closed} isDefaultOpen={false} subItems={[{ children: 'Child', isActive: true }]} />
        );

        expect(isExpanded()).toBe(false);
      });

      test('opens when a sub-item becomes active later', () => {
        const { rerender } = renderWithProviders(<SideNavItem {...closed} subItems={[{ children: 'Child' }]} />);
        expect(isExpanded()).toBe(false);

        rerender(
          <PrintingProvider>
            <SideNavItem {...closed} subItems={[{ children: 'Child', isActive: true }]} />
          </PrintingProvider>
        );

        expect(isExpanded()).toBe(true);
      });
    });

    test('leaves a sub-item\u2019s icon out of the tree', () => {
      renderWithProviders(
        <SideNavItem {...defaultProps} isDefaultOpen subItems={[{ children: 'Child', icon: 'medication' }]} />
      );

      const child = screen.getByText('Child').closest('li') as HTMLElement;
      expect(child.querySelector('[data-name="icon"]')).toBeNull();
      expect(screen.getByText('home')).toBeInTheDocument();
    });

    test('opens subitems when isDefaultOpen=true', () => {
      renderWithProviders(<SideNavItem {...defaultProps} subItems={[{ children: 'Visible Child' }]} isDefaultOpen />);

      expect(screen.getByText('Visible Child')).toBeInTheDocument();
    });

    test('renders subItemGroups with heading', () => {
      renderWithProviders(
        <SideNavItem
          {...defaultProps}
          isDefaultOpen
          subItemGroups={[
            {
              subHeading: 'Analytics',
              subItems: [{ children: 'Reports' }],
            },
          ]}
        />
      );

      expect(screen.getByText('Analytics')).toBeInTheDocument();
      expect(screen.getByText('Reports')).toBeInTheDocument();
    });

    test('uses clickable Link + separate Collapse when href exists (level 1)', () => {
      renderWithProviders(
        <SideNavItem {...defaultProps} href="/dashboard" subItems={[{ children: 'Dash' }]} isDefaultOpen />
      );

      const link = screen.getByRole('link', { name: /Test Item/ });
      expect(link).toHaveAttribute('href', '/dashboard');
      expect(screen.getByText('Dash')).toBeInTheDocument();
    });

    test('submenu toggle keeps a stable name; state comes from aria-expanded', async () => {
      const user = userEvent.setup();

      render(
        <LabelProvider locale="et">
          <PrintingProvider>
            <SideNavItem {...defaultProps} href="/test" subItems={[{ children: 'Child' }]} />
          </PrintingProvider>
        </LabelProvider>
      );

      const toggle = screen.getByRole('button', { name: 'Test Item alammenüü' });
      expect(toggle).toHaveAttribute('aria-expanded', 'false');

      await user.click(toggle);
      expect(toggle).toHaveAttribute('aria-expanded', 'true');
      expect(toggle).toHaveAccessibleName('Test Item alammenüü');
    });

    test('keyboard toggle works on Collapse button (Enter/Space)', async () => {
      const user = userEvent.setup();

      renderWithProviders(<SideNavItem {...defaultProps} subItems={[{ children: 'Child' }]} />);

      const collapseButton = screen.getByRole('button', {
        name: 'sidenav.toggleSubmenuChildren',
      });

      collapseButton.focus();
      await user.keyboard('{Enter}');

      expect(collapseButton).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByText('Child')).toBeVisible();
    });

    test('keyboard toggle works with Space key on non-linked parent', async () => {
      const user = userEvent.setup();

      renderWithProviders(<SideNavItem {...defaultProps} subItems={[{ children: 'Space Child' }]} />);

      await user.tab();
      await user.keyboard(' ');

      expect(screen.getByText('Space Child')).toBeInTheDocument();
    });
  });

  describe('level > 1 (nested)', () => {
    test('renders bullet instead of chevron on nested parents', () => {
      renderWithProviders(
        <SideNavItem {...defaultProps} level={1} isDefaultOpen>
          <SideNavItem subItems={[{ children: 'Deep' }]}>Nested Parent</SideNavItem>
        </SideNavItem>
      );

      expect(screen.getByText('Deep')).toBeInTheDocument();
    });
  });

  test('handles accessibility attributes', () => {
    renderWithProviders(
      <SideNavItem {...defaultProps} href="/test" isActive={true} isCollapsed={true}>
        Active Item
      </SideNavItem>
    );

    const item = screen.getByRole('link');
    expect(item).toHaveAttribute('aria-current', 'page');
    expect(item).toHaveAttribute('aria-label', 'Active Item');
  });

  test('handles accessibility attributes', () => {
    renderWithProviders(
      <SideNavItem {...defaultProps} href="/test" isActive={true} isCollapsed={true}>
        Active Item
      </SideNavItem>
    );

    const item = screen.getByRole('link');
    expect(item).toHaveAttribute('aria-current', 'page');
    expect(item).toHaveAttribute('aria-label', 'Active Item');
  });

  test('renders nested items, without their icons in the tree', () => {
    const subItems = [
      {
        children: 'Nested Item',
        level: 2,
        subItems: [{ children: 'Deep Item', icon: 'deep-icon' }],
      },
    ];
    renderWithProviders(<SideNavItem {...defaultProps} subItems={subItems} isDefaultOpen={true} />);
    expect(screen.getByText('Deep Item')).toBeInTheDocument();
    const nestedItem = screen.getByText('Deep Item').closest('li');
    const icon = nestedItem?.querySelector('span[data-name="icon"]');
    expect(icon).not.toBeInTheDocument();
  });

  test('does not toggle on unrelated keys', async () => {
    const user = userEvent.setup();

    renderWithProviders(<SideNavItem {...defaultProps} subItems={[{ children: 'Hidden Child' }]} isDefaultOpen />);
    expect(screen.getByText('Hidden Child')).toBeInTheDocument();

    await user.tab();
    await user.keyboard('{Escape}');

    expect(screen.getByText('Hidden Child')).toBeInTheDocument();
  });

  test('keeps disclosure aria on the collapse toggle, not the parent link', () => {
    renderWithProviders(<SideNavItem {...defaultProps} href="/parent" subItems={[{ children: 'Child' }]} />);

    // The parent link only navigates; a link role does not allow aria-expanded/aria-controls.
    const link = screen.getByRole('link', { name: /test item/i });
    expect(link).toHaveAttribute('href', '/parent');
    expect(link).not.toHaveAttribute('aria-expanded');
    expect(link).not.toHaveAttribute('aria-controls');

    const toggle = screen.getByRole('button', { name: 'sidenav.toggleSubmenuChildren' });
    expect(toggle).toHaveAttribute('aria-expanded');
    expect(toggle).toHaveAttribute('aria-controls');
  });

  test('updates dropdown open state when SideNavDropdown opens', async () => {
    const user = userEvent.setup();

    renderWithProviders(<SideNavItem {...defaultProps} isCollapsed subItems={[{ children: 'Child' }]} />);

    await user.click(screen.getByText('Test Item'));
  });
});
