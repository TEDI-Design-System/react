import { render, screen } from '@testing-library/react';

import { SideNavContext } from '../../sidenav-context';
import { SideNavFooter, SideNavFooterCollapsedItem, SideNavFooterTitle } from './sidenav-footer';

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
