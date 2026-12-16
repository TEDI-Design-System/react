import cn from 'classnames';
import React from 'react';

import { isBreakpointBelow, useBreakpoint } from '../../../helpers';
import { FileUploadFile, useFileUpload } from '../../../helpers/hooks/use-file-upload';
import { useLabels } from '../../../providers/label-provider';
import { Text } from '../../base/typography/text/text';
import { Button } from '../../buttons/button/button';
import { ClosingButton } from '../../buttons/closing-button/closing-button';
import { Label } from '../../content/label/label';
import { Col, Row } from '../../layout/grid';
import Separator from '../../misc/separator/separator';
import { Tag } from '../../tags/tag/tag';
import { FeedbackText, FeedbackTextProps } from '../feedback-text/feedback-text';
import { FormFieldLabelProps, toVisuallyHidden } from '../form-field-label';
import { useOptionalInputGroup } from '../input-group/input-group';
import styles from './file-upload.module.scss';

export interface FileUploadProps extends Omit<FormFieldLabelProps, 'id' | 'label'> {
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
   * A helper text or error message to display below the file upload field.
   */
  helper?: FeedbackTextProps;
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
   * Callback function triggered when a file is removed.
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
   * If `true`, prevents file selection and removal, making the field read-only.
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
   * When `true`, files that fail validation stay in the list marked invalid instead of being
   * discarded, so the failing file is shown; when `false`, only valid files are added. Applies to
   * both single and multiple uploads.
   * @default false
   */
  keepRejectedFiles?: boolean;
  /**
   * Whether to show the auto-generated restrictions hint (allowed types / max size)
   * below the field. Turn it off when the same info is shown elsewhere to avoid a
   * duplicate — rejection error messages still render.
   * @default true
   */
  showRestrictions?: boolean;
  /**
   * Determines the visual size of the file upload field. Defaults to `"default"`.
   */
  size?: 'small' | 'default';
}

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
    keepRejectedFiles = false,
    showRestrictions,
    size = 'default',
    helper,
    hideLabel,
    required,
    tooltip,
    labelProps,
  } = props;

  const { innerFiles, uploadErrorHelper, onFileChange, onFileRemove, handleClear, announcement } = useFileUpload({
    accept,
    maxSize,
    multiple,
    keepRejectedFiles,
    defaultFiles,
    onChange,
    onDelete,
    files,
    showRestrictions,
  });

  const currentBreakpoint = useBreakpoint();
  const generatedId = React.useId();
  const inputGroup = useOptionalInputGroup?.();
  const shouldHideLabel = inputGroup?.hasExternalLabel;
  const resolvedId = id ?? inputGroup?.inputId ?? generatedId;

  const inputRef = React.useRef<HTMLInputElement>(null);
  const addButtonRef = React.useRef<HTMLButtonElement>(null);

  const fileUploadBEM = cn(styles['tedi-file-upload'], { [styles['tedi-file-upload--disabled']]: disabled }, className);
  const hasUploadError = uploadErrorHelper?.type === 'error';
  const baseHelper = helper ?? (hasUploadError ? undefined : uploadErrorHelper);
  const errorHelper = hasUploadError ? uploadErrorHelper : undefined;
  const baseHelperId = baseHelper ? helper?.id ?? `${resolvedId}-helper` : undefined;
  const errorHelperId = errorHelper ? `${resolvedId}-error` : undefined;
  const describedBy = [baseHelperId, errorHelperId].filter(Boolean).join(' ') || undefined;

  const getFiles = React.useMemo(() => {
    return !!files && !!onChange ? files : innerFiles;
  }, [files, innerFiles, onChange]);

  const focusAddButton = () => addButtonRef.current?.focus();

  const handleFileRemove = (file: FileUploadFile) => {
    onFileRemove(file);
    focusAddButton();
  };

  const handleClearAndFocus = () => {
    handleClear();
    focusAddButton();
  };

  const getFileElement = (file: FileUploadFile, index: number) => {
    const isFailed = file.isValid === false;

    return (
      <li key={file.id ?? index}>
        <Tag
          role="presentation"
          color={isFailed ? 'danger' : 'primary'}
          onClose={!file.isLoading && !disabled && !readOnly ? () => handleFileRemove(file) : undefined}
          isLoading={file.isLoading}
          closeButtonProps={{ title: `${getLabel('remove')} ${file.name}` }}
        >
          {file.name}
          {isFailed && <span className="sr-only"> ({getLabel('file-upload.failed')})</span>}
        </Tag>
      </li>
    );
  };

  const showFiles = () => {
    if (getFiles.length > 1) {
      return (
        <ul className={styles['tedi-file-upload__items']}>
          {getFiles.map((file, index) => getFileElement(file, index))}
        </ul>
      );
    } else if (getFiles.length === 1) {
      const singleFile = getFiles[0];
      const isFailed = singleFile.isValid === false;

      return (
        <Text className={cn(styles['tedi-file-upload__items'], styles['tedi-file-upload__items--truncate'])}>
          {singleFile.name}
          {isFailed && <span className="sr-only"> ({getLabel('file-upload.failed')})</span>}
        </Text>
      );
    }
    return null;
  };

  return (
    <>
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

      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>

      {readOnly ? (
        showFiles()
      ) : (
        <div
          className={cn(
            styles['tedi-file-upload__container'],
            {
              [styles['tedi-file-upload--disabled']]: disabled,
              [styles['tedi-file-upload--error']]: (uploadErrorHelper?.type || helper?.type) === 'error',
              [styles['tedi-file-upload--valid']]: (uploadErrorHelper?.type || helper?.type) === 'valid',
            },
            { [styles[`tedi-file-upload__container--${size}`]]: size },
            wrapperClassName
          )}
        >
          <div className={styles['tedi-file-upload__content']}>
            <Row>
              <Col className="flex">{showFiles()}</Col>
              <Col xs={12} md="auto">
                <div className={fileUploadBEM}>
                  <input
                    ref={inputRef}
                    id={resolvedId}
                    type="file"
                    name={name}
                    accept={accept}
                    onChange={onFileChange}
                    multiple={multiple}
                    disabled={disabled}
                    aria-invalid={!!uploadErrorHelper && uploadErrorHelper.type === 'error'}
                    aria-describedby={describedBy}
                  />
                  {hasClearButton && getFiles.length > 0 && !disabled && (
                    <>
                      {isBreakpointBelow(currentBreakpoint, 'md') ? (
                        <Button
                          visualType="neutral"
                          iconLeft="close"
                          disabled={disabled}
                          onClick={handleClearAndFocus}
                          className={styles['tedi-file-upload__button']}
                        >
                          {getLabel('clear')}
                        </Button>
                      ) : (
                        <ClosingButton onClick={handleClearAndFocus} iconSize={18} title={getLabel('clear')} />
                      )}
                      <Separator axis="vertical" height={1.5} spacing={0.5} color="primary" />
                    </>
                  )}
                  <Button
                    ref={addButtonRef}
                    visualType="neutral"
                    iconLeft="file_upload"
                    disabled={disabled}
                    onClick={() => inputRef.current?.click()}
                    className={styles['tedi-file-upload__button']}
                    size={size}
                    aria-describedby={describedBy}
                  >
                    {getLabel('file-upload.add')}
                  </Button>
                </div>
              </Col>
            </Row>
          </div>
        </div>
      )}
      {baseHelper && <FeedbackText {...baseHelper} id={baseHelperId} />}
      {errorHelper && <FeedbackText {...errorHelper} id={errorHelperId} />}
    </>
  );
};

FileUpload.displayName = 'FileUpload';

export default FileUpload;
