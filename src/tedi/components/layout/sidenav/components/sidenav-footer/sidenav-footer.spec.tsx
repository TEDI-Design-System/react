import { render, screen } from '@testing-library/react';

import useBreakpoint from '../../../../../helpers/hooks/use-breakpoint';
import { SideNavContext } from '../../sidenav-context';
import { SideNavFooter, SideNavFooterCollapsedItem, SideNavFooterTitle } from './sidenav-footer';

jest.mock('../../../../../helpers/hooks/use-breakpoint', () => ({
  __esModule: true,
  ...jest.requireActual('../../../../../helpers/hooks/use-breakpoint'),
  default: jest.fn(),
}));

const renderFooter = (footer: React.ReactNode, isCollapsed = false) =>
  render(
    <SideNavContext.Provider value={{ isCollapsed, isCollapsible: true, isMobile: false, toggleCollapse: jest.fn() }}>
      {footer}
    </SideNavContext.Provider>
  );

const collapsedItem = (
  <SideNavFooterCollapsedItem icon="account_circle" caret aria-label="Mari Maasikas">
    Mari
  </SideNavFooterCollapsedItem>
);

describe('SideNavFooter', () => {
  beforeEach(() => (useBreakpoint as jest.Mock).mockReturnValue('xs'));

  it('forwards a ref to the collapsed item, so it can anchor a menu', () => {
    const ref = { current: null as HTMLButtonElement | null };
    render(
      <SideNavFooterCollapsedItem ref={ref} icon="account_circle">
        Mari
      </SideNavFooterCollapsedItem>
    );

    expect(ref.current).toBe(screen.getByRole('button', { name: /Mari/ }));
  });

  it('renders its content and is sticky by default', () => {
    const { container } = renderFooter(
      <SideNavFooter collapsedItem={collapsedItem}>
        <button>Mari Maasikas</button>
      </SideNavFooter>
    );

    expect(screen.getByText('Mari Maasikas')).toBeInTheDocument();
    expect(screen.queryByText('Mari')).not.toBeInTheDocument();
    expect((container.firstChild as HTMLElement).className).toContain('tedi-sidenav-footer--sticky');
  });

  it('can turn off sticky', () => {
    const { container } = renderFooter(
      <SideNavFooter sticky={false}>
        <button>Mari Maasikas</button>
      </SideNavFooter>
    );

    expect((container.firstChild as HTMLElement).className).not.toContain('tedi-sidenav-footer--sticky');
  });

  it('takes sticky per breakpoint', () => {
    const footer = (
      <SideNavFooter sticky={false} lg={{ sticky: true }}>
        <button>Mari Maasikas</button>
      </SideNavFooter>
    );
    const isSticky = (container: HTMLElement) =>
      (container.firstChild as HTMLElement).className.includes('tedi-sidenav-footer--sticky');

    (useBreakpoint as jest.Mock).mockReturnValue('md');
    expect(isSticky(renderFooter(footer).container)).toBe(false);

    (useBreakpoint as jest.Mock).mockReturnValue('xl');
    expect(isSticky(renderFooter(footer).container)).toBe(true);
  });

  it('shows only the collapsed item while collapsed', () => {
    renderFooter(
      <SideNavFooter collapsedItem={collapsedItem}>
        <button>Mari Maasikas</button>
      </SideNavFooter>,
      true
    );

    expect(screen.getByRole('button', { name: 'Mari Maasikas' })).toHaveTextContent('Mari');
    expect(screen.getByText('chevron_right')).toBeInTheDocument();
  });

  it('is hidden while collapsed without a collapsed item', () => {
    const { container } = renderFooter(
      <SideNavFooter>
        <button>Mari Maasikas</button>
      </SideNavFooter>,
      true
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('renders a footer title', () => {
    renderFooter(<SideNavFooterTitle>Admin</SideNavFooterTitle>);

    expect(screen.getByText('Admin')).toBeInTheDocument();
  });
});
