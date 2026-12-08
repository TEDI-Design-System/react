import {
  autoUpdate,
  flip,
  FloatingFocusManager,
  FloatingOverlay,
  offset,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
} from '@floating-ui/react';
import classNames from 'classnames';
import React, { useState } from 'react';

import { useLabels } from '../../../../../providers/label-provider';
import { StylePortal } from '../../../../../providers/style-provider/style-portal';
import Link from '../../../../navigation/link/link';
import { linkAttributes } from '../../sidenav-context';
import { SideNavItemProps } from '../sidenav-item/sidenav-item';
import styles from './sidenav-dropdown.module.scss';

/**
 * @deprecated `SideNav` opens the sub-items of a collapsed item in a secondary sidenav instead.
 */
type SideNavDropdownProps<C extends React.ElementType = 'a'> = {
  /**
   * The element that opens the dropdown on click (the collapsed sidenav item). Rendered as the
   * floating popup's anchor and trigger.
   */
  trigger: React.ReactNode;
  /**
   * Groups of submenu items shown in the popup. Each group renders its optional `subHeading`
   * followed by its `subItems`.
   */
  groups: Group<C>[];
  /**
   * Called whenever the dropdown opens or closes, with the new open state.
   */
  onOpenChange?: (isOpen: boolean) => void;
  /**
   * Component each item link renders as, e.g. a router's `Link`
   * @default a
   */
  as?: C;
};

type Group<C extends React.ElementType> = {
  /** Optional heading rendered above the group's items. */
  subHeading?: React.ReactNode;
  /** Items shown in the group. */
  subItems: SideNavItemProps<C>[];
};

/**
 * Popup menu of grouped links that opens from a trigger on click.
 * @deprecated `SideNav` opens the sub-items of a collapsed item in a secondary sidenav instead.
 */
export const SideNavDropdown = <C extends React.ElementType = 'a'>({
  trigger,
  groups,
  onOpenChange,
  as,
}: SideNavDropdownProps<C>) => {
  const { getLabel } = useLabels();
  const [open, setOpen] = useState(false);

  const { refs, floatingStyles, context } = useFloating({
    open,
    middleware: [offset({ mainAxis: 8 }), flip()],
    whileElementsMounted: autoUpdate,
    placement: 'right-start',
    onOpenChange: (nextOpen) => {
      setOpen(nextOpen);
      onOpenChange?.(nextOpen);
    },
    strategy: 'fixed',
  });

  const { getReferenceProps, getFloatingProps } = useInteractions([useClick(context), useDismiss(context)]);

  const renderDropdownItem = <C extends React.ElementType>(item: SideNavItemProps<C>) => {
    const hasChildren = item.subItemGroups || item.subItems;
    const id = item.key || item.href || item.children?.toString();

    return (
      <li
        key={id}
        role="none"
        className={classNames(
          styles['tedi-sidenav-dropdown__item'],
          hasChildren && styles['tedi-sidenav-dropdown__item--has-children']
        )}
      >
        <Link
          {...(linkAttributes(item) as typeof item)}
          isActive={item.isActive}
          role="menuitem"
          aria-haspopup={hasChildren ? 'true' : undefined}
          aria-expanded={hasChildren ? open : undefined}
          aria-controls={hasChildren ? `${id}-submenu` : undefined}
          className={styles['tedi-sidenav-dropdown__link']}
          data-active={item.isActive}
          aria-current={item.isActive ? 'page' : undefined}
          noStyle
          onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
            item.onClick?.(e);
            setOpen(false);
          }}
          as={item.as ?? as}
        >
          {item.children}
          {hasChildren && <span className={styles['tedi-sidenav__bullet']} />}
        </Link>

        {hasChildren && (
          <ul
            id={`${id}-submenu`}
            className={styles['tedi-sidenav-dropdown__list']}
            role="menu"
            aria-label={getLabel('sidenav.submenu')}
          >
            {(item.subItemGroups ?? (item.subItems ? [{ subItems: item.subItems }] : [])).map((group, idx) => (
              <React.Fragment key={idx}>
                {group.subHeading && (
                  <div className={styles['tedi-sidenav-dropdown__heading']} role="presentation">
                    {group.subHeading}
                  </div>
                )}
                {group.subItems.map((child) => renderDropdownItem(child))}
              </React.Fragment>
            ))}
          </ul>
        )}
      </li>
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setOpen((prev) => !prev);
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      refs.setReference(null);
    }
  };

  return (
    <>
      <div
        ref={refs.setReference}
        {...getReferenceProps()}
        role="button"
        tabIndex={-1}
        aria-haspopup="menu"
        aria-expanded={open}
        onKeyDown={handleKeyDown}
      >
        {trigger}
      </div>
      {open && (
        <FloatingOverlay>
          <StylePortal>
            <FloatingFocusManager context={context} modal={false}>
              <div
                ref={refs.setFloating}
                style={floatingStyles}
                className={styles['tedi-sidenav-dropdown']}
                role="menu"
                {...getFloatingProps()}
              >
                {groups.map((group, i) => (
                  <div key={i} className={styles['tedi-sidenav-dropdown__group']}>
                    {group.subHeading && (
                      <div className={styles['tedi-sidenav-dropdown__heading']} role="presentation">
                        {group.subHeading}
                      </div>
                    )}
                    <ul className={styles['tedi-sidenav-dropdown__list']} role="menu">
                      {group.subItems.map((item) => renderDropdownItem(item))}
                    </ul>
                  </div>
                ))}
              </div>
            </FloatingFocusManager>
          </StylePortal>
        </FloatingOverlay>
      )}
    </>
  );
};

SideNavDropdown.displayName = 'SideNavDropdown';
