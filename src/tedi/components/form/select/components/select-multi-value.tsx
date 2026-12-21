import cn from 'classnames';
import { MultiValueProps } from 'react-select';

import { useLabels } from '../../../../providers/label-provider';
import { Ellipsis } from '../../../misc/ellipsis/ellipsis';
import { Tag, TagEllipsis } from '../../../tags/tag/tag';
import { ISelectOption } from '../select';
import styles from '../select.module.scss';
import { isGroupSentinel, SELECT_ALL_VALUE } from './select-bulk-helpers';
import { useSelectTagsContext } from './select-tags-context';

type MultiValueSelectProps = { isTagRemovable?: boolean; tagsEllipsis?: TagEllipsis; tagsDescriptionId?: string };

type RemoveProps = MultiValueProps<ISelectOption>['removeProps'];

const REMOVE_BUTTON_SELECTOR = '[data-tedi-tag-index] button';

/**
 * After a tag is removed, focus the remove button that took its place, or the previous one when the
 * last tag went. With no tags left, focus stays on the input where react-select puts it.
 */
const focusNeighbouringRemoveButton = (removedButton: HTMLElement) => {
  const container = removedButton.closest('.select__value-container');
  if (!container) return;

  const position = Array.from(container.querySelectorAll<HTMLElement>(REMOVE_BUTTON_SELECTOR)).indexOf(removedButton);

  setTimeout(() => {
    const remaining = Array.from(container.querySelectorAll<HTMLElement>(REMOVE_BUTTON_SELECTOR)).filter(
      (button) => button !== removedButton
    );
    (remaining[position] ?? remaining[position - 1])?.focus();
  }, 0);
};

/**
 * Build the close handler that the rendered Tag passes to its inner button.
 *
 * Click activations forward straight to react-select's `removeProps.onClick`.
 * Keyboard activations (Enter / Space) are also accepted as a defensive
 * fallback for consumers who wire the handler directly to a custom keyboard
 * trigger — Tag itself only invokes `onClose` from its click handler, so the
 * keyboard branch only fires when the handler is reused outside Tag.
 */
export const createMultiValueCloseHandler =
  (
    removeProps: RemoveProps
  ): React.MouseEventHandler<HTMLButtonElement> & React.KeyboardEventHandler<HTMLButtonElement> =>
  (event) => {
    if (event.type === 'click' && removeProps.onClick) {
      removeProps.onClick(event as unknown as React.MouseEvent<HTMLDivElement>);
      return;
    }

    if (event.type === 'keydown') {
      const keyboardEvent = event as React.KeyboardEvent<HTMLButtonElement>;
      if ((keyboardEvent.key === 'Enter' || keyboardEvent.key === ' ') && removeProps.onClick) {
        keyboardEvent.preventDefault();
        keyboardEvent.stopPropagation();
        removeProps.onClick(keyboardEvent as unknown as React.MouseEvent<HTMLDivElement>);
      }
    }
  };

export const SelectMultiValue = ({
  children,
  removeProps,
  ...props
}: MultiValueProps<ISelectOption>): JSX.Element | null => {
  const { isTagRemovable, tagsEllipsis = false, tagsDescriptionId } = props.selectProps as MultiValueSelectProps;
  const { getLabel } = useLabels();
  const { isSingleRow, visibleCount } = useSelectTagsContext();

  if (props.data.value === SELECT_ALL_VALUE || isGroupSentinel(props.data)) {
    return null;
  }

  const selected = (props.selectProps.value as ReadonlyArray<ISelectOption> | null) ?? [];
  const index = Array.isArray(selected) ? selected.findIndex((opt) => opt.value === props.data.value) : -1;
  const isHidden = isSingleRow && visibleCount !== null && index !== -1 && index >= visibleCount;

  const handleClose = createMultiValueCloseHandler(removeProps);
  const label = typeof props.data.label === 'string' ? props.data.label : props.data.value;

  const handleCloseClick: React.MouseEventHandler<HTMLButtonElement> = (event) => {
    event.stopPropagation();
    focusNeighbouringRemoveButton(event.currentTarget);
    handleClose(event);
  };

  const handleCloseKeyDown: React.KeyboardEventHandler<HTMLButtonElement> = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      focusNeighbouringRemoveButton(event.currentTarget);
      handleClose(event);
    }
  };

  if (isHidden) return null;

  return (
    <div
      onMouseDown={(event) => event.stopPropagation()}
      data-tedi-tag-index={index}
      className={cn({ [styles['tedi-select__multi-value--ellipsis']]: tagsEllipsis !== false })}
    >
      <Tag
        color="primary"
        role="presentation"
        className={cn({ [styles['tedi-select__tag--ellipsis']]: tagsEllipsis !== false })}
        onClose={isTagRemovable ? handleCloseClick : undefined}
        closeButtonProps={
          isTagRemovable
            ? {
                tabIndex: 0,
                title: `${getLabel('remove')} ${label}`,
                'aria-describedby': tagsDescriptionId,
                onMouseDown: (event) => event.stopPropagation(),
                // The control opens the menu on touchend and cancels the tap's click.
                onTouchEnd: (event) => event.stopPropagation(),
                onKeyDown: handleCloseKeyDown,
              }
            : undefined
        }
      >
        {tagsEllipsis !== false ? (
          // No popover: it made the tag interactive only when truncated. The title shows the full label on hover.
          <Ellipsis position={tagsEllipsis} lineClamp={1} popover={false}>
            <span title={label}>{children}</span>
          </Ellipsis>
        ) : (
          children
        )}
      </Tag>
    </div>
  );
};
