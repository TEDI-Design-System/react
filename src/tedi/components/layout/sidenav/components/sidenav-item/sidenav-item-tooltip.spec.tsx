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
