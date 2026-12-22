import { render } from '@testing-library/react';
import { ReactNode } from 'react';

import { SideNavContext, SideNavContextValue } from '../../sidenav-context';
import { SideNavItem } from './sidenav-item';

const mockTooltipProps = jest.fn();

// The tooltip's own spec covers the timing; here only the value handed to it matters.
jest.mock('../../../../overlays/tooltip', () => {
  const Tooltip = (props: { children: ReactNode }) => {
    mockTooltipProps(props);
    return <>{props.children}</>;
  };
  const Trigger = ({ children }: { children: ReactNode }) => <>{children}</>;
  const Content = () => null;

  return { Tooltip: Object.assign(Tooltip, { Trigger, Content }) };
});

const renderCollapsedItem = (context: Partial<SideNavContextValue> = {}) =>
  render(
    <SideNavContext.Provider
      value={{ isCollapsed: true, isCollapsible: true, isMobile: false, toggleCollapse: jest.fn(), ...context }}
    >
      <SideNavItem href="/test" icon="home" isCollapsed>
        Test Item
      </SideNavItem>
    </SideNavContext.Provider>
  );

describe('SideNavItem collapsed tooltip delay', () => {
  beforeEach(() => mockTooltipProps.mockClear());

  it('waits 300 ms by default', () => {
    renderCollapsedItem();

    expect(mockTooltipProps).toHaveBeenLastCalledWith(expect.objectContaining({ delay: 300 }));
  });

  it('takes the delay from the nav', () => {
    renderCollapsedItem({ tooltipDelay: 0 });

    expect(mockTooltipProps).toHaveBeenLastCalledWith(expect.objectContaining({ delay: 0 }));
  });
});

describe('SideNavItem collapsed tooltip as a description', () => {
  beforeEach(() => mockTooltipProps.mockClear());

  const renderItem = (props: { collapsedLabel?: string; children: ReactNode }) =>
    render(
      <SideNavContext.Provider
        value={{ isCollapsed: true, isCollapsible: true, isMobile: false, toggleCollapse: jest.fn() }}
      >
        <SideNavItem href="/test" icon="home" isCollapsed collapsedLabel={props.collapsedLabel}>
          {props.children}
        </SideNavItem>
      </SideNavContext.Provider>
    );

  it.each([
    ['a string, which is already the name', { children: 'Reports' }, true],
    ['an element with no short label, which is already the name', { children: <span>Reports</span> }, true],
    [
      'an element behind a short label, which the name lacks',
      { children: <span>Reports</span>, collapsedLabel: 'Rep' },
      false,
    ],
  ])('is visual only for %s: %#', (_, props, ariaHidden) => {
    renderItem(props);

    expect(mockTooltipProps).toHaveBeenLastCalledWith(expect.objectContaining({ ariaHidden }));
  });
});
