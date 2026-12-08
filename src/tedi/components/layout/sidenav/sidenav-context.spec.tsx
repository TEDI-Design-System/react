import { renderHook } from '@testing-library/react';

import { useSideNavContext } from './sidenav-context';

describe('useSideNavContext', () => {
  it('gives an expanded, non-collapsible desktop nav with an inert toggle outside a SideNav', () => {
    const { result } = renderHook(() => useSideNavContext());

    expect(result.current).toMatchObject({ isCollapsed: false, isCollapsible: false, isMobile: false });
    expect(result.current.toggleCollapse()).toBeUndefined();
  });
});
