import cn from 'classnames';
import React from 'react';
import { useDropzone } from 'react-dropzone';

import {
  FileUploadFeedbackProps,
  FileUploadFile,
  formatFileSize,
  getFileUploadFeedback,
  useFileUpload,
  UseFileUploadDuplicatesProps,
  UseFileUploadProps,
} from '../../../helpers/hooks/use-file-upload';
import { useLabels } from '../../../providers/label-provider';
import { Icon } from '../../base/icon/icon';
import { Button } from '../../buttons/button/button';
import { Label } from '../../content/label/label';
import { List } from '../../content/list';
import { Attachment, AttachmentProps } from '../../misc/attachment/attachment';
import FeedbackText from '../feedback-text/feedback-text';
import styles from './file-dropzone.module.scss';

export type FileDropzoneAttachmentProps =
  | Partial<Omit<AttachmentProps, 'name'>>
  | ((file: FileUploadFile) => Partial<Omit<AttachmentProps, 'name'>>);

export interface FileDropzoneProps extends UseFileUploadProps, UseFileUploadDuplicatesProps, FileUploadFeedbackProps {
  /**
   * Unique identifier for the underlying file input. Auto-generated when omitted.
   */
  id?: string;
  /**
   * Class names for the component's root element, which holds the label, drop zone, messages and
   * file list.
   */
  className?: string;
  /**
   * Class names for the drop zone alone, not its label, file list or messages. Use it to make the
   * zone narrower while the files keep the full width.
   */
  zoneClassName?: string;
  /**
   * The name attribute for the file input, used for form submission and identifying the field.
   */
  name: string;
  /**
   * Marks the field as required: an asterisk on `label`, and "Required field" in the dropzone's
   * accessible name. Needs a visible `label`, since that is where the asterisk goes.
   */
  required?: boolean;
  /**
   * The field label, rendered above the dropzone; the dropzone is announced by it, then by its
   * `instructions`.
   */
  label?: string;
  /**
   * Content of an info button's tooltip, shown next to the `label`.
   */
  tooltip?: React.ReactNode;
  /**
   * Hides the `label` visually while it still names the dropzone; `'keep-space'` keeps the room it takes.
   * @default false
   */
  hideLabel?: boolean | 'keep-space';
  /**
   * The sentence inside the dropzone telling the user what to do. Not the field's label.
   * Defaults to the `LabelProvider`'s localised `file-dropzone.instructions`.
   */
  instructions?: string;
  /**
   * Disables the file dropzone: no files can be added, and the listed ones cannot be removed.
   * Actions of your own passed through `attachmentProps` are left as they are.
   */
  disabled?: boolean;
  /**
   * When `true`, files that fail validation (`accept`, `maxSize` or `validator`) stay in the list
   * marked invalid, each with its own reason under its row. When `false`, they are discarded and
   * named, with their reasons, in one error under the dropzone.
   * @default false
   */
  keepRejectedFiles?: boolean;
  /**
   * Whether more than one file can be held at a time. Left unset it follows `uploadFolder`, since a
   * folder arrives as the files inside it.
   */
  multiple?: boolean;
  /**
   * Lets the file picker select a whole folder, which also turns `multiple` on unless it is set.
   * @default false
   */
  uploadFolder?: boolean;
  /**
   * Whether each file's size is shown next to its name, written the way the current language
   * writes it. A `fileSize` passed through `attachmentProps` takes its place.
   * @default false
   */
  showFileSize?: boolean;
  /**
   * Props for each file's `Attachment`, or a function returning them per file; the dropzone sets
   * `name`, `isValid` and `isLoading` itself and adds the remove button after your `actions`.
   */
  attachmentProps?: FileDropzoneAttachmentProps;
}

/** A file is invalid when it is marked so, or when it carries an error to show. */
const isInvalidFile = (file: FileUploadFile): boolean => file.isValid === false || !!file.error;

/** Identifies a file's row: by its id, or else by what the file itself gives away. */
const rowKeyOf = (file: FileUploadFile): string =>
  file.id ?? `${file.webkitRelativePath ?? ''}-${file.name ?? 'file'}-${file.size ?? ''}-${file.lastModified ?? ''}`;

// Counted by row key, not by object: a controlled parent may hand back copies of the files.
const countRows = (files: FileUploadFile[], file: FileUploadFile): number =>
  files.filter((listed) => rowKeyOf(listed) === rowKeyOf(file)).length;

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** react-dropzone rejections the upload hook checks again itself, so both report in one place. */
const REVALIDATED_REJECTIONS: string[] = ['file-too-large', 'file-invalid-type', 'too-many-files'];

export const FileDropzone = (props: FileDropzoneProps): JSX.Element => {
  const { getLabel, locale } = useLabels();
  const {
    label,
    tooltip,
    hideLabel = false,
    instructions = getLabel('file-dropzone.instructions'),
    className,
    zoneClassName,
    disabled = false,
    hint,
    error,
    success,
    invalid,
    helper,
    uploadFolder = false,
    id,
    name,
    required,
    attachmentProps,
    showFileSize = false,
    accept,
    maxSize,
    validator,
    multiple: ownMultiple,
    keepRejectedFiles,
    duplicates,
    defaultFiles,
    files,
    onChange,
    onDelete,
    announcementTimeout,
    showRestrictions,
  } = props;
  // Own `multiple` wins; unset, a folder upload implies it.
  const multiple = ownMultiple ?? uploadFolder;
  const { innerFiles, unlistedRejectionError, restrictionsHint, onFileChange, onFileRemove, announcement } =
    useFileUpload({
      accept,
      maxSize,
      validator,
      multiple,
      keepRejectedFiles,
      duplicates,
      defaultFiles,
      files,
      onChange,
      onDelete,
      announcementTimeout,
      showRestrictions,
    });

  const generatedId = React.useId();
  const resolvedId = id ?? generatedId;
  const labelId = `${resolvedId}-label`;
  const instructionsId = `${resolvedId}-instructions`;
  const requiredId = `${resolvedId}-required`;
  const fileListId = `${resolvedId}-files`;

  // Required fields are marked with an asterisk everywhere, and here only the label can carry it.
  const lacksAsterisk = !!required && (!label || !!hideLabel);
  React.useEffect(() => {
    if (lacksAsterisk && process.env.NODE_ENV !== 'production') {
      console.warn('[TEDI] FileDropzone: `required` needs a visible `label`, which carries the asterisk.');
    }
  }, [lacksAsterisk]);

  // The input's own `accept`, with empty entries left out.
  const acceptAttribute =
    accept
      ?.split(',')
      .map((token) => token.trim())
      .filter(Boolean)
      .join(',') || undefined;

  // No `accept` for react-dropzone: the upload hook checks the type of picked and dropped files
  // alike, and react-dropzone warns about every list of extensions, which it cannot key by MIME type.
  const { getRootProps, getInputProps, isDragActive, rootRef } = useDropzone({
    disabled,
    multiple,
    maxSize,
    onDrop: (acceptedFiles, fileRejections = []) => {
      if (disabled) return;

      // react-dropzone turns every file away when a single-file zone receives several. The hook
      // decides instead: it keeps the first file that passes and tells the user so.
      const revalidatableRejections = fileRejections
        .filter((rejection) => rejection.errors.some((error) => REVALIDATED_REJECTIONS.includes(error.code)))
        .map((rejection) => rejection.file);

      const files = [...acceptedFiles, ...revalidatableRejections];
      if (files.length === 0) return;

      const event = {
        target: { files },
      } as unknown as React.ChangeEvent<HTMLInputElement>;
      onFileChange(event);
    },
  });

  const orderedFiles = React.useMemo(() => {
    const rejected = innerFiles.filter(isInvalidFile);

    return rejected.length ? [...rejected, ...innerFiles.filter((file) => !isInvalidFile(file))] : innerFiles;
  }, [innerFiles]);

  /** The file whose remove button was pressed, and the row it sat in, until the list has caught up. */
  const removed = React.useRef<{ file: FileUploadFile; index: number; rows: number } | null>(null);

  const handleFileRemove = (file: FileUploadFile, index: number) => {
    removed.current = { file, index, rows: countRows(innerFiles, file) };
    onFileRemove(file);
  };

  // The pressed button leaves the DOM with its row, so focus would fall to `<body>`. It goes to the
  // previous row rather than the next, so repeated presses cannot walk destructively down the list.
  React.useEffect(() => {
    const pending = removed.current;
    if (!pending) return;

    // A controlled list that still holds the file still has its button, and the focus with it. The
    // removal stays pending until the file leaves, however many renders that takes.
    if (countRows(innerFiles, pending.file) >= pending.rows) return;

    removed.current = null;
    // A controlled list may drop the file much later; by then the user may be somewhere else.
    const active = document.activeElement;
    if (active && active !== document.body && document.contains(active)) return;

    const rows = document.getElementById(fileListId)?.children;
    const row = rows?.[Math.min(Math.max(pending.index - 1, 0), rows.length - 1)];

    (row?.querySelector<HTMLElement>(FOCUSABLE) ?? rootRef.current)?.focus();
  }, [innerFiles, fileListId, rootRef]);

  const feedback = getFileUploadFeedback({
    id: resolvedId,
    // A listed file shows its reason under its own row; the dropzone speaks only for the ones that
    // are not listed.
    rejectionError: unlistedRejectionError,
    restrictionsHint: restrictionsHint?.text,
    hint,
    error,
    success,
    invalid,
    helper,
  });

  const fileDropzoneBEM = cn(
    styles['tedi-file-dropzone'],
    { [styles['tedi-file-dropzone--disabled']]: disabled },
    { [styles['tedi-file-dropzone--invalid']]: feedback.invalid },
    { [styles['tedi-file-dropzone--valid']]: !!feedback.success },
    { [styles['tedi-file-dropzone--drop-over']]: isDragActive },
    zoneClassName
  );

  // One root, so a parent's spacing treats the field, its hint and its files as one item.
  return (
    <div data-name="file-dropzone" className={className}>
      {label && (
        <div>
          <Label
            id={labelId}
            htmlFor={resolvedId}
            required={required}
            tooltip={tooltip}
            className={cn({
              'sr-only': hideLabel === true,
              [styles['tedi-file-dropzone__label--hidden-keep-space']]: hideLabel === 'keep-space',
            })}
          >
            {label}
          </Label>
        </div>
      )}
      <div
        {...getRootProps({
          role: 'button',
          tabIndex: disabled ? -1 : 0,
          'aria-disabled': disabled,
          'aria-labelledby': label
            ? [labelId, instructionsId, required && requiredId].filter(Boolean).join(' ')
            : undefined,
          'aria-describedby': feedback.describedBy,
          'aria-invalid': feedback.invalid,
        })}
        className={fileDropzoneBEM}
      >
        <input
          {...getInputProps()}
          {...(uploadFolder ? { webkitdirectory: '' } : {})}
          accept={acceptAttribute}
          id={resolvedId}
          name={name}
          className={styles['tedi-file-dropzone__input']}
          disabled={disabled}
        />
        <div className={styles['tedi-file-dropzone__instructions-wrapper']}>
          <Icon
            color="inherit"
            size={24}
            name="attach_file"
            display="inline"
            className={styles['tedi-file-dropzone__instructions-icon']}
          />
          <Label as="span" id={instructionsId} className={styles['tedi-file-dropzone__instructions']}>
            {instructions}
          </Label>
        </div>
        {required && (
          <span id={requiredId} className="sr-only">
            {getLabel('file-dropzone.required')}
          </span>
        )}
      </div>
      {(feedback.error || feedback.success || feedback.hint) && (
        <div className={styles['tedi-file-dropzone__feedback']}>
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
      {!!innerFiles.length && (
        <List
          id={fileListId}
          className={styles['tedi-file-dropzone__file-list']}
          style="none"
          aria-label={getLabel('file-dropzone.selected-files')}
        >
          {orderedFiles.map((file: FileUploadFile, index) => {
            const overrides = typeof attachmentProps === 'function' ? attachmentProps(file) : attachmentProps;
            const { actions: overrideActions, feedback: overrideFeedback, ...attachmentOverrides } = overrides ?? {};
            const fileFeedback: AttachmentProps['feedback'] = file.error
              ? { type: 'error', text: file.error }
              : overrideFeedback;
            return (
              <List.Item key={rowKeyOf(file)} className={styles['tedi-file-dropzone__file-list-item']}>
                <Attachment
                  {...attachmentOverrides}
                  fileSize={
                    attachmentOverrides.fileSize ??
                    (showFileSize && typeof file.size === 'number' ? formatFileSize(file.size, locale) : undefined)
                  }
                  name={file.name ?? ''}
                  isValid={isInvalidFile(file) ? false : file.isValid ?? overrides?.isValid}
                  isLoading={file.isLoading ?? overrides?.isLoading}
                  feedback={fileFeedback}
                  actions={
                    <>
                      {overrideActions}
                      <Button
                        visualType="neutral"
                        icon={isInvalidFile(file) ? 'close' : 'delete'}
                        showTooltip
                        disabled={disabled}
                        onClick={() => handleFileRemove(file, index)}
                      >
                        {`${getLabel('remove')} ${file.name ?? ''}`}
                      </Button>
                    </>
                  }
                />
                {isInvalidFile(file) && (
                  <span className="sr-only">{`${getLabel('file-dropzone.failed')} ${file.name ?? ''}`}</span>
                )}
              </List.Item>
            );
          })}
        </List>
      )}

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
};

FileDropzone.displayName = 'FileDropzone';

export default FileDropzone;
