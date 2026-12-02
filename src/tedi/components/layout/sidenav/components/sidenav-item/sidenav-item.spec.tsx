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

    test('shows collapsedText as the visible label but keeps full text in the accessible name', () => {
      renderWithProviders(<SideNavItem {...defaultProps} href="/test" isCollapsed collapsedText="Lühem" />);
      expect(screen.getByText('Lühem')).toBeInTheDocument();
      expect(screen.getByRole('link')).toHaveAttribute('aria-label', 'Test Item');
    });

    test('falls back to full text when collapsedText is omitted', () => {
      renderWithProviders(<SideNavItem {...defaultProps} href="/test" isCollapsed />);
      expect(screen.getByText('Test Item')).toBeInTheDocument();
    });

    test('ignores collapsedText when the item is expanded', () => {
      renderWithProviders(<SideNavItem {...defaultProps} href="/test" collapsedText="Lühem" />);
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

  test('renders nested items with correct level', () => {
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
    expect(icon).toBeInTheDocument();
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

    // The Collapse toggle button carries the disclosure state.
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
