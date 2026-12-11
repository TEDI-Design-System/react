import cn from 'classnames';

import { Icon } from '../../../../base/icon/icon';
import styles from '../../sidenav.module.scss';
import type { SideNavItemProps } from './sidenav-item';

/** Group title row above an item that starts a new group. */
export const SideNavGroupHeading = ({
  subHeading,
  subHeadingIcon,
}: Pick<SideNavItemProps, 'subHeading' | 'subHeadingIcon'>) => (
  <li className={styles['tedi-sidenav__group-heading']}>
    <span
      className={cn(styles['tedi-sidenav__subheading'], {
        [styles['tedi-sidenav__subheading--with-icon']]: subHeadingIcon,
      })}
    >
      {subHeadingIcon && (
        <Icon
          size={16}
          color="inherit"
          {...(typeof subHeadingIcon === 'string' ? { name: subHeadingIcon } : subHeadingIcon)}
        />
      )}
      {subHeading}
    </span>
  </li>
);

SideNavGroupHeading.displayName = 'SideNavGroupHeading';
