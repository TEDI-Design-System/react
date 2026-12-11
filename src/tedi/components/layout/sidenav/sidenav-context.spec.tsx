import { renderHook } from '@testing-library/react';

import { hasActiveItem, linkAttributes, useSideNavContext } from './sidenav-context';

describe('useSideNavContext', () => {
  it('gives an expanded, non-collapsible desktop nav with an inert toggle outside a SideNav', () => {
    const { result } = renderHook(() => useSideNavContext());

    expect(result.current).toMatchObject({ isCollapsed: false, isCollapsible: false, isMobile: false });
    expect(result.current.toggleCollapse()).toBeUndefined();
  });
});

describe('hasActiveItem', () => {
  it('is false for an item without sub-items', () => {
    expect(hasActiveItem({})).toBe(false);
  });

  it('finds the active item on the item itself, in its sub-items and in its groups', () => {
    expect(hasActiveItem({ isActive: true })).toBe(true);
    expect(hasActiveItem({ subItems: [{}, { subItems: [{ isActive: true }] }] })).toBe(true);
    expect(hasActiveItem({ subItemGroups: [{}, { subItems: [{ isActive: true }] }] })).toBe(true);
  });

  it('is false when a group has no sub-items', () => {
    expect(hasActiveItem({ subItemGroups: [{}] })).toBe(false);
  });
});

describe('linkAttributes', () => {
  it('keeps the link\u2019s attributes and drops the ones only the item reads', () => {
    expect(
      linkAttributes({
        href: '#a',
        target: '_blank',
        children: 'A',
        icon: 'home',
        isActive: true,
        subItemsTextSize: 'small',
        subItemsDivided: true,
        subItemsShowTitle: false,
      })
    ).toEqual({
      href: '#a',
      target: '_blank',
    });
  });
});
