/* istanbul ignore file */
import { InfoTooltip } from '../../overlays/tooltip/info-tooltip';
import { SideNavItemProps } from './components/sidenav-item/sidenav-item';

const leadingItems: SideNavItemProps[] = [
  { href: '#', children: 'Minu töölaud', icon: 'dashboard' },
  { href: '#', children: 'Vastuvõtud ja saatekirjad', icon: 'event' },
  { href: '#', children: 'Retseptid ja meditsiiniseadmed', icon: 'medication' },
];

const trailingItems: SideNavItemProps[] = [
  { href: '#', children: 'Hammaste tervis', icon: 'dentistry' },
  { href: '#', children: 'Vaktsineerimine', icon: 'vaccines' },
  { href: '#', children: 'Tervisetõendid ja -\u2060deklaratsioonid', icon: 'content_paste' },
  { href: '#', children: 'Töövõime', icon: 'business_center' },
  { href: '#', children: 'Raviarved', icon: 'credit_card' },
  { href: '#', children: 'Minu seaded', icon: 'settings' },
];

const healthMenu = (healthHistory: Partial<SideNavItemProps>): SideNavItemProps[] => [
  ...leadingItems,
  { children: 'Minu tervise ajalugu', icon: 'account_circle', ...healthHistory },
  ...trailingItems,
];

const secondLevel: SideNavItemProps[] = [
  { href: '#', children: 'Eelmised retseptid' },
  { href: '#', children: 'Haiguslugu' },
];

const years: SideNavItemProps[] = [
  { href: '#', children: '2026' },
  { href: '#', children: '2025' },
];

export const exampleSecondLevelMenuItems = healthMenu({ subItems: secondLevel });

export const exampleSecondLevelMenuItemsLinks = healthMenu({ href: '#', subItems: secondLevel });

export const exampleSecondLevelMenuItemsOpen = healthMenu({ subItems: secondLevel, isDefaultOpen: true });

export const exampleThirdLevelMenuItems = healthMenu({
  subItems: [
    { href: '#', children: 'Eelmised retseptid' },
    { children: 'Haiguslugu', subItems: years },
  ],
});

export const exampleThirdLevelMenuItemsLinks = healthMenu({
  href: '#',
  subItems: [
    { href: '#', children: 'Eelmised retseptid' },
    { href: '#', children: 'Haiguslugu', subItems: years },
  ],
});

// The parent has its own page; "Haiguslugu" is a group title.
export const exampleNavItems = healthMenu({
  href: '#',
  collapsedLabel: 'Ajalugu',
  subItems: [
    { href: '#', children: 'Eelmised retseptid' },
    { children: 'Haiguslugu', subItems: years },
  ],
});

const groupTitleItems: SideNavItemProps[] = [
  { href: '#', children: 'Minu töölaud', icon: 'dashboard' },
  { href: '#', children: 'Vastuvõtud ja saatekirjad', icon: 'event' },
];

const withGroupTitle = (title: Partial<SideNavItemProps>, index = 0): SideNavItemProps[] =>
  groupTitleItems.map((item, itemIndex) => (itemIndex === index ? { ...item, ...title } : item));

// Between the two items, so the collapsed rail's line has something to separate.
export const exampleGroupTitle = withGroupTitle({ subHeading: 'Tervis' }, 1);

export const exampleGroupTitleInfoButton = withGroupTitle({
  subHeading: (
    <>
      Tervis <InfoTooltip color="inverted">Tervisega seotud teenused</InfoTooltip>
    </>
  ),
});

export const exampleGroupTitleIcon = withGroupTitle({ subHeading: 'Tervis', subHeadingIcon: 'dashboard' });

export const exampleHasGroups: SideNavItemProps[] = [
  { href: '#', children: 'Minu töölaud', subHeading: 'Tervis', icon: 'dashboard' },
  { href: '#', children: 'Minu andmed', icon: 'account_circle' },
  { href: '#', children: 'Vastuvõtud ja saatekirjad', icon: 'event' },
  { href: '#', children: 'Retseptid ja meditsiiniseadmed', icon: 'medication' },
  { href: '#', children: 'Hammaste tervis', icon: 'dentistry' },
  { href: '#', children: 'Vaktsineerimine', icon: 'vaccines' },
  { href: '#', children: 'Tervisetõendid ja -\u2060deklaratsioonid', icon: 'content_paste' },
  { href: '#', children: 'Töövõime', icon: 'business_center' },
  { href: '#', children: 'Raviarved', subHeading: 'Üldine', icon: 'credit_card' },
  { href: '#', children: 'Minu seaded', icon: 'settings' },
];

export const exampleHeaderFooterMenuItems = healthMenu({ href: '#' });

const collapsedLabels: Record<string, string> = {
  'Minu töölaud': 'Töölaud',
  'Vastuvõtud ja saatekirjad': 'Visiidid',
  'Retseptid ja meditsiiniseadmed': 'Retseptid',
  'Minu tervise ajalugu': 'Ajalugu',
  'Hammaste tervis': 'Hambad',
  Vaktsineerimine: 'Vaktsiinid',
  'Tervisetõendid ja -\u2060deklaratsioonid': 'Tõendid',
  'Minu seaded': 'Seaded',
};

// The same menu, with shorter labels for the collapsed rail.
export const exampleShortLabelMenuItems: SideNavItemProps[] = exampleHeaderFooterMenuItems.map((item) => ({
  ...item,
  collapsedLabel: collapsedLabels[item.children as string],
}));

export const exampleLogInMenuItems: SideNavItemProps[] = [
  { href: '#', children: 'Vastuvõtu aja broneerimine', icon: 'event' },
  { href: '#', children: 'Kõik teenused', icon: 'medication' },
  { href: '#', children: 'Töövõime', icon: 'business_center' },
];

export const exampleSlotMenuItems: SideNavItemProps[] = [
  { href: '#', children: 'Raportid', subHeading: 'Analüüs', icon: 'dashboard' },
  { href: '#', children: 'Kokkuvõte', icon: 'event' },
  { href: '#', children: 'Projektid', subHeading: 'Halda', icon: 'medication' },
  { href: '#', children: 'Kliendid', icon: 'account_circle' },
  { href: '#', children: 'Kasutajad', icon: 'dentistry' },
  { href: '#', children: 'Arved', icon: 'vaccines' },
  { href: '#', children: 'Integratsioonid', icon: 'content_paste' },
];

const withCollapsedLabel = (items: SideNavItemProps[]): SideNavItemProps[] =>
  items.map((item) => (item.children === 'Minu töölaud' ? { ...item, collapsedLabel: 'Töölaud' } : item));

export const exampleCollapsedMenuItems = withCollapsedLabel(exampleThirdLevelMenuItems);

export const exampleCollapsedMenuItemsLinks = withCollapsedLabel(exampleThirdLevelMenuItemsLinks);

// Same as `exampleThirdLevelMenuItems`, with small text in the secondary sidenav.
export const exampleThirdLevelMenuItemsSmall: SideNavItemProps[] = exampleThirdLevelMenuItems.map((item) =>
  item.subItems ? { ...item, subItemsTextSize: 'small' } : item
);

// Same menu, but the last item has subitems.
export const exampleBottomItemWithSubItems: SideNavItemProps[] = [
  ...exampleCollapsedMenuItems.slice(0, -1),
  {
    children: 'Minu seaded',
    icon: 'settings',
    subItems: [
      { href: '#', children: 'Profiil' },
      { href: '#', children: 'Teavitused' },
      { href: '#', children: 'Volitused' },
    ],
  },
];
