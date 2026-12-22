import cn from 'classnames';
import React, { useRef, useState } from 'react';

import { useSafeId } from '../../../../../helpers';
import { useLabels } from '../../../../../providers/label-provider';
import { Icon, IconWithoutBackgroundProps } from '../../../../base/icon/icon';
import Collapse from '../../../../content/collapse/collapse';
import Link, { LinkProps } from '../../../../navigation/link/link';
import { Tooltip } from '../../../../overlays/tooltip';
import { SideNavDensity, SideNavTextSize } from '../../sidenav';
import styles from '../../sidenav.module.scss';
import { hasActiveItem, toGroups, useSideNavContext } from '../../sidenav-context';
import { SideNavDropdown } from '../sidenav-dropdown/sidenav-dropdown';
import { renderSecondaryRows, secondaryStyles, SideNavSecondary } from '../sidenav-secondary/sidenav-secondary';
import { SideNavGroupHeading } from './sidenav-group-heading';

/** Text size of the items in a secondary sidenav */
export type SideNavSubItemsTextSize = 'default' | 'small';

export type SideNavItemProps<C extends React.ElementType = 'a'> = LinkProps<C> & {
  /**
   * Icon before the label: an icon name, or `Icon` props. On the collapsed rail it is all that
   * shows of the item besides its short label. Only first-level items show an icon: on a
   * sub-item it is ignored.
   */
  icon?: string | IconWithoutBackgroundProps;
  /**
   * Items of the next level, shown as one list
   */
  subItems?: SideNavItemProps<C>[];
  /**
   * Items of the next level in groups, each with an optional `subHeading` above it
   */
  subItemGroups?: {
    subHeading?: React.ReactNode;
    subItems: SideNavItemProps<C>[];
  }[];
  /**
   * Group title rendered above this item, marking the start of a new group. When the sidenav is
   * collapsed the title text is replaced by a divider line (there is no room for a heading).
   */
  subHeading?: React.ReactNode;
  /**
   * Icon shown before the `subHeading` group title
   */
  subHeadingIcon?: string | IconWithoutBackgroundProps;
  /**
   * Text size of this item's sub-items when they show in a secondary sidenav (on the collapsed
   * rail, or a 2nd-level item's 3rd level): `default` (16px) or `small` (14px). A list nested in a
   * secondary sidenav takes that sidenav's size unless its parent sets its own.
   * @default default, or the sidenav's size for a nested list
   */
  subItemsTextSize?: SideNavSubItemsTextSize;
  /**
   * Draw a line between this item's sub-items when they show in a secondary sidenav.
   * @default false
   */
  subItemsDivided?: boolean;
  /**
   * Show this item's name as the title of the secondary sidenav its sub-items show in, whether
   * or not the item has its own page.
   * @default true
   */
  subItemsShowTitle?: boolean;
  /**
   * Shorter label shown in place of `children` while the sidenav is collapsed. Falls back to
   * `children` when omitted; the full `children` text is always kept in the hover tooltip.
   */
  collapsedLabel?: string;
  /**
   * Whether the nav is collapsed. Set by `SideNav`; there is no need to pass it.
   */
  isCollapsed?: boolean;
  /**
   * Whether an item with sub-items starts open. When not set, it starts open if the item or one
   * of the items below it is active, so the current page's section shows. Has no effect in the
   * mobile menu.
   */
  isDefaultOpen?: boolean;
  /**
   * Density of the item. Set by `SideNav` from its own `density`; there is no need to pass it.
   * @default default
   */
  density?: SideNavDensity;
  /**
   * Text size of the item. Set by `SideNav` from its own `textSize`; there is no need to pass it.
   * @default default
   */
  textSize?: SideNavTextSize;
};

/** Whether `text` has `word` as a whole word, ignoring case. */
const includesWord = (text: string, word: string) => {
  const escaped = word.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  return !!escaped && new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, 'iu').test(text);
};

/**
 * One menu item: a link, or a parent that opens its sub-items. `SideNav` renders one for every
 * entry of `navItems`, so the props below are what such an entry accepts, on top of the link's own.
 */
export const SideNavItem = <C extends React.ElementType = 'a'>(
  props: SideNavItemProps<C> & {
    /** Called when the item's link is chosen. Set by `SideNav`, which closes the mobile menu with it. */
    onItemClick?: () => void;
    /**
     * Nesting level of the item, counted from 1. Set by `SideNav`.
     * @default 1
     */
    level?: number;
    isCollapsed?: boolean;
    /** Shows the item's `icon` below the first level, for a parent leading its mobile view. Set by `MobileNav`. */
    showIcon?: boolean;
  }
) => {
  const {
    icon,
    children,
    isActive,
    onClick,
    subItems,
    subItemGroups,
    as,
    onItemClick,
    className,
    subHeading,
    subHeadingIcon,
    subItemsTextSize,
    subItemsDivided,
    subItemsShowTitle = true,
    collapsedLabel,
    level = 1,
    isCollapsed = false,
    showIcon = false,
    isDefaultOpen,
    density = 'default',
    textSize = 'default',
    ...rest
  } = props;

  const { getLabel } = useLabels();
  const containsActive = hasActiveItem({ isActive, subItems, subItemGroups });
  const [isCollapsedInternal, setIsCollapsedInternal] = useState(isDefaultOpen ?? containsActive);
  // Opens the section when one of its pages becomes the current one later, e.g. after navigating
  // from a link in the page content.
  const [wasActive, setWasActive] = useState(containsActive);
  if (wasActive !== containsActive) {
    setWasActive(containsActive);
    if (containsActive && isDefaultOpen === undefined) {
      setIsCollapsedInternal(true);
    }
  }
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);
  const collapseId = useSafeId('sidenav-collapse');
  const displayTitle = isCollapsed && collapsedLabel ? collapsedLabel : children;
  // The full text alone when it already says the short label; otherwise the name starts with the
  // short label, which is what is visible (WCAG 2.5.3).
  const collapsedName =
    typeof children !== 'string'
      ? undefined
      : collapsedLabel && !includesWord(children, collapsedLabel)
      ? `${collapsedLabel}, ${children}`
      : children;

  const groupsToRender = toGroups({ subItems, subItemGroups });
  const hasChildren = !!groupsToRender;
  const isLink = !!(rest.href || rest.to);

  const sideNav = useSideNavContext();
  const tooltipDelay = sideNav.tooltipDelay ?? 300;
  const secondaryId = useSafeId('tedi-sidenav-secondary');
  const secondaryTriggerRef = useRef<HTMLButtonElement>(null);
  const secondaryGroups = sideNav.setOpenSecondaryId && !sideNav.isMobile ? groupsToRender : null;
  const hasSecondary = !!secondaryGroups;
  const opensCollapsedSecondary = hasSecondary && isCollapsed && level === 1;
  const opensSecondary = hasSecondary && !isCollapsed && level === 2;
  const isSecondaryOpen = hasSecondary && sideNav.openSecondaryId === secondaryId;
  const toggleSecondary = () => sideNav.setOpenSecondaryId?.(isSecondaryOpen ? null : secondaryId);

  const hasTreeIndicator = level > 1 && hasChildren && !opensSecondary;
  const holdsCurrentPage = opensSecondary && containsActive && !isActive;

  const SideNavItemBEM = cn(
    styles['tedi-sidenav__item'],
    styles[`tedi-sidenav__item--${density}`],
    {
      [styles['tedi-sidenav__item--text-small']]: textSize === 'small' && density !== 'default',
      [styles[`tedi-sidenav__item--level-${level}`]]: level > 1,
      [styles['tedi-sidenav__item--current']]: isActive || holdsCurrentPage,
      [styles['tedi-sidenav__item--has-children']]: hasChildren && !opensSecondary,
      [styles['tedi-sidenav__item--with-tree']]: hasTreeIndicator,
    },
    className
  );

  const itemIcon = level === 1 || showIcon ? icon : undefined;

  const getIcon = (icon: string | IconWithoutBackgroundProps) => {
    const iconBEM = cn(styles['tedi-sidenav__icon']);
    const defaultIconProps: Partial<IconWithoutBackgroundProps> = {
      color: 'white',
      className: iconBEM,
    };
    const iconProps: IconWithoutBackgroundProps =
      typeof icon === 'string'
        ? { ...defaultIconProps, name: icon }
        : {
            ...defaultIconProps,
            ...icon,
            className: cn(defaultIconProps.className, icon?.className),
          };

    return <Icon {...iconProps} />;
  };

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (!hasChildren) {
      onItemClick?.();
    }
  };

  const handleCollapseToggle = (isOpen: boolean) => {
    setIsCollapsedInternal(isOpen);
  };

  const isLinkedParent = hasChildren && isLink && !opensSecondary;

  const linkProps = {
    ...rest,
    as,
    onClick: handleClick,
    className: cn(styles['tedi-sidenav__link'], isLinkedParent && styles['tedi-sidenav__link--has-children-link']),
    noStyle: true,
    'aria-current': isActive ? 'page' : holdsCurrentPage ? 'true' : undefined,
    'aria-label': isCollapsed ? collapsedName : undefined,
  } as unknown as LinkProps<C>;

  const renderChildren = () =>
    !isCollapsed &&
    groupsToRender?.map((group, index) => (
      <div key={index}>
        {group?.subHeading && <div className={styles['tedi-sidenav__subheading']}>{group.subHeading}</div>}
        <ul className={styles['tedi-sidenav__list']}>
          {group.subItems?.map((item, key) => (
            <SideNavItem
              as={as}
              {...item}
              key={key}
              level={level + 1}
              onItemClick={onItemClick}
              isCollapsed={isCollapsed}
              className={cn(styles['tedi-sidenav__sub-item'], item.className)}
            />
          ))}
        </ul>
      </div>
    ));

  const leadsWithLink = isLink && opensCollapsedSecondary;

  const secondaryPanel = secondaryGroups && (
    <SideNavSecondary
      id={secondaryId}
      triggerRef={secondaryTriggerRef}
      title={children}
      showTitle={subItemsShowTitle}
      label={typeof children === 'string' ? children : undefined}
      textSize={subItemsTextSize}
      divided={subItemsDivided}
      parentLink={
        leadsWithLink ? (
          <Link {...linkProps} className={secondaryStyles['tedi-sidenav-secondary__link']} aria-label={undefined}>
            {children}
          </Link>
        ) : undefined
      }
    >
      {renderSecondaryRows(secondaryGroups, { as })}
    </SideNavSecondary>
  );

  const content = (
    <li data-name="sidenav-item" className={SideNavItemBEM}>
      {opensCollapsedSecondary ? (
        <>
          <Tooltip.Trigger>
            <button
              type="button"
              ref={secondaryTriggerRef}
              className={cn(styles['tedi-sidenav__link'], isSecondaryOpen && styles['tedi-sidenav__link--active'])}
              aria-expanded={isSecondaryOpen}
              aria-controls={secondaryId}
              aria-current={containsActive ? 'true' : undefined}
              aria-label={collapsedName}
              onClick={toggleSecondary}
            >
              {itemIcon && getIcon(itemIcon)}
              <Icon
                name="chevron_right"
                color="white"
                className={cn(styles['tedi-sidenav__toggle-icon'], styles['tedi-sidenav__toggle-icon--static'])}
                size={18}
              />
              <span className={styles['tedi-sidenav__title']}>{displayTitle}</span>
            </button>
          </Tooltip.Trigger>
          {secondaryPanel}
        </>
      ) : opensSecondary ? (
        <>
          {isLink ? (
            <>
              <Link {...linkProps}>
                <span className={styles['tedi-sidenav__title']}>{displayTitle}</span>
              </Link>
              <button
                type="button"
                ref={secondaryTriggerRef}
                className={styles['tedi-sidenav__secondary-toggle']}
                aria-expanded={isSecondaryOpen}
                aria-controls={secondaryId}
                aria-label={getLabel('sidenav.toggleSubmenuChildren', { children })}
                onClick={toggleSecondary}
              >
                <Icon name="chevron_right" color="inherit" className={styles['tedi-sidenav__caret']} />
              </button>
            </>
          ) : (
            <button
              type="button"
              ref={secondaryTriggerRef}
              className={cn(
                styles['tedi-sidenav__link'],
                styles['tedi-sidenav__link--secondary-trigger'],
                isSecondaryOpen && styles['tedi-sidenav__link--open']
              )}
              aria-expanded={isSecondaryOpen}
              aria-controls={secondaryId}
              aria-current={holdsCurrentPage ? 'true' : undefined}
              onClick={toggleSecondary}
            >
              <span className={styles['tedi-sidenav__title']}>{displayTitle}</span>
              <Icon
                name="chevron_right"
                color="white"
                className={cn(styles['tedi-sidenav__caret'], styles['tedi-sidenav__secondary-caret'])}
              />
            </button>
          )}
          {secondaryPanel}
        </>
      ) : hasChildren && isCollapsed ? (
        <SideNavDropdown
          trigger={
            <Tooltip.Trigger>
              <span
                className={cn(styles['tedi-sidenav__link'], isDropdownOpen && styles['tedi-sidenav__link--active'])}
              >
                {itemIcon && getIcon(itemIcon)}
                <Icon name="expand_more" color="white" className={styles['tedi-sidenav__toggle-icon']} size={18} />
                <span className={styles['tedi-sidenav__title']}>{displayTitle}</span>
              </span>
            </Tooltip.Trigger>
          }
          as={as}
          groups={groupsToRender}
          onOpenChange={setIsDropdownOpen}
        />
      ) : hasChildren && level === 1 ? (
        rest.href || rest.to ? (
          <>
            <Link {...linkProps}>
              {itemIcon && getIcon(itemIcon)}
              <span className={styles['tedi-sidenav__title']}>{displayTitle}</span>
            </Link>
            <div className={styles['tedi-sidenav__link-collapse-wrapper']}>
              <Collapse
                id={collapseId}
                hideCollapseText
                inverted
                contentAsRegion={false}
                open={isCollapsedInternal}
                onToggle={handleCollapseToggle}
                toggleLabel={getLabel('sidenav.toggleSubmenuChildren', { children })}
                className={styles['tedi-sidenav__collapse']}
                titleRowProps={{ element: 'span' }}
              >
                {renderChildren()}
              </Collapse>
            </div>
          </>
        ) : (
          <Collapse
            id={collapseId}
            hideCollapseText
            inverted
            fullRowToggle
            contentAsRegion={false}
            open={isCollapsedInternal}
            onToggle={handleCollapseToggle}
            className={styles['tedi-sidenav__collapse']}
            titleRowProps={{ element: 'span' }}
            toggleLabel={getLabel('sidenav.toggleSubmenuChildren', { children })}
            title={
              <span
                className={cn(
                  styles['tedi-sidenav__link'],
                  isCollapsedInternal && styles['tedi-sidenav__link--active']
                )}
                aria-current={isActive ? 'page' : undefined}
              >
                {itemIcon && getIcon(itemIcon)}
                <span className={styles['tedi-sidenav__title']}>{displayTitle}</span>
              </span>
            }
          >
            {renderChildren()}
          </Collapse>
        )
      ) : hasChildren ? (
        <>
          <Link {...linkProps}>
            {itemIcon && getIcon(itemIcon)}
            <span className={styles['tedi-sidenav__title']}>{displayTitle}</span>
            <i className={styles['tedi-sidenav__bullet']} />
          </Link>
          {renderChildren()}
        </>
      ) : (
        <>
          <Tooltip.Trigger>
            <Link {...linkProps}>
              {itemIcon && getIcon(itemIcon)}
              <span className={styles['tedi-sidenav__title']}>{displayTitle}</span>
            </Link>
          </Tooltip.Trigger>
        </>
      )}
    </li>
  );

  const wrapped =
    level === 1 && isCollapsed ? (
      <Tooltip
        placement="right"
        delay={tooltipDelay}
        focusManager={undefined}
        // Described only when the name is a short label that the tooltip adds to; else it would be read twice.
        ariaHidden={collapsedName !== undefined || !collapsedLabel}
        open={isTooltipOpen && !isSecondaryOpen}
        onToggle={setIsTooltipOpen}
      >
        <Tooltip.Content maxWidth="medium">{children}</Tooltip.Content>
        {content}
      </Tooltip>
    ) : (
      content
    );

  if (subHeading) {
    return (
      <>
        <SideNavGroupHeading subHeading={subHeading} subHeadingIcon={subHeadingIcon} />
        {wrapped}
      </>
    );
  }

  return wrapped;
};

SideNavItem.displayName = 'SideNavItem';
