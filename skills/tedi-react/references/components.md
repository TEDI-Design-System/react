# Discovering Components

**This is a discovery guide, not a component snapshot.** The roster and the exact props change
every release, so this file does not enumerate them. It tells you where to read the always-current
catalog, and then documents the behaviour that reading the types _won't_ tell you.

Read in this order:

1. **The manifest**: the generated catalog. What exists, what it's for.
2. **The `.d.ts`**: the exact prop surface of the one component you're using.
3. **[Behaviour the types don't tell you](#behaviour-the-types-dont-tell-you)**: the traps, below.

Everything in steps 1 and 2 lives in the consumer's own `node_modules`, so it is version-exact by
construction and needs no network. Reach for GitHub or Storybook only when there is no install to
read (see SKILL.md → Authoritative Sources).

## Two namespaces

`@tedi-design-system/react` ships components under two entry points:

- **`/tedi`**: TEDI-Ready components. Production-grade, stricter rules. **Prefer these.**
- **`/community`**: Community/extended components. Relaxed linting, not a reference for TEDI patterns.

Several Community components are **deprecated** in favour of TEDI-Ready equivalents, and the set
with no TEDI-Ready alternative shifts over time. Don't rely on a memorised list. The manifest's
`status` field and the component's JSDoc carry the current deprecation state.

## 1. Enumerate: the generated manifest

```
node_modules/@tedi-design-system/react/component.manifest.json
```

This is the authoritative machine-readable catalog of TEDI-Ready components. It is **generated**
from the source tree (`npm run design:build` in the library repo) and guarded by a drift test, so
unlike a hand-written list it cannot silently fall behind the code. Shape:

```json
{
  "import": "@tedi-design-system/react/tedi",
  "components": [
    {
      "id": "buttons/card-button/card-button",
      "name": "CardButton",
      "category": "buttons",
      "sourcePath": "src/tedi/components/buttons/card-button/card-button",
      "status": [],
      "description": "Polymorphic interactive wrapper that turns a single Card into a clickable button or navigation link.",
      "keyProps": ["as", "children", "onClick"]
    }
  ]
}
```

Use it to answer "what is there / which component do I want", by `description` and `category`:

```bash
M=node_modules/@tedi-design-system/react/component.manifest.json
# the whole catalog, one line each
python3 -c "import json,sys;[print(f\"{c['name']:24} {c['category']:14} {c['description']}\") for c in json.load(open(sys.argv[1]))['components']]" $M
# which component handles a concern?
python3 -c "import json,sys;[print(c['name'],'-',c['description']) for c in json.load(open(sys.argv[1]))['components'] if 'step' in c['description'].lower()]" $M
# anything deprecated or otherwise flagged
python3 -c "import json,sys;[print(c['name'],c['status']) for c in json.load(open(sys.argv[1]))['components'] if c['status']]" $M
```

`keyProps` is the 2–5 props you'll most likely need, not the full set. `description` is one line.
Neither is a substitute for step 2: never write a prop you have not seen in the types.

**If the manifest is absent** (older installed version), fall back to the barrel export
`node_modules/@tedi-design-system/react/src/tedi/index.d.ts`: one `export *` line per component,
which is still an authoritative roster, just without descriptions.

## 2. Read the real props: the shipped `.d.ts`

The package publishes a per-component `.d.ts` tree with **JSDoc preserved**, including defaults and
worked examples. Resolve a component's types from its manifest `sourcePath`:

```
node_modules/@tedi-design-system/react/<sourcePath>.d.ts        # most components
node_modules/@tedi-design-system/react/<sourcePath>/index.d.ts  # directory-index components
```

Try the first; if it doesn't exist, the component is a directory barrel and the second one does.
(As of writing, roughly a third are the directory shape: `Table`, `Card`, `Grid`, `TopNav`,
`Carousel`, `List`, `EmptyState`, …)

Two things to expect when reading them:

- **Props are inherited.** Interfaces routinely `extends BreakpointSupport<...>`, `FormFieldLabelProps`,
  `TextFieldProps`, `ButtonProps<C>`. The full surface spans the `extends` chain, not one
  interface. `Button`'s own file, for instance, is a three-line re-export, and its props live in
  `button-content.d.ts`.
- **The JSDoc is the spec, and it is usually generous.** `table.d.ts` alone carries defaults,
  rationale, and runnable examples. Read it before reaching for any other source.

Storybook (`storybook.tedi.ee`) renders these same types as args tables with resolved defaults.
Convenient for a human, but it tracks `main`, so the installed `.d.ts` wins on any disagreement.

## Category map

Categories under `src/tedi/components/` (the manifest's `category` field): `base` · `buttons` ·
`content` · `filter` · `form` · `layout` · `loaders` · `misc` · `navigation` · `notifications` ·
`overlays` · `tags`. Useful for orientation; the manifest is the list.

## Capability patterns

Components opt into shared capabilities: polymorphic `as`, per-breakpoint prop overrides,
`forwardRef`, and compound sub-components (`Card.Header`, `Dropdown.Item`). See
**SKILL.md → Component Patterns** for how each works; the types tell you which a given component
supports.

## Behaviour the types don't tell you

Props, defaults and enum members are all in the `.d.ts`, so go read them. What follows is the
opposite: behaviour that is invisible in the type signature, contradicted by it, or spread across
files. This is the part of this document worth maintaining by hand.

### Picking the right component

- **`DateField` / `TimeField`, not `Calendar` / `TimePicker`.** The latter two are lower-level
  primitives. Reach for them only for an always-visible inline calendar or time selector
  (scheduling grid, availability picker), or when building a custom control on top.
- **`VerticalStepper` for desktop, `CardStepper` for mobile.** They're a pair; swap on a breakpoint
  via `useBreakpoint`. `CardStepper` renders the full list in a `Sheet` as a `VerticalStepper`.
- **`OptionContent` is a template, not an item.** It has no role, click or focus handling by design.
  It must go inside an interactive parent (`DropdownItem`, a `Select` option) that owns the role,
  selection and keyboard handling.
- **`Sheet` is the bottom sheet; `Modal` is the centred dialog.** Reach for `Sheet` on mobile-first
  surfaces — it anchors to the bottom and adds a drag handle, snap points and collapse-to-header that
  `Modal` has no concept of. It is bottom-only by design (no side/drawer variant).
- **`TableCard` is `Table`'s readable mobile form.** Below a breakpoint, render a list of
  `TableCard` (each row a stacked `<dl>` of label / value pairs with its own title / status /
  actions) instead of collapsing columns; swap via `useBreakpoint` + `isBreakpointBelow(bp, 'md')`.
- **`useScrollSpy` over a hand-written `IntersectionObserver` for `TableOfContents`.** The TOC is
  controlled via `activeId`; `useScrollSpy({ ids, scrollContainer, offset })` returns that id plus
  `scrollToSection(id)` for the item links' click handlers. Sections are looked up when `ids` changes,
  so add an id only once its section is rendered, and pass a scroll container from callback-ref
  state rather than `ref.current`.
- **`Rating` is a native `radiogroup`, not a decorative widget.** It renders real radios, so it's
  keyboard-navigable (arrow keys) and form-submittable like any radio group.

### Composition constraints

- **`CardButton` wraps exactly one `Card`.** Avoid nested interactive elements inside it, or you get
  a button inside a button.
- **`Collapse`'s `title` does not toggle.** Only the chevron button does. The title is a sibling of
  the button, not inside it, precisely so it can hold its own links and buttons. Pass
  `fullRowToggle` to make the whole header row a mouse target (the chevron stays the keyboard and
  screen-reader control, and clicks on interactive elements inside the title still work).
  _Note: `collapse.tsx`'s JSDoc on `title` claims it is "rendered inside the toggle button". That
  is wrong; trust this entry._
- **`TopNav` top-level items either link or toggle.** `href` for a link; omit `href` and pass
  `submenu` for a mega-menu parent. Don't pass an anchor parent to `submenu`, because the mega-menu
  renders below the trigger, not inside it. Only one mega-menu is open at a time.
- **`CardStepper` takes steps two ways**: compound `CardStepper.Step` children or the `steps` data
  prop. Children win when both are given.
- **`TableOfContents.Item` children must be direct children.** Don't wrap them in another
  component. Pass `underline={false}` on the `Link` inside an item to match the design.
- **`Sheet` is a compound with an auto-wired title.** Compose `Sheet.Trigger` / `.Content` /
  `.Header` / `.Body` / `.Footer` / `.Closer`. `Sheet.Header`'s `title` is wired to the dialog's
  `aria-labelledby` for you; set `Sheet.Content`'s `aria-label` only when there is no visible title.
- **`Sheet.Group` lets open sheets share navigation.** Headers gain arrows and a position indicator
  when at least two sheets are open. Arrows wrap in opening order. Closing the active sheet selects
  the next sheet, or the previous one if it was last. Switching preserves each open sheet's body
  and collapsed state. A docked sheet in a group leaves the page interactive so another can open.
- **`Sheet`'s `keepMounted` preserves state, invisibly.** By default the panel is removed from the
  DOM when closed; `keepMounted` keeps it mounted-but-`hidden`, so form values and scroll position
  survive a close→reopen. Nothing in the type signals that state-preservation difference — and the
  kept panel is inert while closed, not just off-screen.
- **`Sheet` `snapPoints` resize the panel; they don't translate it.** With `snapPoints={[0.4, 0.9]}`
  the bottom sheet's height _is_ the active snap, so the body scrolls and the footer stays visible at
  every rest position, and dragging below the lowest snap dismisses. `collapsible` is the lighter
  relative: it peeks the sheet down to just its header (toggled by the `CollapseButton`). From that
  peek the drag handle is direction-sensitive — drag up to expand, swipe down to dismiss.
- **`Sheet.Content`'s `radius` drives both the panel and header corners.** `radius="card" | "none" |
"default"` overrides the top-corner radius via a single `--tedi-sheet-radius` variable the panel
  and header both read, so it's a sheet-level concern, not a `Sheet.Header` prop — and the panel's
  `overflow: hidden` clips to its own radius, so a header-only override would be invisible anyway.
  It's breakpoint-aware (`radius="none" md={{ radius: 'card' }}`); for any value outside the three
  keywords, set `--tedi-sheet-radius` through `style`.
- **`Checkbox` / `Radio` pair with `Checkbox.Group` / `Radio.Group`.** The `.Group` owns selection
  (`value` / `onChange`) and the shared props (`variant`, `size`, `name`); items inside inherit
  `name` and auto-generate their `id`, so don't hand-wire those. `variant="card"` + `layout`
  (`separated` / `segmented`) switches to the card styling, and `Checkbox.Group`'s `indeterminateCheck`
  adds a select-all whose checkbox shows the indeterminate ("some selected") state.
- **`Dropdown.Header` / `.Footer` / `.Group` go inside `Dropdown.Content`.** The header (e.g. a
  search field) and footer (e.g. "Log out") render outside the menu and outside the `maxHeight`
  scroll area, so they stay in place. They are only recognised as direct children of
  `Dropdown.Content`, or inside a fragment there; wrapped in another component they are treated as
  items. With a header, opening focuses its first control instead of an item (a non-modal dropdown
  open from its first render takes no focus at all), and ArrowDown / ArrowUp move between it and the
  first item. `Dropdown.Group` takes a `label` that is shown as the title and names the group; item
  `index` values keep counting across groups.
- **`Dropdown.Item` `indent` is a nesting level, not a length.** Each level adds 32px; in
  `variant="tree"` each level is 1rem, because the connector branch takes the rest. A `Checkbox` /
  `Radio` child becomes the menu item itself (`menuitemcheckbox` / `menuitemradio`) and keeps the
  dropdown open when toggled, so don't add `asChild` or `closeOnSelect={false}` for it.
- **`TableOfContents`'s `scrollActiveIntoView` needs a scroll container to do anything.** It keeps
  the active row visible as `activeId` changes, but only ever scrolls the TOC's _own_ scroll area —
  never the page. That area is the sticky card (`sticky` is on by default) or, when `sticky={false}`,
  a scrollable wrapper _you_ put around the component. With neither, there's nothing to scroll and the
  prop is a no-op. It reacts only to genuine `activeId` transitions (not the initial render), scrolls
  the active row itself (not its expanded children), plus the heading for the first item, and
  respects `prefers-reduced-motion`.
- **`TableCard`'s `collapsible` needs a `title`.** The header becomes the disclosure toggle; `rows`,
  `summary` and `children` collapse together while the `actions` footer stays visible. `layout`
  (`horizontal` key/value vs `vertical` stacked) and the column / grid props are breakpoint-aware.
- **Put `TableCard`s directly inside `TableCardStack` to join them.** The stack merges the borders of
  its direct child cards only, so a wrapper element around a card keeps it separate. Do not add
  spacing between the children.

- **`SideNav` takes its menu as data and its header and footer as slots.** Items go in `navItems`
  (up to three levels through `subItems` / `subItemGroups`); `header` and `footer` take a
  `SideNav.Header` and a `SideNav.Footer`.
- **`isCollapsible` with `isCollapsed` makes the `SideNav` collapse controlled.** The toggle then
  only calls `onCollapseToggle`; the nav changes when you pass the new `isCollapsed`, so without
  that handler it never does. For an uncontrolled nav pass `isCollapsible` with `defaultCollapsed`.
  `isCollapsed` alone is the deprecated form and only sets the starting state.

### Responsive behaviour that isn't a prop

- **`SideNav`'s secondary sidenav exists only in the desktop layout.** On the collapsed rail an
  item's sub-items, and on the expanded nav a second-level item's third level, open in a panel
  beside the nav. Below `mobileBreakpoint` the nav is the drill-in mobile menu, which has no
  secondary sidenav and no collapse toggle, so `subItemsTextSize`, `subItemsDivided` and
  `subItemsShowTitle` have no effect there.
- **Wide `Table`s already scroll.** The Table wraps itself in an `overflow-x: auto` container, so
  horizontal scrolling needs no props. There is deliberately **no** `responsive` prop, so compose a
  stacked layout at the call site if you want one.
- **Per-breakpoint carousel controls need `ShowAt` / `HideAt`.** `Carousel.Navigation` and
  `Carousel.Indicators` are context consumers, so to show dots on mobile and arrows on desktop you
  wrap them in the layout helpers (which unmount rather than hide). `slidesPerView` and `gap` are
  themselves breakpoint-aware and take a per-breakpoint object.
- **`Accordion` icon-cards restack, not resize.** Below `md`, items with `showIconCard` put the
  icon-card _above_ the header instead of in a left column; both won't fit side-by-side on a phone
  without truncating one of them.
- **`DateField`'s `numberOfMonths` is clamped to 1 below `md` in the popover** but kept in the
  modal, where months stack vertically.

### Form field details

- **Native input attributes go through `input`, not the top level.** `type`, `autoComplete`, `min`,
  `maxLength` and friends are not TextField props. Pass `input={{ type: 'password',
autoComplete: 'current-password' }}`. There is no `PasswordField`; a password field is a
  `TextField` with `input={{ type: 'password' }}`. The `input` prop's own JSDoc ("Additional
  attributes for the input element") does not tell you this is the _only_ route.
- **`Textarea`, not `TextArea`.** Renamed; the old casing is gone.
- **`showClearOnInteraction` reveals the clear (×) only on hover/focus/active** (keyboard focus
  included), once the field is clearable and filled — instead of showing it whenever there's a value.
  It's a top-level prop on `TextField`, `Textarea`, `Search`, `MultiValueField` and `Select`; on
  `DateField` / `TimeField` / `DateTimeField` pass it via
  `inputProps={{ showClearOnInteraction: true }}`. On `Select` it _also_ needs
  `isClearIndicatorVisible` (Select hides it by default).
- **File rejections are observable.** A file failing `accept` or `maxSize` surfaces a localised
  message whether it was dragged or picked, and `onChange` fires even for a fully-rejected drop
  (with the unchanged list), so single-file rejections aren't silent. Don't re-implement validation
  to detect them.

### Accessibility that props alone won't get right

- **Icon-only `Table.HeaderButton` requires `aria-label`.** With visible `children` the text
  supplies the accessible name and `aria-label` is optional (still worth passing for a richer name).
  An icon-only button (a filter trigger, say) has no text and _must_ have one.
- **Put the column label inside `Table.HeaderButton`.** It renders `children` before the icon so
  the whole "label + icon" area is one sort target. An icon-only toggle next to inert text is the
  wrong shape.
- **Set `meta.label` on a column whose header is blank or not plain text** (an actions column,
  say). It names the header for screen readers. Without it a blank header has no name, and the
  filter, column drag-handle and column-reorder labels and announcements fall back to the column id,
  a developer string such as `'actions'` (the filter and announcements get `''` when the header is
  an empty string). Sort names come from your `Table.HeaderButton`, not from `meta.label`.
- **Table filter validation goes through `TextField`'s `invalid` + `helper`**, never a custom
  red-bordered div, which is the only WCAG 3.3.1-compliant path. The label keys
  `table.filter.validation.min-length` and `table.filter.validation.no-spaces` already exist in the
  LabelProvider. Max-length and pattern rules belong on `TextField` directly via the native
  attributes.
- **Announce "no results" with `emptyStateRole="status"`** when a filter can empty the table.
- **Set `meta: { rowHeader: true }` on the column that identifies a row** (a name, say). Its cells
  render as `<th scope="row">`, so screen readers announce that value as row context. Give row
  action buttons the same context, e.g. `Muuda<span className="sr-only"> {row.original.name}</span>`.
- **Keep a `SideNav` item's `collapsedLabel` a recognisable part of its `children`.** On the
  collapsed rail the accessible name is the full text when it already has the short label as a
  whole word ("Tervise ajalugu" for "Ajalugu"), and otherwise the short label followed by the full
  text ("Tõendid, Tervisetõendid"), so voice control matches what shows. That holds for string `children` only:
  with JSX `children` the name is whatever the rail shows. Give `SideNav.FooterCollapsedItem` an
  `aria-label` that starts with its visible text for the same reason.
- **Give the page an element with `id="main-content"`** when using the default `SkipLinks` link.
- **Give a stepper's `<nav>` an `aria-label`.** `VerticalStepper` and `CardStepper` both render a
  landmark; unnamed landmarks are noise when a page has more than one.
- **Don't signal state by colour alone**, and give every sort, pagination, expansion and reorder
  control a name. These outlive any specific prop.

### Browser and data caveats

- **`List.Item`'s `value` needs Safari 17.2+** to reseed the visible counter. Older browsers keep
  sequential numbering. The numbers are a CSS counter, which is also why `List` reseeds it for
  `start` / `reversed` and why `style` is not forwarded to the element.
- **`reorderableRows` doesn't mutate your data.** It emits
  `onRowDrop({ fromId, toId, fromIndex, toIndex })` on every move (keyboard included) and expects
  you to apply it and pass the new array back. Stepping through several moves requires applying
  each emit.
