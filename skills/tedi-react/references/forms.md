# Form Controls

TEDI form controls support both **controlled** and **uncontrolled** modes, following standard React patterns.

> The prop names, defaults, value shapes, and enum members in this file are **illustrative**: they
> teach the integration idiom, not the exact current API. Before relying on a specific prop, verify
> it against the control's shipped types in
> `node_modules/@tedi-design-system/react/src/tedi/components/form/`
> (see SKILL.md → Authoritative Sources).

## Available Form Controls

Orientation only. Verify the current roster against the installed package's barrel export
(`node_modules/@tedi-design-system/react/src/tedi/index.d.ts`):

| Component | Value Type | Key Features |
|-----------|-----------|--------------|
| TextField | `string` | Icon, clearable, size variants |
| Textarea | `string` | Character limit counter |
| NumberField | `number` | Min/max, step, suffix, increment buttons |
| Select | `ISelectOption \| ISelectOption[] \| null` | Async, multi-select, searchable |
| Checkbox | `boolean` (via onChange) | Indeterminate, `Checkbox.Group` (multi-select, select-all), card variant |
| Radio | `boolean` (via onChange) | `Radio.Group`, card variant, segmented layout |
| ChoiceGroup | `ChoiceGroupValue` | **Deprecated** — use `Radio.Group` / `Checkbox.Group` |
| Search | `string` | Search button, onSearch callback |
| Rating | `number` (1-based; `0` = none) | Star / number / icon scale, native `radiogroup`, `readOnly` summary/scale, breakpoint-aware `orientation`, `itemLabels` |
| DateField | `Date \| Date[] \| DateRange` | Single/multiple/range, manual input, min/max, native picker, clearable, breakpoint-aware |
| TimeField | `string` (`"HH:mm"`) | Wheel / grid picker, native fallback, stepMinutes, availableTimes, clearable |
| Filter | `boolean \| string \| string[]` | Pill-shaped toggle / dropdown filter — single, multi-select, custom panel; pairs with `FilterGroup` |
| FileUpload | `FileUploadFile[]` | Multi-file, validation (`validator`), loading states, `hint` / `error` / `success`, `showRestrictions` hint toggle |
| FileDropzone | `FileUploadFile[]` | Drag-and-drop, per-file validation (`validator`), `duplicates`, `uploadFolder`, `showFileSize`, `hint` / `error` / `success`, `showRestrictions` hint toggle |
| InlineEdit | wraps any control (generic `T`) | Edit-in-place wrapper: read view → control on click; commit on blur, cancel on `Escape`; optional edit icon |

## Controlled vs Uncontrolled

```tsx
// Controlled — you manage state
const [value, setValue] = useState('');
<TextField id="name" label="Name" value={value} onChange={setValue} />

// Uncontrolled — component manages state internally
<TextField id="name" label="Name" defaultValue="John" />
```

**Rule:** Every form component must accept both `value` (controlled) and `defaultValue` (uncontrolled).

## TextField

```tsx
import { TextField } from '@tedi-design-system/react/tedi';

<TextField
  id="email"
  label="Email"
  input={{ type: 'email' }}
  icon="mail"
  isClearable
  value={email}
  onChange={setEmail}
  helper={{ type: 'error', text: 'Invalid email' }}
  required
/>
```

Key props: `icon`, `isClearable`, `onClear`, `size` ('default' | 'small' | 'large'), `helper` (FeedbackTextProps), `hideLabel`, `readOnly`.

Native input attributes (`type`, `autoComplete`, `min`, `maxLength`, …) are **not** top-level props — pass them through the `input` prop: `input={{ type: 'password', autoComplete: 'current-password' }}`. There is no separate `PasswordField`; a password input is a `TextField` with `input={{ type: 'password' }}`.

## Select

```tsx
import { Select } from '@tedi-design-system/react/tedi';

// Single select
<Select
  id="country"
  label="Country"
  options={[
    { label: 'Estonia', value: 'ee' },
    { label: 'Finland', value: 'fi' },
  ]}
  value={selected}
  onChange={setSelected}
  isClearable
  isSearchable
/>

// Multi-select
<Select
  id="tags"
  label="Tags"
  options={tagOptions}
  multiple
  value={selectedTags}
  onChange={setSelectedTags}
  tagsDirection="stack"
/>

// Async select
<Select
  id="search"
  label="Search users"
  async
  loadOptions={(input, callback) => {
    fetchUsers(input).then(callback);
  }}
/>
```

## NumberField

```tsx
import { NumberField } from '@tedi-design-system/react/tedi';

<NumberField
  id="quantity"
  label="Quantity"
  value={qty}
  onChange={setQty}
  min={0}
  max={100}
  step={1}
  suffix="pcs"
/>
```

## DateField

Three modes (`'single'`, `'multiple'`, `'range'`) sharing one calendar popover. `selected`/`defaultValue`/`onSelect` adapt their value shape to the active mode (`Date`, `Date[]`, or `DateRange`). Manual text input is **off** by default — supply a `parseDate` to enable it.

```tsx
import { DateField } from '@tedi-design-system/react/tedi';

// Single date (controlled)
const [date, setDate] = useState<Date>();
<DateField id="birthdate" label="Birth date" selected={date} onSelect={setDate} required />

// Range with manual input parsing
<DateField
  id="period"
  label="Period"
  mode="range"
  selected={range}
  onSelect={setRange}
  parseDate={(value) => parseDateRange(value)}
  closeOnSelect={false}
/>

// Multiple dates (renders MultiValueField as the input)
<DateField id="appointments" label="Appointments" mode="multiple" selected={dates} onSelect={setDates} />
```

**Constraining the calendar** — every option also greys out the corresponding entries in the month / year header dropdowns:
```tsx
<DateField
  id="future-only"
  label="Pick a future date"
  disablePast
  maxDate={new Date(2030, 11, 31)}
  shouldDisableYear={(year) => year.getFullYear() === 2026}
/>
```

**Year dropdown range** — the header's year dropdown spans **100 years back and 20 forward** by default. Override with `minYear` / `maxYear` (e.g. a date-of-birth field):
```tsx
<DateField id="dob" label="Date of birth" minYear={1900} maxYear={2010} />
```

**Native picker on small screens** — uses `<input type="date">` below `md`, custom calendar from `md` up. Only valid with `mode="single"`:
```tsx
<DateField id="dob" label="Date of birth" useNativePicker md={{ useNativePicker: false }} />
```

**Custom display formatting**:
```tsx
<DateField
  id="iso"
  label="ISO date"
  formatDate={(d) => (d instanceof Date ? d.toISOString().slice(0, 10) : '')}
/>
```

**Calendar selection granularity** — `selectionLevel="months"` or `"years"` commits at a coarser level (useful for "pick a year" UIs):
```tsx
<DateField id="year" label="Year" selectionLevel="years" />
```

**Static header** — `monthYearSelectType="static"` renders the month/year as a plain, non-clickable label so users can only move via the prev/next nav (disables the month/year jump pickers). `'dropdown'` (default) and `'grid'` are the interactive options.

**Per-day status** — `dayStatus` overlays a `StatusIndicator` dot on matching days (e.g. availability). Return `{ type, label }` per day (or `null`); the `label` is folded into the day's `aria-label` since the dot is decorative:
```tsx
<DateField
  id="appointments"
  label="Appointment"
  dayStatus={(date) => (isBooked(date) ? { type: 'error', label: 'Fully booked' } : null)}
/>
```

**Clear button** — shown by default when the field has a value; set `clearable={false}` to hide it (e.g. required fields that must not be emptied). The same `clearable?: boolean` prop (default `true`, breakpoint-aware) exists on `DateField`, `TimeField`, and `DateTimeField`.
```tsx
<DateField id="dob" label="Date of birth" required clearable={false} />
```

**Forwarding to the inner input** — pass-through props (e.g. `helper`, `icon`):
```tsx
<DateField
  id="end"
  label="End date"
  inputProps={{
    helper: { type: 'hint', text: 'Leave empty for "ongoing"' },
  }}
/>
```

## TimeField

The value is always a `"HH:mm"` 24-hour string. The popover defaults to a wheel picker; set `availableTimes` to switch to a fixed-slot grid, or `useNativePicker` to drop the custom UI entirely.

```tsx
import { TimeField } from '@tedi-design-system/react/tedi';

// Wheel picker, 15-minute step
<TimeField
  id="meeting"
  label="Meeting time"
  value={time}
  onChange={setTime}
  stepMinutes={15}
  required
/>

// Constrain to predefined slots, render as a radio-button grid
<TimeField
  id="slot"
  label="Available slot"
  availableTimes={['09:00', '09:30', '10:00', '14:00', '15:30']}
  availableTimesVariant="grid-radio"
  value={slot}
  onChange={setSlot}
/>

// Native picker on mobile, custom wheel on desktop
<TimeField
  id="alarm"
  label="Alarm"
  useNativePicker
  md={{ useNativePicker: false }}
/>
```

For an always-visible time selector (e.g. side-by-side with a calendar, or inside a custom popover) use the lower-level `TimePicker` directly:

```tsx
import { TimePicker } from '@tedi-design-system/react/tedi';

<TimePicker value={time} onChange={setTime} stepMinutes={5} bordered={false} />
```

## Filter

Compact pill-shaped trigger for refining result sets. Renders one of four modes depending on
which props are present: **toggle** (no `options`/`children`), **single-select dropdown**
(`options`), **multi-select dropdown** (`options` + `multiselect`), or **custom dropdown
content** (`children`).

```tsx
import { Filter, FilterGroup } from '@tedi-design-system/react/tedi';

// Toggle
<Filter text="Active" selected={active} onSelectedChange={setActive} />

// Single-select — `preserveLabel` renders "Label: Selected value"
<Filter
  text="Service"
  options={serviceOptions}
  selectedValue={service}
  onSelectedValueChange={setService}
  preserveLabel
  showClear
  appendTo="body"
/>

// Multi-select with searchable + select all + clear
<Filter
  text="Hospitals"
  multiselect
  options={hospitalOptions}
  selectedValues={hospitals}
  onSelectedValuesChange={setHospitals}
  searchable
  showSelectAll
  showClear
  appendTo="body"
/>

// Custom dropdown content
<Filter text={periodLabel} selected={!!period} showClear onClear={() => setPeriod('')}>
  <Radio.Group label="Period" value={period} onChange={setPeriod}>
    {periodItems.map((item) => (
      <Radio key={item.value} value={item.value} label={item.label} />
    ))}
  </Radio.Group>
</Filter>
```

Group filters with `FilterGroup` to coordinate selection — radio-like by default, checkbox-like
when `multiselect`:

```tsx
<FilterGroup label="Status" value={status} onValueChange={setStatus}>
  <Filter text="All" value="all" />
  <Filter text="Active" value="active" />
  <Filter text="Done" value="done" />
</FilterGroup>

<FilterGroup label="Tags" multiselect values={tags} onValuesChange={setTags}>
  <Filter text="Urgent" value="urgent" />
  <Filter text="Review" value="review" />
</FilterGroup>
```

A `FilterGroup` without any of `value` / `defaultValue` / `values` / `defaultValues` /
`onValueChange` / `onValuesChange` / `label` / `multiselect` is **unmanaged** — children
behave as standalone toggles and the wrapper exists only for visual grouping.

Variants and customisation (concepts — check the Filter source/story for exact prop names, enum members, and defaults): primary/secondary visual variants and size options; `prepend` / `append` slots for icons or badges; the dropdown can be portalled out of the trigger's stacking context; and select-all / clear labels default to Estonian copy and are overridable.


## Checkbox & Radio

```tsx
import { Checkbox, Radio } from '@tedi-design-system/react/tedi';

// Single checkbox
<Checkbox
  id="agree"
  label="I agree to terms"
  value="agree"
  checked={agreed}
  onChange={(val, checked) => setAgreed(checked)}
/>

// Checkbox with indeterminate
<Checkbox id="all" label="Select all" value="all" indeterminate={someSelected} />
```

### Groups — `Radio.Group` / `Checkbox.Group`

Use the compound `Radio.Group` / `Checkbox.Group` for grouped inputs. The group owns
selection and shared props (`disabled`, `invalid`, `required`, `size`, `variant`, …);
children are composable `<Radio>` / `<Checkbox>` elements.

```tsx
// Radio group
<Radio.Group label="Size" value={size} onChange={setSize} helper={{ text: 'Choose one.' }}>
  <Radio value="sm" label="Small" />
  <Radio value="md" label="Medium" />
  <Radio value="lg" label="Large" />
</Radio.Group>

// Checkbox group (multi-select) with select-all
<Checkbox.Group label="Toppings" value={values} onChange={setValues} indeterminateCheck>
  <Checkbox value="cheese" label="Cheese" />
  <Checkbox value="ham" label="Ham" />
</Checkbox.Group>

// Card variant (primary/secondary) with icon + description
<Radio.Group label="Plan" variant="card" cardVariant="secondary" defaultValue="a">
  <Radio value="a" label="Basic" description="For individuals" icon="person" />
  <Radio value="b" label="Team" description="For teams" icon="group" />
</Radio.Group>

// Segmented cards (side-by-side, joined surface)
<Radio.Group label="View" variant="card" cardVariant="primary" layout="segmented" defaultValue="grid">
  <Radio value="grid" label="Grid" />
  <Radio value="list" label="List" />
</Radio.Group>

// Breakpoint-aware: cards on mobile, regular radios from md up
<Radio.Group label="Plan" variant="card" md={{ variant: 'default' }} defaultValue="a">
  <Radio value="a" label="Basic" />
  <Radio value="b" label="Pro" />
</Radio.Group>
```

> **Deprecated:** `ChoiceGroup` (item-array API) is deprecated in favour of `Radio.Group` /
> `Checkbox.Group`. Prefer the compound API for new code.

## Validation & Helper Text

All form controls accept a `helper` prop for feedback:

```tsx
<TextField
  id="email"
  label="Email"
  invalid={!!error}
  helper={error ? { type: 'error', text: error } : { type: 'hint', text: 'Enter your work email' }}
/>
```

Helper types: `'hint'`, `'error'`, `'valid'`.

Multiple helpers:
```tsx
<TextField
  id="password"
  label="Password"
  helper={[
    { type: 'hint', text: 'At least 8 characters' },
    { type: 'error', text: 'Password is too short' },
  ]}
/>
```

## File Upload

```tsx
import { FileUpload, FileDropzone } from '@tedi-design-system/react/tedi';

// Button-based upload (`maxSize` is in bytes — e.g. `5 * 1024 ** 2` for 5 MB)
<FileUpload
  id="docs"
  name="documents"
  label="Upload documents"
  accept=".pdf,.doc"
  multiple
  maxSize={5 * 1024 ** 2}
  files={files}
  onChange={setFiles}
  onDelete={handleDelete}
/>

// Drag-and-drop — `label` is the field label above the zone, `instructions` the sentence inside it
// (defaults to the localised "Drop files here, or click to browse")
<FileDropzone
  name="attachments"
  label="Application files"
  required
  accept=".pdf,.doc"
  multiple
  maxSize={10 * 1024 ** 2}
/>
```

**Feedback** — both take `hint`, `error` and `success` as separate strings instead of `helper` (deprecated here, mapped by its `type`). One validation message (the error, or the success while there is no error) renders above one hint; `error` joins the component's own rejection message and `hint` follows the restrictions hint. `invalid` marks the field invalid (red border, `aria-invalid`) without a message, for when the reason is shown elsewhere; prefer `error`, which says why:
```tsx
<FileUpload id="cv" name="cv" label="CV" accept=".pdf" hint="Sign the file before uploading." error={serverError} />
```

**Custom rules** — `validator` returns the reason a file is rejected, or nothing to accept it. It runs on every selected file alongside `accept`/`maxSize`, including files those two already rejected, so it may see a file of the wrong type or size. It is synchronous and only checks files picked after it is set; for a server-side check, set `isLoading` and then `isValid` on the file yourself. Its reason joins the error under the field, followed by the names of the files it rejected. The restrictions hint cannot describe the rule, so describe it in `hint`:
```tsx
<FileDropzone
  name="scan"
  validator={(file) => (file.size === 0 ? 'The file is empty' : null)}
  hint="Empty files are not accepted."
/>
```

**FileUpload only** — a `multiple` field shows even one file as a removable tag, while a single-file field shows its file as plain text and replaces it on the next selection. With `readOnly` only the label and the file list render: the hint, error and success message are left out.

**Picking the same file again** — in a field that holds several files, a file already listed (same name, size, modification time and folder path) is skipped and announced as already added, so `onChange` consumers see no new file and `onDelete` is not called. A FileDropzone can `rename` or `replace` instead (`duplicates`). A single-file FileUpload replaces its file with the one picked, the same file included, and calls `onDelete` for the old one, so a failed upload can be retried. A single-file FileDropzone does the same under `duplicates="replace"`, and skips under `skip` and `rename`.

**FileDropzone only** — under `duplicates="replace"` a rejected newcomer never displaces the listed file, so with `keepRejectedFiles` both are listed. A single-file zone that receives several files (a folder always brings several) keeps the first one that passes and announces it. Picked folder files keep `webkitRelativePath`; whether a dragged folder arrives is up to the browser. A file's own `error` takes the place of any `feedback` from `attachmentProps`. Without a `label` the zone is named by its instructions alone, which don't say what the files are for; to name it without showing a label, pass `label` with `hideLabel`.

**Announcements wait, and focus follows a removal** — selection, removal and upload results are announced politely about 0.7 s after they happen, and results that land within that wait are read together in order. The live region is rendered in `document.body` (or the StyleProvider `containerElement`, or the enclosing modal dialog), not inside the field. After a file is removed, focus moves to the next file (FileUpload: its remove button; FileDropzone: the first control in its row), else the nearest one before it, else the add button (FileUpload) or the dropzone (FileDropzone). In controlled mode that happens once your `files` no longer list the file, and only if the user has not moved focus elsewhere meanwhile.

**Upload results are announced** — the components select files and leave the upload to you, but they announce what you report back in controlled mode: a listed file whose `isLoading` ends is announced as uploaded, and one that turns invalid (`isValid: false`, or an `error`) as failed, with its `error` as the reason. A file new to the list is not announced again. A file is followed by its `id`, so give every file one and keep it unchanged in the list you pass. Without an `id` a file is followed by its name, and files that share a name may not be announced.

**Required FileDropzone** — `required` needs a visible `label`: the asterisk sits on the label, as on every other field, and the dropzone adds "Required field" to its accessible name. Without a visible label (none, or `hideLabel`) no asterisk is shown and a warning is logged in development. An optional dropzone can go without a label.

**Restrictions hint** — both components auto-render an "allowed types / max size" hint below the field. Hide it with `showRestrictions={false}` when the same info lives elsewhere (e.g. a `tooltip`); your `hint` and rejection error messages still render either way:
```tsx
<FileUpload id="docs" name="documents" label="Documents" accept=".pdf,.txt" maxSize={5 * 1024 ** 2} tooltip="PDF/TXT, max 5 MB" showRestrictions={false} />
```

**Rejections are reported and observable** — a file failing `accept`/`maxSize`/`validator` (dragged *or* picked) surfaces a localised message (an extension in `accept` matches the end of the file name, so `.tar.gz` works), and `onChange` fires even when the drop is fully rejected (with the unchanged list), so single-file rejections aren't silent. Rejected files are discarded by default and named, with their reasons, in one error under the field. With `keepRejectedFiles` they stay listed as invalid and carry the reason in `file.error`: FileDropzone shows it under the file's own row (and no error under the zone), FileUpload keeps summarising them under the field. In FileDropzone, set `error` on a file to show a reason of your own under its row, such as a server error; the file is then treated as invalid even without `isValid: false`. FileUpload does not show a file's `error`. A single-file field has room for one file, so a rejected pick never replaces a valid file already there, and a rejected file that lost its place to a valid one is not listed either; both are named, with their reasons, in the error under the field.

## Event Handler Conventions

TEDI form controls hand you the **parsed value**, not the raw DOM event. The convention across controls (confirm the exact signature for any control against its `.tsx` / Storybook):

- **Text-like inputs** (TextField, Textarea, Search) call `onChange` with the string value; a raw-event variant (`onChangeEvent`) is also available.
- **NumberField** calls `onChange` with a number.
- **Checkbox / Radio** call `onChange` with the value and its checked state.
- **ChoiceGroup** calls `onChange` with the whole group's parsed value (`string | string[] | null`) — not the `(value, checked)` pair.
- **Select** calls `onChange` with the selected option object(s), or `null` when cleared.
- **DateField** uses `onSelect`; the value shape follows the active `mode` (single `Date`, `Date[]`, or a range).
- **TimeField / TimePicker** call `onChange` with a `"HH:mm"` 24-hour string (empty when cleared).
- **Rating** calls `onChange` with the selected 1-based number (`0` means no rating).

## Disabled State

```tsx
<TextField id="name" label="Name" disabled />
<Select id="country" label="Country" disabled />
<Checkbox id="agree" label="Agree" value="agree" disabled />
```

## InlineEdit (edit-in-place)

`InlineEdit` wraps any TEDI form control so a value is shown read-only until clicked, then edited in place. It is control-agnostic — supply the control through a render function and wire it to the render props (`value`, `onChange`, `commit`, `cancel`).

```tsx
import { InlineEdit } from '@tedi-design-system/react/tedi';

const [name, setName] = useState('Mari Maasikas');

<InlineEdit<string> label="Name" value={name} onChange={setName} renderValue={(v) => v || '—'}>
  {({ value, onChange }) => <TextField id="name" label="Name" hideLabel value={value} onChange={onChange} />}
</InlineEdit>;
```

- **Commit / cancel:** commits when focus leaves the editor (click away / Tab out); `Escape` cancels. Focus moving into a floating popover the control opened (Select menu, DateField calendar) does **not** commit.
- **Single-action vs multi-step controls (important):** only call `commit()` from a control's change handler when a single interaction completes the edit — e.g. picking a day in a single `DateField`, choosing one `Select` option, or flipping a `Toggle`. For **multi-step pickers** (`TimeField` hour+minute, `DateTimeField` date+time, multi-select `Select`, range `DateField`) do **not** call `commit()` on change — just update the draft and let the blur-commit fire when the picker closes. Committing on the first change closes the field mid-edit (e.g. after the hour, before the minute).
- **Controlled or uncontrolled:** pass `value` + `onChange`, or `defaultValue`.
- **Edit mode:** uncontrolled by default. Pass `editing` to control it and update it from `onEditStart`, `onChange` (commit) and `onEditCancel`; `defaultEditing` starts it open. `closeOnEnter`, `closeOnEscape` and `closeOnBlur` (default `true`) turn off committing on Enter, cancelling on Escape and committing on blur.
- **`renderValue`:** formats the read view (e.g. format a `Date`, map an option to its label).
- **Width:** the row fills its container by default, so it keeps its width when the editor opens. `fitContent` sizes it to the value instead, which changes the width on open; use it only for a value inside running text.
- **Edit icon:** always shown, at the trailing edge by default (`editIconPosition="inline"` puts it after the value), and hidden while the row is `invalid`.
- **`helper`:** shown below the row and linked to the trigger and to the editor control through `aria-describedby`; an `error` helper or `invalid` also sets `aria-invalid` on the control.
- **`readOnly` vs `disabled`:** `readOnly` renders plain text with no edit affordance, lined up with editable rows; for a block that is entirely read-only use `TextGroup`. `disabled` keeps the greyed trigger and icon, for transient states such as saving.
- **Headless:** use the `useInlineEdit` hook for the state machine (`isEditing`, `edit`, `commit`, `cancel`, `value`) without the built-in markup.

Controls whose value API differs need a one-line adapter. Single-action pickers call `commit()` on select; multi-step pickers (e.g. `TimeField`) omit it and let blur commit:

```tsx
// Single DateField — one click completes the edit, so commit on select
<InlineEdit<Date | undefined> label="Date" value={date} onChange={setDate} renderValue={formatDate}>
  {({ value, onChange, commit }) => (
    <DateField id="date" label="Date" mode="single" selected={value} onSelect={(d) => { onChange(d as Date); commit(); }} />
  )}
</InlineEdit>

// TimeField (hour + minute) — no commit() on change; blur commits when the picker closes
<InlineEdit<string> label="Time" value={time} onChange={setTime} renderValue={(v) => v || '—'}>
  {({ value, onChange }) => <TimeField id="time" label="Time" value={value} onChange={onChange} />}
</InlineEdit>

// Toggle uses checked
<InlineEdit<boolean> label="Notify" value={on} onChange={setOn} renderValue={(v) => (v ? 'On' : 'Off')}>
  {({ value, onChange, commit }) => (
    <Toggle id="notify" label="Notify" hideLabel checked={value} onChange={(c) => { onChange(c); commit(); }} />
  )}
</InlineEdit>
```
