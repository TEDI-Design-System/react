import cn from 'classnames';
import React from 'react';

import { isBreakpointBelow, useBreakpoint } from '../../../helpers';
import {
  FileUploadFeedbackProps,
  FileUploadFile,
  FileUploadValidator,
  getFileUploadFeedback,
  useFileUpload,
} from '../../../helpers/hooks/use-file-upload';
import { LiveAnnouncement } from '../../../helpers/live-announcement';
import { useLabels } from '../../../providers/label-provider';
import { Text } from '../../base/typography/text/text';
import { Button } from '../../buttons/button/button';
import { ClosingButton } from '../../buttons/closing-button/closing-button';
import { Label } from '../../content/label/label';
import { Col, Row } from '../../layout/grid';
import Separator from '../../misc/separator/separator';
import { Tag } from '../../tags/tag/tag';
import { FeedbackText } from '../feedback-text/feedback-text';
import { FormFieldLabelProps, toVisuallyHidden } from '../form-field-label';
import { useOptionalInputGroup } from '../input-group/input-group';
import styles from './file-upload.module.scss';

export interface FileUploadProps extends Omit<FormFieldLabelProps, 'id' | 'label'>, FileUploadFeedbackProps {
  /**
   * Unique HTML id for the file input, also used to associate the label and
   * helper/error text for accessibility. When omitted, falls back to the
   * surrounding `InputGroup`'s id or a generated one.
   */
  id?: string;
  /**
   * Visible label for the field. May be omitted when the surrounding
   * `InputGroup` provides its own label.
   */
  label?: string;
  /**
   * Additional class names appended to the inner dropzone element
   * (`tedi-file-upload`) — the content area that holds the file list and the
   * upload button. Use this to tweak the dropzone itself (border, padding,
   * background) without affecting the surrounding container.
   */
  className?: string;
  /**
   * Additional class names appended to the outer container element
   * (`tedi-file-upload__container`) that wraps the dropzone, file list, and
   * helper/error states. Use this to tweak the component's outer shell
   * (radius, outline, max-width) or to override size/state modifiers.
   */
  wrapperClassName?: string;
  /**
   * The name of the file input field, used for form submission and accessibility.
   */
  name: string;
  /**
   * Specifies the allowed file types (e.g., "image/png, image/jpeg").
   */
  accept?: string;
  /**
   * Allows multiple file selection if `true`. Defaults to `false`.
   */
  multiple?: boolean;
  /**
   * Callback function triggered when files are added or changed.
   */
  onChange?: (files: FileUploadFile[]) => void;
  /**
   * An array of preloaded files that appear in the upload field by default.
   */
  defaultFiles?: FileUploadFile[];
  /**
   * Called after `onChange` for each file that leaves the list, whether removed, cleared or replaced.
   */
  onDelete?: (file: FileUploadFile) => void;
  /**
   * Determines whether a "Clear" button is shown to remove all files.
   */
  hasClearButton?: boolean;
  /**
   * A controlled list of uploaded files. If provided, `onChange` should be used to update them.
   */
  files?: FileUploadFile[];
  /**
   * If `true`, prevents file selection and removal, making the field read-only. Only the label and
   * the file list are shown: the hint, error and success message are left out.
   */
  readOnly?: boolean;
  /**
   * Disables the file upload field, preventing interactions.
   */
  disabled?: boolean;
  /**
   * Maximum allowed file size in bytes (e.g. `5 * 1024 ** 2` for 5 MB).
   */
  maxSize?: number;
  /**
   * Your own rule for each selected file: return the reason it is rejected, or nothing to accept it.
   */
  validator?: FileUploadValidator;
  /**
   * When `true`, files that fail validation stay in the list marked invalid instead of being
   * discarded, so the failing file is shown; when `false`, only valid files are added. Applies to
   * both single and multiple uploads. The rejection reasons are summarised under the field either way.
   * @default false
   */
  keepRejectedFiles?: boolean;
  /**
   * Whether the restrictions (the allowed types and maximum size, written from `accept` and
   * `maxSize`) are shown in the hint. Turn it off when they are shown elsewhere: `hint` and
   * rejection errors still show.
   * @default true
   */
  showRestrictions?: boolean;
  /**
   * Determines the visual size of the file upload field. Defaults to `"default"`.
   */
  size?: 'small' | 'default';
}

/** A file is invalid when it is marked so, or when it carries an error. */
const isInvalidFile = (file: FileUploadFile): boolean => file.isValid === false || !!file.error;

export const FileUpload = (props: FileUploadProps): JSX.Element => {
  const { getLabel } = useLabels();
  const {
    id,
    name,
    label,
    accept,
    multiple,
    onChange,
    className,
    wrapperClassName,
    defaultFiles,
    onDelete,
    hasClearButton = true,
    files,
    readOnly,
    disabled = false,
    maxSize,
    validator,
    keepRejectedFiles = false,
    showRestrictions,
    size = 'default',
    hint,
    error,
    success,
    invalid,
    helper,
    hideLabel,
    required,
    tooltip,
    labelProps,
  } = props;

  const {
    innerFiles,
    rejectionError,
    restrictionsHint,
    onFileChange,
    onFileRemove,
    handleClear,
    clearSelectionError,
    announcement,
  } = useFileUpload({
    accept,
    maxSize,
    validator,
    multiple,
    // A single-file field swaps its file for the one picked, the same file included, so a failed
    // upload can be retried.
    duplicates: multiple ? 'skip' : 'replace',
    keepRejectedFiles,
    defaultFiles,
    onChange,
    onDelete,
    files,
    showRestrictions,
  });

  const currentBreakpoint = useBreakpoint();
  const isStacked = isBreakpointBelow(currentBreakpoint, 'md');
  const generatedId = React.useId();
  const inputGroup = useOptionalInputGroup?.();
  const shouldHideLabel = inputGroup?.hasExternalLabel;
  const resolvedId = id ?? inputGroup?.inputId ?? generatedId;

  const inputRef = React.useRef<HTMLInputElement>(null);
  const addButtonRef = React.useRef<HTMLButtonElement>(null);
  const addTextId = `${resolvedId}-add`;
  const [externalLabelId, setExternalLabelId] = React.useState<string>();

  // A label rendered elsewhere, such as an `InputGroup`'s, points at the hidden input, so the add
  // button borrows it by id.
  React.useEffect(() => {
    const external = label
      ? undefined
      : Array.from(document.querySelectorAll('label')).find((candidate) => candidate.htmlFor === resolvedId);

    if (external && !external.id) external.id = `${resolvedId}-label`;
    setExternalLabelId(external?.id);
  }, [label, resolvedId, shouldHideLabel]);

  const fileUploadBEM = cn(styles['tedi-file-upload'], { [styles['tedi-file-upload--disabled']]: disabled }, className);
  const feedback = getFileUploadFeedback({
    id: resolvedId,
    rejectionError,
    restrictionsHint: restrictionsHint?.text,
    hint,
    error,
    success,
    invalid,
    helper,
  });

  const getFiles = React.useMemo(() => {
    return !!files && !!onChange ? files : innerFiles;
  }, [files, innerFiles, onChange]);

  const focusAddButton = () => addButtonRef.current?.focus();

  const listRef = React.useRef<HTMLUListElement>(null);
  const pendingRemoval = React.useRef<{ button: HTMLElement; index: number }>();

  // The pressed button leaves the DOM; focus goes to the next remove button, else the previous, else the add button.
  React.useEffect(() => {
    const removal = pendingRemoval.current;
    if (!removal) return;

    const { button, index } = removal;
    // A list that still shows the row still has its button. Once the user has left it there is nothing to restore.
    if (button.isConnected) {
      if (document.activeElement !== button) pendingRemoval.current = undefined;
      return;
    }

    pendingRemoval.current = undefined;
    // A controlled list may drop the file much later; by then the user may be somewhere else.
    const active = document.activeElement;
    if (active && active !== document.body && document.contains(active)) return;

    const buttons = Array.from(listRef.current?.children ?? [], (item) => item.querySelector<HTMLElement>('button'));
    const target = buttons.slice(index).find(Boolean) ?? buttons.slice(0, index).reverse().find(Boolean);

    (target ?? addButtonRef.current)?.focus();
  }, [getFiles]);

  const handleFileRemove = (file: FileUploadFile, button: HTMLElement) => {
    pendingRemoval.current = { button, index: getFiles.indexOf(file) };
    onFileRemove(file);
    // The summary of the discarded files goes once no invalid file is left for it to describe.
    if (!getFiles.some((current) => current !== file && isInvalidFile(current))) {
      clearSelectionError();
    }
  };

  const handleClearAndFocus = () => {
    handleClear();
    focusAddButton();
  };

  const getFileElement = (file: FileUploadFile, index: number) => {
    const isFailed = isInvalidFile(file);

    return (
      <li key={file.id ?? index}>
        <Tag
          role="presentation"
          color={isFailed ? 'danger' : 'primary'}
          onClose={
            !file.isLoading && !disabled && !readOnly
              ? (event) => handleFileRemove(file, event.currentTarget)
              : undefined
          }
          isLoading={file.isLoading}
          closeButtonProps={{ title: `${getLabel('remove')} ${file.name}` }}
        >
          {file.name}
          {isFailed && <span className="sr-only"> ({getLabel('file-upload.failed')})</span>}
        </Tag>
      </li>
    );
  };

  // A multiple field shows even one file as a tag, so without a clear button the last file can
  // still be removed.
  const showTags = multiple || getFiles.length > 1;
  // Each tag has a remove button of its own, so the clear button says it takes all.
  const clearLabel = getLabel(showTags ? 'file-upload.remove-all' : 'remove');

  const showFiles = () => {
    if (showTags) {
      if (!getFiles.length) return null;

      return (
        <ul
          ref={listRef}
          className={cn(styles['tedi-file-upload__items'], {
            [styles['tedi-file-upload__items--read-only']]: readOnly,
          })}
        >
          {getFiles.map((file, index) => getFileElement(file, index))}
        </ul>
      );
    } else if (getFiles.length === 1) {
      const singleFile = getFiles[0];
      const isFailed = isInvalidFile(singleFile);

      return (
        <Text
          className={cn(styles['tedi-file-upload__items'], styles['tedi-file-upload__items--truncate'], {
            [styles['tedi-file-upload__items--read-only']]: readOnly,
          })}
        >
          {singleFile.name}
          {isFailed && <span className="sr-only"> ({getLabel('file-upload.failed')})</span>}
        </Text>
      );
    }
    return null;
  };

  // One root, so a parent's spacing treats the field, its hint and its files as one item.
  return (
    <div data-name="file-upload" className={styles['tedi-file-upload__wrapper']}>
      <div className={styles['tedi-file-upload__label-wrapper']}>
        {!shouldHideLabel && label && (
          <Label
            {...labelProps}
            as={readOnly ? 'span' : 'label'}
            htmlFor={resolvedId}
            required={required}
            visuallyHidden={toVisuallyHidden(hideLabel)}
            tooltip={tooltip}
            className={styles['tedi-file-upload__label']}
            isSmall={size === 'small'}
          >
            {label}
          </Label>
        )}
      </div>

      <LiveAnnouncement message={announcement} />

      {readOnly ? (
        showFiles()
      ) : (
        <div
          className={cn(
            styles['tedi-file-upload__container'],
            {
              [styles['tedi-file-upload--disabled']]: disabled,
              [styles['tedi-file-upload--error']]: feedback.invalid,
              [styles['tedi-file-upload--valid']]: !!feedback.success,
            },
            { [styles[`tedi-file-upload__container--${size}`]]: size },
            wrapperClassName
          )}
        >
          <div className={styles['tedi-file-upload__content']}>
            <Row gutterX={2}>
              <Col className="flex">{showFiles()}</Col>
              <Col xs={12} md="auto">
                <div className={fileUploadBEM}>
                  {/* Not focusable: the add button is the control. */}
                  <input
                    ref={inputRef}
                    id={resolvedId}
                    type="file"
                    name={name}
                    accept={accept}
                    onChange={onFileChange}
                    multiple={multiple}
                    disabled={disabled}
                    tabIndex={-1}
                    aria-hidden
                  />
                  {hasClearButton && getFiles.length > 0 && !disabled && (
                    <div className={styles['tedi-file-upload__clear-group']}>
                      {isStacked ? (
                        <Button
                          visualType="neutral"
                          iconLeft="close"
                          disabled={disabled}
                          onClick={handleClearAndFocus}
                          className={styles['tedi-file-upload__button']}
                          aria-label={clearLabel}
                        >
                          {getLabel('remove')}
                        </Button>
                      ) : (
                        <ClosingButton onClick={handleClearAndFocus} iconSize={18} title={clearLabel} />
                      )}
                      <Separator axis="vertical" height={1.5} color="primary" />
                    </div>
                  )}
                  <Button
                    ref={addButtonRef}
                    visualType="neutral"
                    iconLeft="file_upload"
                    disabled={disabled}
                    onClick={() => inputRef.current?.click()}
                    className={styles['tedi-file-upload__button']}
                    size={isStacked ? 'default' : 'small'}
                    aria-labelledby={externalLabelId ? `${externalLabelId} ${addTextId}` : undefined}
                    aria-invalid={feedback.invalid || undefined}
                    aria-describedby={feedback.describedBy}
                  >
                    {/* The label points at the hidden input, so the button carries the field's name itself. */}
                    {label && <span className="sr-only">{`${label} `}</span>}
                    <span id={addTextId}>{getLabel('file-upload.add')}</span>
                  </Button>
                </div>
              </Col>
            </Row>
          </div>
        </div>
      )}
      {!readOnly && (feedback.error || feedback.success || feedback.hint) && (
        <div className={styles['tedi-file-upload__feedback']}>
          {feedback.error && (
            <FeedbackText {...feedback.helperProps.error} type="error" text={feedback.error} id={feedback.ids.error} />
          )}
          {feedback.success && (
            <FeedbackText
              {...feedback.helperProps.success}
              type="valid"
              text={feedback.success}
              id={feedback.ids.success}
            />
          )}
          {feedback.hint && <FeedbackText {...feedback.helperProps.hint} text={feedback.hint} id={feedback.ids.hint} />}
        </div>
      )}
    </div>
  );
};

FileUpload.displayName = 'FileUpload';

export default FileUpload;
