import type { ReactNode } from 'react';

import type { LabelModifierProps, LabelVisuallyHidden } from '../content/label/label';

/**
 * Label props shared by the form fields that render their own `Label`.
 */
export interface FormFieldLabelProps {
  /**
   * The unique identifier for the input element that this label is associated with.
   * This ID should match the input element's `id` attribute to ensure accessibility.
   */
  id: string;
  /**
   * The text content of the label that describes the input field.
   */
  label: ReactNode;
  /**
   * Hides the label visually while keeping it available to screen readers.
   * Use `'keep-space'` to also keep the line it takes in the layout.
   */
  hideLabel?: boolean | 'keep-space';
  /**
   * Indicates whether the input field is required.
   * If set to `true`, the required indicator (if provided) will be displayed next to the label.
   */
  required?: boolean;
  /**
   * Additional className.
   */
  className?: string;
  /**
   * Renders the label as a `<span>` instead of a `<label>` element.
   * This is useful when the `Form` component already handles labels internally.
   */
  renderWithoutLabel?: boolean;
  /**
   * Specifies the size of the label text.
   * Options include 'small' for a smaller label size or 'default' for the standard size.
   * @default default
   */
  size?: 'small' | 'default';
  /**
   * Tooltip content to display when hovering over the info button.
   * If provided, an info button with a tooltip will be rendered.
   */
  tooltip?: ReactNode;
  /**
   * Additional props forwarded to the underlying `Label` component.
   * Use `modifiers` to control how the label text wraps or breaks
   * (e.g. `{ modifiers: 'nowrap' }`) so long labels don't distort the form layout.
   * Breakpoint keys are supported for responsive wrapping
   * (e.g. `{ modifiers: 'nowrap', sm: { modifiers: 'break-word' } }`).
   */
  labelProps?: LabelModifierProps;
}

/**
 * Maps a form field's `hideLabel` onto `Label`'s `visuallyHidden`.
 */
export const toVisuallyHidden = (hideLabel?: boolean | 'keep-space'): LabelVisuallyHidden =>
  hideLabel === 'keep-space' ? 'reserve-space' : !!hideLabel;
