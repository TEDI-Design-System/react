import { act, fireEvent, render, screen } from '@testing-library/react';

import { isBreakpointBelow, useBreakpoint } from '../../../helpers';
import MobileNavToggle from '../mobile-nav/components/mobile-nav-toggle/mobile-nav-toggle';
import { MobileNav as SideNavMobile } from '../mobile-nav/mobile-nav';
import { SideNavItemProps } from './components/sidenav-item/sidenav-item';
import { SideNav } from './sidenav';

jest.mock('../mobile-nav/mobile-nav');
jest.mock('./components/sidenav-item/sidenav-item');
jest.mock('../mobile-nav/components/mobile-nav-toggle/mobile-nav-toggle');
jest.mock('../../../helpers');

const mockNavItems: SideNavItemProps[] = [
  { href: '#', children: 'Home', icon: 'home' },
  { href: '#', children: 'Clients', icon: 'account_box' },
  { href: '/', children: 'Children', icon: 'child_care', isActive: true },
  { href: '#', children: 'Some very long text that doest fit anything and wraps', icon: 'assignment' },
  { href: '#', children: 'Assignments', icon: 'assignment' },
  { href: '#', children: 'Assignment that is a long text', icon: 'assignment' },
  { href: '#', children: 'Assignments', icon: 'assignment' },
];

describe('SideNav', () => {
  const defaultProps = {
    ariaLabel: 'Test Navigation',
    linkAs: 'a' as const,
    divided: true,
    className: '',
    mobileBreakpoint: 'tablet' as const,
    showMobileOverlay: true,
    isMobileOpen: true,
    isCollapsible: true,
    onMenuToggle: jest.fn(),
    onCollapseToggle: jest.fn(),
    navItems: mockNavItems,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (useBreakpoint as jest.Mock).mockReturnValue('lg'); // desktop
    (isBreakpointBelow as jest.Mock).mockReturnValue(false);
  });

  test('should render successfully in desktop', () => {
    const { baseElement } = render(<SideNav ariaLabel="Menu" navItems={[]} />);
    expect(baseElement).toBeTruthy();
  });

  test('handles collapse toggle', () => {
    (MobileNavToggle as jest.Mock).mockImplementation(({ toggleMenu }) => (
      <button onClick={() => toggleMenu()} data-testid="collapse-toggle">
        Toggle
      </button>
    ));

    render(<SideNav {...defaultProps} />);

    const toggleButton = screen.getByTestId('collapse-toggle');
    fireEvent.click(toggleButton);

    expect(defaultProps.onCollapseToggle).toHaveBeenCalledWith(true);
    expect(MobileNavToggle).toHaveBeenCalled();
  });

  test('does not render nav when isMenuOpen is false (mobile)', () => {
    (useBreakpoint as jest.Mock).mockReturnValue('sm');
    (isBreakpointBelow as jest.Mock).mockReturnValue(true);

    render(<SideNav {...defaultProps} isMobileOpen={false} />);

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  test('applies custom className', () => {
    render(<SideNav {...defaultProps} className="custom-class" />);

    expect(screen.getByRole('navigation')).toHaveClass('custom-class');
  });

  test('shows dividers when divided is true', () => {
    render(<SideNav {...defaultProps} divided={true} />);

    expect(screen.getByRole('navigation')).toHaveClass('tedi-sidenav--divided');
  });

  test('does not call onMenuToggle unnecessarily in controlled state', () => {
    (useBreakpoint as jest.Mock).mockReturnValue('sm');
    (isBreakpointBelow as jest.Mock).mockReturnValue(true);

    render(<SideNav {...defaultProps} isMobileOpen={false} />);

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(defaultProps.onMenuToggle).not.toHaveBeenCalled();
  });

  test('renders mobile view when below breakpoint', () => {
    (useBreakpoint as jest.Mock).mockReturnValue('md');
    (isBreakpointBelow as jest.Mock).mockReturnValue(true);

    render(<SideNav {...defaultProps} mobileBreakpoint="mobile" isMobileOpen={true} />);

    expect(SideNavMobile).toHaveBeenCalledWith(
      expect.objectContaining({
        navItems: mockNavItems,
        ariaLabel: defaultProps.ariaLabel,
        isOpen: true,
      }),
      expect.anything()
    );

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  describe('closing the mobile menu', () => {
    const mockMobileNav = () =>
      (SideNavMobile as unknown as jest.Mock).mockImplementation(({ onClose, isOpen }) => (
        <button onClick={onClose} data-testid="mobile-close" data-open={isOpen} />
      ));
    const close = () => fireEvent.click(screen.getByTestId('mobile-close'));

    beforeEach(() => {
      (useBreakpoint as jest.Mock).mockReturnValue('md');
      (isBreakpointBelow as jest.Mock).mockReturnValue(true);
      mockMobileNav();
    });

    test('reports the close and leaves the open state to the parent when controlled', () => {
      render(<SideNav {...defaultProps} isMobileOpen={true} />);

      close();

      expect(defaultProps.onMenuToggle).toHaveBeenCalledWith(false);
      expect(screen.getByTestId('mobile-close')).toHaveAttribute('data-open', 'true');
    });

    test('closes by itself and reports it when uncontrolled', () => {
      const onMenuToggle = jest.fn();
      render(<SideNav ariaLabel="Menu" navItems={mockNavItems} onMenuToggle={onMenuToggle} />);

      close();

      expect(onMenuToggle).toHaveBeenCalledWith(false);
      expect(screen.getByTestId('mobile-close')).toHaveAttribute('data-open', 'false');
    });

    test('closes without an onMenuToggle handler', () => {
      render(<SideNav ariaLabel="Menu" navItems={mockNavItems} />);

      expect(close).not.toThrow();
    });
  });

  test('renders the header and footer, keeping the floating collapse toggle for a custom header', () => {
    render(<SideNav {...defaultProps} header={<div>Header content</div>} footer={<div>Footer content</div>} />);

    expect(screen.getByText('Header content')).toBeInTheDocument();
    expect(screen.getByText('Footer content')).toBeInTheDocument();
    expect(MobileNavToggle).toHaveBeenCalled();
  });

  test('hides the header on the collapsed rail and brings back the floating collapse toggle', () => {
    render(<SideNav {...defaultProps} defaultCollapsed header={<div>Header content</div>} />);

    expect(screen.queryByText('Header content')).not.toBeInTheDocument();
    expect(MobileNavToggle).toHaveBeenCalled();
  });

  test('passes the header and footer to the mobile view', () => {
    (useBreakpoint as jest.Mock).mockReturnValue('md');
    (isBreakpointBelow as jest.Mock).mockReturnValue(true);
    const header = <div>Header content</div>;
    const footer = <div>Footer content</div>;

    render(<SideNav {...defaultProps} header={header} footer={footer} />);

    expect(SideNavMobile).toHaveBeenCalledWith(expect.objectContaining({ header, footer }), expect.anything());
  });

  describe('collapsing', () => {
    const mockToggle = () =>
      (MobileNavToggle as jest.Mock).mockImplementation(({ toggleMenu }) => (
        <button onClick={() => toggleMenu()} data-testid="collapse-toggle" />
      ));
    const nav = () => screen.getByRole('navigation');
    const collapsedClass = 'tedi-sidenav--collapsed';

    beforeEach(mockToggle);

    test('has no collapse toggle unless collapsible', () => {
      render(<SideNav ariaLabel="Menu" navItems={mockNavItems} defaultCollapsed />);

      expect(screen.queryByTestId('collapse-toggle')).not.toBeInTheDocument();
      expect(nav()).not.toHaveClass(collapsedClass);
    });

    test('shows icons only while collapsed when collapsedIconsOnly is set', () => {
      render(<SideNav ariaLabel="Menu" navItems={mockNavItems} isCollapsible defaultCollapsed collapsedIconsOnly />);

      expect(nav()).toHaveClass('tedi-sidenav--icons-only');

      fireEvent.click(screen.getByTestId('collapse-toggle'));
      expect(nav()).not.toHaveClass('tedi-sidenav--icons-only');
    });

    test('marks the nav as expanding until it has widened, and not while collapsing', () => {
      jest.useFakeTimers();
      render(<SideNav ariaLabel="Menu" navItems={mockNavItems} isCollapsible defaultCollapsed />);
      const expandingClass = 'tedi-sidenav--expanding';

      expect(nav()).not.toHaveClass(expandingClass);

      fireEvent.click(screen.getByTestId('collapse-toggle'));
      expect(nav()).toHaveClass(expandingClass);

      act(() => jest.advanceTimersByTime(300));
      expect(nav()).not.toHaveClass(expandingClass);

      fireEvent.click(screen.getByTestId('collapse-toggle'));
      expect(nav()).toHaveClass(collapsedClass);
      expect(nav()).not.toHaveClass(expandingClass);

      jest.useRealTimers();
    });

    test('expands when isCollapsible is turned off while collapsed', () => {
      const { rerender } = render(<SideNav ariaLabel="Menu" navItems={mockNavItems} isCollapsible defaultCollapsed />);
      expect(nav()).toHaveClass(collapsedClass);

      rerender(<SideNav ariaLabel="Menu" navItems={mockNavItems} isCollapsible={false} defaultCollapsed />);
      expect(nav()).not.toHaveClass(collapsedClass);
      expect(screen.queryByTestId('collapse-toggle')).not.toBeInTheDocument();
    });

    test('stays expanded when isCollapsed is set without isCollapsible', () => {
      render(<SideNav ariaLabel="Menu" navItems={mockNavItems} isCollapsible={false} isCollapsed />);

      expect(nav()).not.toHaveClass(collapsedClass);
      expect(screen.queryByTestId('collapse-toggle')).not.toBeInTheDocument();
    });

    test('expands a controlled nav when isCollapsible is turned off while collapsed', () => {
      const { rerender } = render(<SideNav ariaLabel="Menu" navItems={mockNavItems} isCollapsible isCollapsed />);
      expect(nav()).toHaveClass(collapsedClass);

      rerender(<SideNav ariaLabel="Menu" navItems={mockNavItems} isCollapsible={false} isCollapsed />);
      expect(nav()).not.toHaveClass(collapsedClass);
    });

    test('comes back expanded when isCollapsible is turned off and on again', () => {
      const { rerender } = render(<SideNav ariaLabel="Menu" navItems={mockNavItems} isCollapsible defaultCollapsed />);

      rerender(<SideNav ariaLabel="Menu" navItems={mockNavItems} isCollapsible={false} defaultCollapsed />);
      rerender(<SideNav ariaLabel="Menu" navItems={mockNavItems} isCollapsible defaultCollapsed />);

      expect(nav()).not.toHaveClass(collapsedClass);
      expect(screen.getByTestId('collapse-toggle')).toBeInTheDocument();
    });

    test('keeps its own state from defaultCollapsed', () => {
      const onCollapseToggle = jest.fn();
      render(
        <SideNav
          ariaLabel="Menu"
          navItems={mockNavItems}
          isCollapsible
          defaultCollapsed
          onCollapseToggle={onCollapseToggle}
        />
      );
      expect(nav()).toHaveClass(collapsedClass);

      fireEvent.click(screen.getByTestId('collapse-toggle'));

      expect(nav()).not.toHaveClass(collapsedClass);
      expect(onCollapseToggle).toHaveBeenCalledWith(false);
    });

    test('follows a controlled isCollapsed and leaves the state to the parent', () => {
      const onCollapseToggle = jest.fn();
      const props = { ariaLabel: 'Menu', navItems: mockNavItems, isCollapsible: true, onCollapseToggle };
      const { rerender } = render(<SideNav {...props} isCollapsed={false} />);

      fireEvent.click(screen.getByTestId('collapse-toggle'));
      expect(onCollapseToggle).toHaveBeenCalledWith(true);
      expect(nav()).not.toHaveClass(collapsedClass);

      rerender(<SideNav {...props} isCollapsed={true} />);
      expect(nav()).toHaveClass(collapsedClass);
    });

    test('moves focus to the toggle when the parent applies the change later', () => {
      (MobileNavToggle as jest.Mock).mockImplementation(({ toggleMenu, getReferenceProps }) => (
        <button onClick={() => toggleMenu()} data-testid="collapse-toggle" {...getReferenceProps?.()} />
      ));
      const props = { ariaLabel: 'Menu', navItems: mockNavItems, isCollapsible: true };
      const { rerender } = render(<SideNav {...props} isCollapsed={false} />);

      fireEvent.click(screen.getByTestId('collapse-toggle'));
      rerender(<SideNav {...props} isCollapsed={false} />);
      rerender(<SideNav {...props} isCollapsed={true} />);

      expect(screen.getByTestId('collapse-toggle')).toHaveFocus();
    });

    test('leaves focus alone when it moved elsewhere before the change', () => {
      (MobileNavToggle as jest.Mock).mockImplementation(({ toggleMenu, getReferenceProps }) => (
        <button onClick={() => toggleMenu()} data-testid="collapse-toggle" {...getReferenceProps?.()} />
      ));
      const props = { ariaLabel: 'Menu', navItems: mockNavItems, isCollapsible: true };
      const { rerender } = render(
        <>
          <button data-testid="elsewhere" />
          <SideNav {...props} isCollapsed={false} />
        </>
      );

      fireEvent.click(screen.getByTestId('collapse-toggle'));
      act(() => screen.getByTestId('elsewhere').focus());
      rerender(
        <>
          <button data-testid="elsewhere" />
          <SideNav {...props} isCollapsed={true} />
        </>
      );

      expect(screen.getByTestId('elsewhere')).toHaveFocus();
    });

    test('keeps the deprecated isCollapsed-only use working, with a warning', () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      const { rerender } = render(<SideNav ariaLabel="Menu" navItems={mockNavItems} isCollapsed={false} />);

      expect(warn).toHaveBeenCalledWith(expect.stringContaining('`isCollapsed` without `isCollapsible`'));
      fireEvent.click(screen.getByTestId('collapse-toggle'));
      expect(nav()).toHaveClass(collapsedClass);

      // Only the starting state: a later prop change is ignored, as before.
      rerender(<SideNav ariaLabel="Menu" navItems={mockNavItems} isCollapsed={false} />);
      expect(nav()).toHaveClass(collapsedClass);

      warn.mockRestore();
    });
  });
});
