import cn from 'classnames';
import { MultiValueProps } from 'react-select';

import { useLabels } from '../../../../providers/label-provider';
import { Tag, TagEllipsis } from '../../../tags/tag/tag';
import { ISelectOption } from '../select';
import styles from '../select.module.scss';
import { isGroupSentinel, SELECT_ALL_VALUE } from './select-bulk-helpers';
import { useSelectTagsContext } from './select-tags-context';

type MultiValueType = MultiValueProps<ISelectOption> & { isTagRemovable?: boolean; tagsEllipsis?: TagEllipsis };

type RemoveProps = MultiValueProps<ISelectOption>['removeProps'];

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
  isTagRemovable,
  tagsEllipsis = false,
  children,
  removeProps,
  ...props
}: MultiValueType): JSX.Element | null => {
  const { getLabel } = useLabels();
  const { isSingleRow, visibleCount } = useSelectTagsContext();

  if (props.data.value === SELECT_ALL_VALUE || isGroupSentinel(props.data)) {
    return null;
  }

  const selected = (props.selectProps.value as ReadonlyArray<ISelectOption> | null) ?? [];
  const index = Array.isArray(selected) ? selected.findIndex((opt) => opt.value === props.data.value) : -1;
  const isHidden = isSingleRow && visibleCount !== null && index !== -1 && index >= visibleCount;

  const handleClose = createMultiValueCloseHandler(removeProps);

  const handleCloseClick: React.MouseEventHandler<HTMLButtonElement> = (event) => {
    event.stopPropagation();
    handleClose(event);
  };

  const handleCloseKeyDown: React.KeyboardEventHandler<HTMLButtonElement> = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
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
        ellipsis={tagsEllipsis}
        onClose={isTagRemovable ? handleCloseClick : undefined}
        closeButtonProps={
          isTagRemovable
            ? {
                tabIndex: 0,
                // Name the button "Remove <option>" so screen readers say which
                // tag is removed, instead of a bare "Close".
                'aria-label': `${getLabel('remove')} ${
                  typeof props.data.label === 'string' ? props.data.label : props.data.value
                }`,
                onMouseDown: (event) => event.stopPropagation(),
                onKeyDown: handleCloseKeyDown,
              }
            : undefined
        }
      >
        {children}
      </Tag>
    </div>
  );
};
