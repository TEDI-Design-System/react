import { withDeprecationWarning } from '../../../../../helpers/warn-deprecated/warn-deprecated';
import { SideNavDropdown } from './sidenav-dropdown';

/**
 * The public `SideNavDropdown`: warns, unlike the one `SideNav.Item` still renders outside `SideNav`.
 * @deprecated `SideNav` opens the sub-items of a collapsed item in a secondary sidenav instead.
 */
export const DeprecatedSideNavDropdown = withDeprecationWarning(
  SideNavDropdown,
  'SideNavDropdown',
  '`SideNav` opens the sub-items of a collapsed item in a secondary sidenav instead.'
);
