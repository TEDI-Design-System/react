# Create TEDI React Storybook Stories

Target: the component given in the task.

## Workflow

### 1. Understand the Component

1. Read the component's `.tsx` to understand all props, types, and variants.
2. **Figma is the source of truth for stories.** If the component or its stories file contains a Figma link, use the Figma MCP server to fetch the design. If no link exists, ask the user for one.
3. **Match the other library.** TEDI React and TEDI Angular show the same stories for a component: same names and order, same example content, and the same example widths (Figma's, such as 400px for a form field). If TEDI Angular (`../angular/src/tedi/components/`) already has the stories, follow them. If you add or change a story, make the same change there, or list what is missing in the PR description. Stories may differ only where the APIs do (Angular's reactive forms story, for example); say so in the story's docblock.

### 2. Map Figma Sections to Stories

**Stories must match Figma 1:1 in order and naming.** Each distinct section/example in the Figma component page becomes a named story export:

| Figma section | Story export name |
|---|---|
| "Default" | `Default` |
| "With icon" | `WithIcon` |
| "With dropdown" | `WithDropdown` |
| "With status" | `WithStatus` |
| States showcase (default, hover, active, focus, disabled) | `States` |

Rules:
- **Same order** — export stories in the same top-to-bottom order as they appear in Figma.
- **Same examples** — reproduce the exact content/data shown in Figma (labels, placeholder text, number of items). Do not invent different example data.
- **Same variants** — if Figma shows 3 tabs with specific labels, use those exact labels.
- **States story** — if Figma has a states showcase (showing default, hover, active, focus, disabled side by side), create a `States` story that renders all states together using `storybook-addon-pseudo-states` parameters:
  ```tsx
  export const States: Story = {
    render: () => (
      <Row gutter={3}>
        <Col width="auto"><ComponentName>Default</ComponentName></Col>
        <Col width="auto"><ComponentName>Hover</ComponentName></Col>
        <Col width="auto"><ComponentName>Active</ComponentName></Col>
        <Col width="auto"><ComponentName>Focus</ComponentName></Col>
        <Col width="auto"><ComponentName disabled>Disabled</ComponentName></Col>
      </Row>
    ),
    parameters: {
      pseudo: {
        hover: '[data-name="component"]:nth-of-type(2)',
        active: '[data-name="component"]:nth-of-type(3)',
        focusVisible: '[data-name="component"]:nth-of-type(4)',
      },
    },
  };
  ```

- **Composition, not inline styles.** Lay out examples with core utility classes (`flex`,
  `align-items-center`, `gap-3`) or `Row`/`Col`, never `style={{ ... }}`. Compose with the TEDI
  components the Figma example instances (a label/value pair is `TextGroup`). If the same layout keeps
  coming back, the component is missing a sub-component. Wide responsive content (tabs, tables) goes
  in a flex `div`, not a `Col`: a `Col` is a flex item with `min-width: auto`, so it can't shrink
  below its content and the component never gets a narrow width to collapse into.
- **Framing goes in decorators.** The width or card a story is framed in is not markup a consumer
  writes, so it must not reach "Show code". Add `decorators: [fieldWidth]` or
  `[fieldWidth, exampleCard]` (`form/file-upload/examples/property-table`) to the story, and set
  `parameters: { docs: { source: { excludeDecorators: true } } }` on the meta. A story passes a class
  from the stories' own stylesheet only to demonstrate a class prop such as `zoneClassName`: the
  class is the consumer's to define, so the hand-written snippet shows the same rule.
- **No component machinery in a stories file.** If a story needs hand-written ARIA wiring, keyboard
  handling, overlay positioning or focus management, the component is missing that behaviour. Raise
  it instead of building it in the story: stories have no tests or API review. Never put a code
  snippet in `docs.source` that you haven't run.

### 3. Determine the Story Category

Map the component path to the Storybook title:

| Component path | Story title prefix |
|---|---|
| `src/tedi/components/form/` | `TEDI-Ready/Components/Form/` |
| `src/tedi/components/buttons/` | `TEDI-Ready/Components/Buttons/` |
| `src/tedi/components/overlays/` | `TEDI-Ready/Components/Overlays/` |
| `src/tedi/components/navigation/` | `TEDI-Ready/Components/Navigation/` |
| `src/tedi/components/content/` | `TEDI-Ready/Content/` (no `Components/` segment) |
| `src/tedi/components/layout/` | `TEDI-Ready/Layout/` (no `Components/` segment) |
| `src/tedi/components/base/` | `TEDI-Ready/Base/` (no `Components/` segment) |
| Other category | `TEDI-Ready/Components/<Category>/` |

**Note:** the `Content`, `Layout`, and `Base` groups sit directly under `TEDI-Ready/` — they skip the `Components/` segment. Check sibling stories in the same folder before picking a title.

### 4. Create the Stories File

Follow this structure:

```tsx
import { Meta, StoryFn, StoryObj } from '@storybook/react';

/**
 * <a href="https://www.figma.com/design/..." target="_BLANK">Figma ↗</a>
 */

export default {
  title: 'TEDI-Ready/Components/Category/ComponentName', // or 'TEDI-Ready/<Content|Layout|Base>/ComponentName' for those groups
  component: ComponentName,
  subcomponents: { /* sub-components if compound — also wire live controls, see §5 */ } as never,
  parameters: {
    status: { type: [{ name: 'breakpointSupport', url: '...' }] },
    design: { type: 'figma', url: 'https://www.figma.com/...' },
    controls: { exclude: ['sm', 'md', 'lg', 'xl', 'xxl'] },
  },
} as Meta;

type Story = StoryObj;
```

**Figma link (TEDI file only).** Add the JSDoc link and `parameters.design` only when the design is in
the TEDI Figma file (`figma.com/design/jWiRIXhHRxwVdMSimKX2FF/...`). A design in another team's or
project's Figma file can't be opened by readers of the docs, so that story gets neither.

### 5. Compound Components — Live Subcomponent Controls

Storybook's Controls panel only binds live controls to the story's primary `component`.
Sub-components declared via `subcomponents` render a **documentation table** in autodocs but
get **no interactive controls**. For any compound/composition component (`Card.Header`,
`Modal.Content`, `Dropdown.Item`, …) use the shared helper at
`.storybook/subcomponent-controls.ts` so the sub-component's props become real controls.

**Use it whenever a new component uses composition** (a primary that renders dot-notation
sub-components) **and the sub-component exposes props the parent does not.**

Three exports:
- `subcomponentArgTypes(Component, { category, prefix, exclude?, include? })` — reads the
  sub-component's `__docgenInfo` and returns namespaced `argTypes` (keys like `content__width`)
  that render as live controls grouped under `category`.
- `getSubcomponentProps(args, prefix)` — in `render`, collects the namespaced values back into a
  props object to spread onto the sub-component.
- `getPrimaryComponentProps(args)` — returns the non-namespaced args (the primary component's own props).

**Always fold these controls into the primary/`Default` story — never create a separate
`Playground` story.** The primary story is what autodocs binds its `<Controls>` block to.

```tsx
import { getPrimaryComponentProps, getSubcomponentProps, subcomponentArgTypes } from '../../../../../.storybook/subcomponent-controls';

export const Default: StoryObj = {
  argTypes: {
    ...subcomponentArgTypes(Card.Header, { category: 'Card.Header', prefix: 'header', exclude: ['children'] }),
    ...subcomponentArgTypes(Card.Content, { category: 'Card.Content', prefix: 'content', exclude: ['children'] }),
  },
  render: (args: Record<string, unknown>) => (
    <Card {...getPrimaryComponentProps<CardProps>(args)}>
      <Card.Header {...getSubcomponentProps(args, 'header')}>
        <Heading element="h3">Card title</Heading>
      </Card.Header>
      <Card.Content {...getSubcomponentProps(args, 'content')}>Description</Card.Content>
    </Card>
  ),
};
```

Rules:
- **One unique `prefix` per sub-component** in a story (it namespaces the args).
- **Exclude noise** — always exclude `children`; also exclude raw passthroughs and complex/internal
  props that don't make good knobs (`aria-*`, `initialFocus`, ref-like or object props such as
  `titleProps`/`closeProps`). Use `include: [...]` instead when only a few props are worth surfacing.
  Breakpoint keys (`xs`–`xxl`, `defaultServerBreakpoint`) and `style`/`ref`/`key` are excluded automatically.
- **Config/array-driven components** (a primary that takes an `items` array rather than JSX children,
  e.g. `ChoiceGroup`, or a repeated child like `Dropdown.Item`) still work: surface the sub-component's
  controls, then merge the flattened props into one representative item so the effect is visible:
  ```tsx
  const itemProps = getSubcomponentProps<Partial<ItemProps>>(args, 'item');
  // ...spread onto the middle item / every items[] entry
  ```
- **Skip it when the sub-component shares its entire prop surface with the parent.** If the
  sub-component has no distinct props (e.g. `TextGroup.List` exposes the same `type`/`labelAlign`/
  `labelWidth` as `TextGroup`), the generated controls only duplicate the parent's and render dead
  when the parent isn't on screen — make `Default` a plain single-component playground instead.

### 6. Story Checklist

- [ ] Every Figma section has a corresponding story export, in the same order
- [ ] Example content (labels, data, item count) matches Figma exactly
- [ ] Stories match the other library's (React/Angular): same names, order, examples and widths, unless the API differs
- [ ] `Default` story has all controls wired up via `args`
- [ ] Compound component? Sub-component props are live controls on the primary story via `subcomponentArgTypes` (not a separate `Playground`)
- [ ] States story covers all visual states shown in Figma (default, hover, active, focus, disabled)
- [ ] Controlled example included if the component is a form control
- [ ] Example `ariaLabel`/`aria-label`/`label` values name the content only, never the role or the state ("Main", not "Main navigation"; "Notifications", not "Toggle button"). Consumers copy them, and the screen reader announces role and state itself
- [ ] Figma link is in the meta `parameters.design` and in the JSDoc comment above `export default`,
      and only when it points to the TEDI Figma file (see section 4)
- [ ] When multiple instances of the same component appear in one story, use unique IDs per instance to avoid conflicts
- [ ] Component has a `VisualTest` story? Every new visual story adds its variant there too, unless it keeps its own snapshot (`play` function, open overlay, scrolling, sticky / fixed positioning; see §9)
- [ ] Use `CardContent` with `padding` prop to add content padding in story examples (components should not hardcode content padding)
- [ ] No inline `style` in story markup, and no story docblock that restates what renders (see section 8)
- [ ] Disabled, loading, error and empty states the component supports have a story, even if Figma omits them; place these after the Figma-ordered stories

### 7. Parameters Convention

```tsx
parameters: {
  status: { type: [{ name: 'breakpointSupport' }] },
  design: { type: 'figma', url: 'figma-url-here' },
  controls: { exclude: ['sm', 'md', 'lg', 'xl', 'xxl'] },
  pseudo: { hover: true },  // for pseudo-state stories
}
```

### 8. Prose: default to none

The bar for a story docblock is **"is this invisible in the rendered story?"** A story that looks like
what its name says (`Disabled`, `WithIcon`) needs no docblock. Add one only for behaviour the reader
can't see: a state that appears after an interaction, a prop with no visible effect. One sentence, two
at most. Don't compare to other components, describe internal wiring, or restate the story name. The
meta docblock holds the Figma link and only what a consumer can't learn from the types.

Prop descriptions in the controls table come from the props' JSDoc, so fix them there
([best-practices.md → Comments and JSDoc](best-practices.md#comments-and-jsdoc)), not in `argTypes`.

### 9. Chromatic Snapshots (`VisualTest`)

Chromatic bills per story, not per pixel. A simple component therefore keeps its snapshots in one
hidden `VisualTest` story instead of one per docs story.

- **Meta** sets `chromatic: { disableSnapshot: true }` in `parameters`, so docs stories are not snapshotted.
- **`VisualTest`** comes after the docs stories. It has `tags: ['!dev', '!autodocs']` (hidden from
  sidebar and docs, still run by Chromatic and the test-runner; never add `!test`) and
  `parameters: { chromatic: { disableSnapshot: false, viewports: VISUAL_TEST_VIEWPORTS } }`. It
  renders every visual variant of the docs stories, each block under a bold `Text` label.
  `VISUAL_TEST_VIEWPORTS` (375 and 1200) captures every block at mobile and desktop width, because
  core changes tokens (text, buttons, form fields, cards) below 48rem as well as layouts at
  breakpoints.
- **Reuse the docs stories, never copy them**, so a later change to a docs story reaches Chromatic.
  Render a docs story with `<VisualTestStory story={X} />` from `.storybook/visual-test-story`:
  pass `component={Component}` for an args-only story, and `props={{ 'aria-label': '…' }}` to give
  a repeated landmark a unique label. It throws when a story has nothing to render. Where ids
  collide, extract the story's markup into a template with an `idPrefix` prop and render that.
- **Separate snapshots** stay separate: stories that need a `play` function, an open overlay,
  JS-driven animation (timers, intervals), scrolling, a fullscreen layout or sticky/fixed
  positioning. Give them `chromatic: { disableSnapshot: false }` and keep them out of `VisualTest`;
  add `viewports: VISUAL_TEST_VIEWPORTS` only when such a story also changes at a breakpoint. Breakpoints alone
  are not a reason for a separate snapshot. Chromatic does not pause JS
  timers, so a timer-driven story starts from a fixed value and skips its timer when
  `isChromatic()` (from `chromatic/isChromatic`) is true.
- **CSS animations are fine in `VisualTest`**: Chromatic pauses them before capture, so a `Spinner`
  or a loading state snapshots deterministically.
- **Behaviour-only stories** (form integration, a controlled-state demo, deep links) opt out with
  `parameters: { visualTest: false }`. A story that only seems to look like another block still
  gets its own block, so a later change to it reaches Chromatic.
- **Unique within the story**: every `id`, `htmlFor`, `aria-labelledby` and radio `name`, and an
  `aria-label` on each repeated landmark. Pass an id prefix into shared templates.
- **Pseudo states** target selectors that only match inside their block, e.g.
  `hover: ['#vt-states-Hover', '#vt-inverted-Hover']`.
- **Inverted variants** sit on `<Card background="brand-primary" borderless>`, since story `globals`
  apply to the whole composite.

```tsx
/** Chromatic snapshot for Button: add every new visual variant here too. */
export const VisualTest: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: {
    chromatic: { disableSnapshot: false, viewports: VISUAL_TEST_VIEWPORTS },
    pseudo: { hover: ['#vt-primary-Hover'] },
  },
  render: () => (
    <VerticalSpacing size={2}>
      <VerticalSpacing size={0.5}>
        <Text modifiers="bold">Primary</Text>
        <TemplateColumn idPrefix="vt-primary-" visualType="primary" />
      </VerticalSpacing>
      <VerticalSpacing size={0.5}>
        <Text modifiers="bold">Responsive</Text>
        <VisualTestStory story={ResponsiveButton} />
      </VerticalSpacing>
    </VerticalSpacing>
  ),
};
```

**A new visual story on a component with `VisualTest` adds its variant to `VisualTest` too**;
otherwise Chromatic never sees it. A story that keeps its own snapshot (see above) is the exception. `.storybook/visual-test-coverage.spec.ts` (run by `npm run test`) fails when a docs story
has no block and no opt-out, or `VisualTest` lacks `VISUAL_TEST_VIEWPORTS`.

### 10. Verify

Run Storybook to visually confirm stories render correctly:
```
npm start
```

Check that:
- All stories appear in the correct category
- Story order matches Figma section order
- Example content matches Figma
- Controls work interactively
- No console errors
