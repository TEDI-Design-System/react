import { fireEvent, render, screen } from '@testing-library/react';

import { PrintingProvider } from '../../../../../providers/printing-provider/printing-provider';
import { SideNav } from '../../sidenav';
import { SideNavContext, SideNavContextValue } from '../../sidenav-context';
import { SideNavHeader } from './sidenav-header';

jest.mock('../../../../../helpers', () => ({
  ...jest.requireActual('../../../../../helpers'),
  useBreakpoint: jest.fn(() => 'xl'),
  isBreakpointBelow: jest.fn(() => false),
}));

const renderHeader = (context: Partial<SideNavContextValue> = {}) => {
  const value: SideNavContextValue = {
    isCollapsed: false,
    isCollapsible: false,
    isMobile: false,
    toggleCollapse: jest.fn(),
    ...context,
  };

  render(
    <SideNavContext.Provider value={value}>
      <SideNavHeader logo={<img src="logo.svg" alt="Logo" />}>
        <button>Metsavedu OÜ</button>
      </SideNavHeader>
    </SideNavContext.Provider>
  );

  return value;
};

describe('SideNavHeader', () => {
  it('renders the logo and the content below it', () => {
    renderHeader();

    expect(screen.getByAltText('Logo')).toBeInTheDocument();
    expect(screen.getByText('Metsavedu OÜ')).toBeInTheDocument();
  });

  it('draws the separator unless it is turned off', () => {
    const { container, rerender } = render(<SideNavHeader />);
    expect(container.firstChild).not.toHaveClass('tedi-sidenav-header--no-separator');

    rerender(<SideNavHeader separator={false} />);
    expect(container.firstChild).toHaveClass('tedi-sidenav-header--no-separator');
  });

  it('renders the collapse toggle only for a collapsible desktop nav', () => {
    renderHeader();
    expect(screen.queryByRole('button', { name: 'sidenav.collapse' })).not.toBeInTheDocument();
  });

  it('hides the collapse toggle on mobile', () => {
    renderHeader({ isCollapsible: true, isMobile: true });
    expect(screen.queryByRole('button', { name: 'sidenav.collapse' })).not.toBeInTheDocument();
  });

  it('collapses the nav from the toggle', () => {
    const context = renderHeader({ isCollapsible: true });

    fireEvent.click(screen.getByRole('button', { name: 'sidenav.collapse' }));

    expect(context.toggleCollapse).toHaveBeenCalledTimes(1);
  });

  it('moves focus between its toggle and the floating one as the nav collapses and expands', () => {
    render(
      <PrintingProvider>
        <SideNav
          ariaLabel="Menu"
          isCollapsible
          navItems={[{ href: '#', children: 'Töölaud' }]}
          header={<SideNavHeader />}
        />
      </PrintingProvider>
    );

    const toggle = () => screen.getByRole('button', { name: 'sidenav.collapse' });
    const isFloating = () => toggle().classList.contains('tedi-mobile-nav-toggle');

    expect(isFloating()).toBe(false);
    fireEvent.click(toggle());

    expect(isFloating()).toBe(true);
    expect(toggle()).toHaveFocus();
    fireEvent.click(toggle());

    expect(isFloating()).toBe(false);
    expect(toggle()).toHaveFocus();
  });
});
