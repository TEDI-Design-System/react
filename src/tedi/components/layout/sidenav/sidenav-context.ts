import { createContext, Dispatch, ReactNode, SetStateAction, useContext, useEffect, useLayoutEffect } from 'react';

import { OverlayDelay } from '../../overlays/overlay/overlay';

export interface SideNavContextValue {
  /**
   * The desktop nav is collapsed to the narrow rail
   */
  isCollapsed: boolean;
  /**
   * The nav shows a collapse toggle
   */
  isCollapsible: boolean;
  /**
   * The nav renders its mobile view
   */
  isMobile: boolean;
  /**
   * Collapses or expands the desktop nav
   */
  toggleCollapse: () => void;
  /**
   * The desktop nav element; the secondary sidenav opens beside it. Unset outside SideNav.
   */
  nav?: HTMLElement | null;
  /**
   * Id of the open secondary sidenav; only one is open at a time
   */
  openSecondaryId?: string | null;
  /**
   * Opens the secondary sidenav with the given id, or closes it with `null`
   */
  setOpenSecondaryId?: Dispatch<SetStateAction<string | null>>;
  /**
   * Time in ms the pointer has to stay on an item of the collapsed rail before its tooltip opens
   */
  tooltipDelay?: OverlayDelay;
  /**
   * The open secondary sidenav dims the page behind it; on unless set to `false`
   */
  showSecondaryOverlay?: boolean;
  /**
   * Tells SideNav its header renders the collapse toggle, so the floating one is left out
   */
  setHasHeaderToggle?: (hasToggle: boolean) => void;
}

export const SideNavContext = createContext<SideNavContextValue>({
  isCollapsed: false,
  isCollapsible: false,
  isMobile: false,
  toggleCollapse: () => undefined,
});

export const useSideNavContext = () => useContext(SideNavContext);

type MaybeActiveItem = {
  isActive?: boolean;
  subItems?: MaybeActiveItem[];
  subItemGroups?: { subItems?: MaybeActiveItem[] }[];
};

/** Whether the item, or an item anywhere below it, is the active one. */
export const hasActiveItem = (item: MaybeActiveItem): boolean =>
  !!item.isActive ||
  [...(item.subItems ?? []), ...(item.subItemGroups ?? []).flatMap((group) => group.subItems ?? [])].some(
    hasActiveItem
  );

export type SideNavItemGroup<T> = { subHeading?: ReactNode; subItems: T[] };

/** An item's sub-items as groups: its `subItemGroups`, or its `subItems` as one group without a title. */
export const toGroups = <T>(item: { subItems?: T[]; subItemGroups?: SideNavItemGroup<T>[] }) =>
  item.subItemGroups ?? (item.subItems ? [{ subItems: item.subItems }] : null);

const itemOnlyProps = new Set([
  'children',
  'subItems',
  'subItemGroups',
  'subHeading',
  'subHeadingIcon',
  'subItemsTextSize',
  'subItemsDivided',
  'subItemsShowTitle',
  'collapsedLabel',
  'isCollapsed',
  'isDefaultOpen',
  'density',
  'textSize',
  'icon',
  'isActive',
  'className',
]);

/** The item's props that go to its link, without the ones only the item reads. */
export const linkAttributes = (item: object) =>
  Object.fromEntries(Object.entries(item).filter(([key]) => !itemOnlyProps.has(key)));

/** `useLayoutEffect` that doesn't warn when rendered on the server. */
export const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
