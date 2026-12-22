import React, { useEffect } from 'react';

import { FeedbackTextProps } from '../../components/form/feedback-text/feedback-text';
import { ILabelContext, useLabels } from '../../providers/label-provider';
import { TediLanguage } from '../../providers/label-provider/labels-map';

export interface FileUploadFile extends Partial<File> {
  /**
   * A unique identifier for the file, useful for tracking files in a list.
   */
  id?: string;
  /**
   * Indicates if the file is currently being uploaded. Clearing it announces the file as uploaded,
   * or as failed if it is invalid by then.
   */
  isLoading?: boolean;
  /**
   * Specifies whether the file passed validation checks (`accept`, `maxSize` and `validator`).
   */
  isValid?: boolean;
  /**
   * Why the file is invalid; `FileDropzone` shows it under the file's row. Set on files the
   * component rejects and keeps (`keepRejectedFiles`), or set it yourself, for a server error say.
   */
  error?: string;
}

export type FileRejectionType = 'size' | 'extension';

export interface RejectedFile {
  /**
   * The reason the file was rejected (either 'size' or 'extension').
   */
  type: FileRejectionType;
  /**
   * The original file object that was rejected.
   */
  file: File;
}

/**
 * Validates a selected file. Returns the reason it is rejected, or nothing (`null`, `undefined`
 * or `''`) to accept it.
 */
export type FileUploadValidator = (file: File) => string | null | undefined;

/**
 * What happens when a listed file is selected again. A single-file field has no second row to
 * rename into, so it treats `rename` as `skip`.
 *
 * - `skip` — leave the list alone. Matched on name, size, modification time and folder path, so
 *   different files sharing a name are both kept.
 * - `rename` — keep both, the newcomer as `scan (1).pdf`. Matched on the name alone.
 * - `replace` — swap the listed file for the newcomer. Matched on the name alone.
 */
export type FileUploadDuplicates = 'skip' | 'rename' | 'replace';

export interface UseFileUploadProps {
  /**
   * Specifies the allowed file types (e.g., "image/png, image/jpeg").
   */
  accept?: string;
  /**
   * The maximum file size allowed for upload, in bytes (e.g. `5 * 1024 ** 2` for 5 MB).
   */
  maxSize?: number;
  /**
   * Your own rule for each selected file: return the reason it is rejected, or nothing to accept it.
   */
  validator?: FileUploadValidator;
  /**
   * Determines if multiple files can be uploaded at once.
   * @default false
   */
  multiple?: boolean;
  /**
   * Keeps files that fail validation in the list, marked invalid, instead of discarding them.
   * @default false
   */
  keepRejectedFiles?: boolean;
  /**
   * An array of default files that are preloaded in the upload list.
   */
  defaultFiles?: FileUploadFile[];
  /**
   * Callback function triggered when files are added or changed.
   */
  onChange?: (files: FileUploadFile[]) => void;
  /**
   * Called after `onChange` for each file that leaves the list, whether removed, cleared or replaced.
   */
  onDelete?: (file: FileUploadFile) => void;
  /**
   * The file list in controlled mode: the parent updates it in response to `onChange`. Without it
   * the hook keeps its own list, starting from `defaultFiles`.
   */
  files?: FileUploadFile[];
  /**
   * How long (ms) the message stays in the live region before it is cleared.
   * @default 5000
   */
  announcementTimeout?: number;
  /**
   * Whether the restrictions (the allowed types and maximum size, written from `accept` and
   * `maxSize`) are shown in the hint. Turn it off when they are shown elsewhere: `hint` and
   * rejection errors still show.
   * @default true
   */
  showRestrictions?: boolean;
}

export interface UseFileUploadDuplicatesProps {
  /**
   * What happens when a listed file is selected again: `skip` it, `rename` the newcomer, or
   * `replace` the listed file. A single-file field treats `rename` as `skip`.
   * @default skip
   */
  duplicates?: FileUploadDuplicates;
}

export interface FileUploadFeedbackProps {
  /**
   * Guidance of your own, such as what a `validator` checks. Shown after the restrictions, in the
   * same hint.
   */
  hint?: string;
  /**
   * An error of your own, such as one the server returned. Joins the component's own rejection
   * message in one error above the hint, and marks the field invalid.
   */
  error?: string;
  /**
   * A success message, shown in the error's place, with a green border, while the field is not invalid.
   */
  success?: string;
  /**
   * Marks the field invalid without a message of its own: red border and `aria-invalid`.
   * @default false
   */
  invalid?: boolean;
  /**
   * **Deprecated.** Use `hint`, `error` or `success` instead. Mapped onto them by its `type`:
   * `error` → `error`, `valid` → `success`, anything else → `hint`.
   *
   * @deprecated Use `hint`, `error` or `success` instead.
   */
  helper?: FeedbackTextProps;
}

const BYTES_IN_KB = 1024;
const SIZE_UNITS = ['kilobyte', 'megabyte', 'gigabyte', 'terabyte'];

/**
 * Formats a byte count the way the language writes it: `1,5 MB` in Estonian, `1.5 MB` in English.
 * Units are 1024-based, like `maxSize`, and a value below one unit rolls down: `512 kB`, not `0.5 MB`.
 */
export const formatFileSize = (bytes: number, language: TediLanguage = 'et'): string => {
  if (!Number.isFinite(bytes) || bytes < 0) return '';

  let value = bytes;
  let unit = 'byte';

  for (let index = 0; value >= BYTES_IN_KB && index < SIZE_UNITS.length; index += 1) {
    value /= BYTES_IN_KB;
    unit = SIZE_UNITS[index];
  }

  const parts = new Intl.NumberFormat(language, {
    style: 'unit',
    unit,
    unitDisplay: unit === 'byte' ? 'narrow' : 'short',
    maximumFractionDigits: 1,
  }).formatToParts(value);

  // Narrow English writes `512B`, without the space every larger unit has.
  return parts
    .map((part, index) =>
      part.type === 'unit' && index > 0 && parts[index - 1].type !== 'literal' ? `\u00a0${part.value}` : part.value
    )
    .join('');
};

/** `null` and `NaN` slip past the types from loosely typed config; neither is a limit. */
const isSizeLimit = (maxSize?: number | null): maxSize is number =>
  typeof maxSize === 'number' && !Number.isNaN(maxSize);

const getDefaultHelpers = (
  { accept, maxSize }: Partial<UseFileUploadProps>,
  getLabel: ILabelContext['getLabel'],
  language?: TediLanguage
): FeedbackTextProps | undefined => {
  if (!accept && !isSizeLimit(maxSize)) return undefined;

  const text = [
    accept && `${getLabel('file-upload.accept')} ${accept.replaceAll(',', ', ')}`,
    isSizeLimit(maxSize) && `${getLabel('file-upload.max-size')} ${formatFileSize(maxSize, language)}`,
  ]
    .filter(Boolean)
    .join('. ');

  return text.length ? { text } : undefined;
};

const isPresent = (part: React.ReactNode): boolean =>
  part !== undefined && part !== null && part !== false && part !== '';

/** Joins feedback parts with `. `, keeping a non-string part (e.g. from a deprecated `helper`) as a node. */
const joinFeedback = (parts: React.ReactNode[]): React.ReactNode => {
  const present = parts.filter(isPresent);
  if (!present.length) return undefined;
  if (present.every((part) => typeof part === 'string')) return present.join('. ');

  return present.map((part, index) => React.createElement(React.Fragment, { key: index }, index > 0 && '. ', part));
};

type HelperProps = Pick<FeedbackTextProps, 'className' | 'position'>;

/**
 * What a file field shows under itself: one validation message at most (an error, or a success
 * while the field is not invalid) and one hint, each joining the component's text and the consumer's.
 */
export const getFileUploadFeedback = ({
  id,
  rejectionError,
  restrictionsHint,
  hint,
  error,
  success,
  invalid = false,
  helper,
}: FileUploadFeedbackProps & {
  /** The field's id, which the ids of its messages are built from. */
  id: string;
  rejectionError?: string;
  restrictionsHint?: React.ReactNode;
}): {
  error?: React.ReactNode;
  success?: React.ReactNode;
  hint?: React.ReactNode;
  invalid: boolean;
  ids: { error?: string; success?: string; hint?: string };
  helperProps: { error?: HelperProps; success?: HelperProps; hint?: HelperProps };
  describedBy?: string;
} => {
  const helperError = helper?.type === 'error' ? helper.text : undefined;
  const helperSuccess = helper?.type === 'valid' ? helper.text : undefined;
  const helperHint = helper && helper.type !== 'error' && helper.type !== 'valid' ? helper.text : undefined;

  const ownError = error ?? helperError;
  const ownSuccess = success || helperSuccess || undefined;
  const ownHint = hint ?? helperHint;

  const errorText = joinFeedback([rejectionError, ownError]);
  const isInvalid = invalid || !!errorText;
  const successText = isInvalid ? undefined : ownSuccess;
  const hintText = joinFeedback([restrictionsHint, ownHint]);

  // A deprecated `helper` keeps its id, class and position on the message its text lands in.
  const isHelpers = (own: React.ReactNode, helperText: React.ReactNode): boolean =>
    isPresent(helperText) && own === helperText;
  const idFor = (suffix: string, own: React.ReactNode, helperText: React.ReactNode): string =>
    (isHelpers(own, helperText) && helper?.id) || `${id}-${suffix}`;
  const propsFor = (own: React.ReactNode, helperText: React.ReactNode): HelperProps | undefined =>
    isHelpers(own, helperText) ? { className: helper?.className, position: helper?.position } : undefined;
  const ids = {
    error: errorText ? idFor('error', ownError, helperError) : undefined,
    success: successText ? idFor('success', ownSuccess, helperSuccess) : undefined,
    hint: hintText ? idFor('helper', ownHint, helperHint) : undefined,
  };

  return {
    error: errorText,
    success: successText,
    hint: hintText,
    invalid: isInvalid,
    ids,
    helperProps: {
      error: propsFor(ownError, helperError),
      success: propsFor(ownSuccess, helperSuccess),
      hint: propsFor(ownHint, helperHint),
    },
    describedBy: [ids.error, ids.success, ids.hint].filter(Boolean).join(' ') || undefined,
  };
};

const generateId = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/** A file is invalid when it is marked so, or when it carries an error. */
const isInvalidFile = (file: FileUploadFile): boolean => file.isValid === false || !!file.error;

const countBy = <T>(items: T[]): Map<T, number> =>
  items.reduce((counts, item) => counts.set(item, (counts.get(item) ?? 0) + 1), new Map<T, number>());

// `/` cannot be part of a file name, so this never meets a real one.
const toDetailKey = (file: FileUploadFile): string => `${file.name}/${file.size}/${file.lastModified}`;

// Without an id, a file is tracked by its name and by name, size and mtime, whichever are unique,
// so removing a namesake doesn't lose it.
const uploadKeysOf = (files: FileUploadFile[]): unknown[][] => {
  const named = files.filter((file) => file.id === undefined && file.name !== undefined);
  const names = countBy(named.map((file) => file.name));
  const details = countBy(named.map(toDetailKey));

  return files.map((file) => {
    if (file.id !== undefined) return [file.id];
    if (file.name === undefined) return [file];

    const keys: unknown[] = [];
    if (details.get(toDetailKey(file)) === 1) keys.push(toDetailKey(file));
    if (names.get(file.name) === 1) keys.push(file.name);

    return keys.length ? keys : [file];
  });
};

/**
 * Two files are considered the same when name, size and lastModified all match. The folder
 * path joins them, which keeps two such files from one folder upload apart.
 */
const isSameFile = (a: FileUploadFile, b: FileUploadFile): boolean =>
  a.name === b.name &&
  a.size === b.size &&
  a.lastModified === b.lastModified &&
  (a.webkitRelativePath ?? '') === (b.webkitRelativePath ?? '');

/**
 * Copies a file, optionally under a new name. A folder upload's path is read-only, so it is
 * redefined onto the copy, with its last segment following the name.
 */
const copyFile = (file: File, name: string = file.name): File => {
  const copy = new File([file], name, { type: file.type, lastModified: file.lastModified });

  if (file.webkitRelativePath) {
    Object.defineProperty(copy, 'webkitRelativePath', {
      value: file.webkitRelativePath.replace(/[^/]+$/, () => name),
      configurable: true,
    });
  }

  return copy;
};

const toNameKey = (file: FileUploadFile): string => (file.name ?? '').toLowerCase();

const getAcceptedExtensions = (accept?: string): string[] =>
  (accept ?? '')
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter((token) => token.startsWith('.'));

/**
 * A free name for each incoming file whose name is taken. The counter goes before the extension;
 * a double extension listed in `accept`, such as `.tar.gz`, counts as one.
 */
const getFreeNames = (listed: FileUploadFile[], incoming: File[], extensions: string[]): Map<File, string> => {
  const taken = new Set(listed.map(toNameKey));
  const names = new Map<File, string>();

  incoming.forEach((file) => {
    if (!taken.has(toNameKey(file))) {
      taken.add(toNameKey(file));
      return;
    }

    const lower = file.name.toLowerCase();
    const configured = extensions
      .filter((candidate) => lower.endsWith(candidate))
      .sort((a, b) => b.length - a.length)[0];
    const dot = configured ? file.name.length - configured.length : file.name.lastIndexOf('.');
    const stem = dot > 0 ? file.name.slice(0, dot) : file.name;
    const extension = dot > 0 ? file.name.slice(dot) : '';

    let counter = 1;
    let name = `${stem} (${counter})${extension}`;

    while (taken.has(name.toLowerCase())) {
      counter += 1;
      name = `${stem} (${counter})${extension}`;
    }

    taken.add(name.toLowerCase());
    names.set(file, name);
  });

  return names;
};

interface FileRejection {
  name: string;
  reasons: FileRejectionType[];
  message?: string;
}

// A screen reader busy with a closing dialog or a focus move drops a message inserted meanwhile.
const ANNOUNCEMENT_DELAY = 700;

export const useFileUpload = (props: UseFileUploadProps & UseFileUploadDuplicatesProps) => {
  const { getLabel, locale } = useLabels();
  const {
    accept,
    maxSize,
    validator,
    multiple = false,
    keepRejectedFiles = false,
    duplicates = 'skip',
    defaultFiles = [],
    onChange,
    onDelete,
    files,
    announcementTimeout = 5000,
    showRestrictions = true,
  } = props;

  const isControlled = files !== undefined;
  const [innerFiles, setInnerFiles] = React.useState<FileUploadFile[]>(defaultFiles);
  const actualFiles = isControlled ? files : innerFiles;

  const restrictionsHint = showRestrictions ? getDefaultHelpers({ accept, maxSize }, getLabel, locale) : undefined;

  /** Reasons of the kept rejected files, by file id. */
  const rejectionsById = React.useRef(new Map<string, FileRejection>());
  /** Rejected files of the last selection that are not listed: nothing else shows their reason. */
  const [unlistedRejections, setUnlistedRejections] = React.useState<FileRejection[]>([]);

  const [announcement, setAnnouncement] = React.useState<string>('');
  const isMounted = React.useRef(true);
  const announceShowTimer = React.useRef<ReturnType<typeof setTimeout>>();
  const announceHideTimer = React.useRef<ReturnType<typeof setTimeout>>();
  /** Messages waiting out the delay, in the order they happened. */
  const pendingMessages = React.useRef<string[]>([]);

  useEffect(() => {
    // Set on every mount: StrictMode mounts twice in development, and the first cleanup must not
    // silence the field for good.
    isMounted.current = true;

    return () => {
      isMounted.current = false;
      if (announceShowTimer.current) clearTimeout(announceShowTimer.current);
      if (announceHideTimer.current) clearTimeout(announceHideTimer.current);
      // Refs outlive a cleanup that is followed by a re-run, and a stale wait would swallow upload results.
      announceShowTimer.current = undefined;
      announceHideTimer.current = undefined;
      pendingMessages.current = [];
    };
  }, []);

  // Restarts the wait, so quick removals are read together instead of cutting each other off.
  const announce = React.useCallback(
    (message: string, isUploadResult = false) => {
      if (!message || !isMounted.current) return;

      pendingMessages.current.push(message);
      // Upload results can trickle in for a long time; they join the wait instead of extending it.
      if (isUploadResult && announceShowTimer.current) return;

      setAnnouncement('');
      if (announceShowTimer.current) clearTimeout(announceShowTimer.current);
      if (announceHideTimer.current) clearTimeout(announceHideTimer.current);
      announceShowTimer.current = setTimeout(() => {
        const text = pendingMessages.current.join('. ');

        announceShowTimer.current = undefined;
        pendingMessages.current = [];
        if (!isMounted.current) return;
        setAnnouncement(text);
        announceHideTimer.current = setTimeout(() => {
          if (isMounted.current) setAnnouncement('');
        }, announcementTimeout);
      }, ANNOUNCEMENT_DELAY);
    },
    [announcementTimeout]
  );

  /** How each listed file was doing when the list was last seen. */
  const uploadStates = React.useRef(new Map<unknown, { loading: boolean; invalid: boolean }>());

  // Announces an upload the consumer reports back through `isLoading` and `isValid`. A file new to
  // the list is skipped: its selection announced it.
  useEffect(() => {
    const uploaded: string[] = [];
    const failed: string[] = [];
    const next = new Map<unknown, { loading: boolean; invalid: boolean }>();

    const keys = uploadKeysOf(actualFiles);

    actualFiles.forEach((file, index) => {
      const fileKeys = keys[index];
      const before = fileKeys.map((key) => uploadStates.current.get(key)).find(Boolean);
      const quoted = `'${file.name ?? ''}'`;
      const invalid = isInvalidFile(file);
      const settled = !!before && !file.isLoading;

      if (settled && invalid && (before.loading || !before.invalid)) {
        failed.push(
          [getLabel('file-upload.upload-failed', quoted), file.error?.replace(/[\s.]+$/, '')].filter(Boolean).join('. ')
        );
      } else if (settled && !invalid && before.loading) {
        uploaded.push(quoted);
      }

      const state = { loading: !!file.isLoading, invalid };
      fileKeys.forEach((key) => next.set(key, state));
    });
    uploadStates.current = next;

    const messages = [
      ...failed,
      uploaded.length > 0 && getLabel('file-upload.uploaded', uploaded.join(', '), uploaded.length.toString()),
    ].filter(Boolean);

    if (messages.length) announce(messages.join('. '), true);
  }, [actualFiles, announce, getLabel]);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const validFileType = (file: File) => {
    if (!accept) return true;

    const fileTypes = accept
      .split(',')
      .map((type) => type.trim().toLowerCase())
      .filter(Boolean);
    const fileName = file.name.toLowerCase();
    const fileMimeType = file.type.toLowerCase();

    // Mirrors how the browser reads `accept`: an extension matches the end of the name, so a
    // double extension such as `.tar.gz` is held to as a whole.
    return fileTypes.some((type) => {
      if (type === '*' || type === '*/*') return true;
      if (type.startsWith('.')) return fileName.endsWith(type);
      if (type.endsWith('/*')) return fileMimeType.startsWith(type.slice(0, -1));
      return type === fileMimeType;
    });
  };

  /**
   * One message for every rejection: built-in reasons first, grouped by reason, then each
   * validator reason followed by the files it rejected.
   */
  const getRejectionSummary = (rejections: FileRejection[]): string | undefined => {
    const builtIn: Record<FileRejectionType, string[]> = { extension: [], size: [] };
    const custom = new Map<string, string[]>();

    rejections.forEach(({ name, reasons, message }) => {
      const quoted = `'${name}'`;
      reasons.forEach((reason) => builtIn[reason].push(quoted));
      if (message) {
        const names = custom.get(message);

        if (names) names.push(quoted);
        else custom.set(message, [quoted]);
      }
    });

    return (
      [
        ...(Object.entries(builtIn) as [FileRejectionType, string[]][])
          .filter(([, names]) => names.length)
          .map(([reason, names]) =>
            getLabel(`file-upload.${reason}-rejected`, names.join(', '), names.length.toString())
          ),
        ...Array.from(custom, ([message, names]) => `${message.replace(/[\s.]+$/, '')}: ${names.join(', ')}`),
      ].join('. ') || undefined
    );
  };

  const keptRejections = keepRejectedFiles
    ? actualFiles
        .filter((file) => file.isValid === false && file.id && rejectionsById.current.has(file.id))
        .map((file) => rejectionsById.current.get(file.id as string) as FileRejection)
    : [];
  const selectionError = getRejectionSummary(unlistedRejections);
  const rejectionError = [getRejectionSummary(keptRejections), selectionError].filter(Boolean).join('. ') || undefined;
  const errorHelper: FeedbackTextProps | undefined = rejectionError
    ? { type: 'error', text: rejectionError }
    : undefined;
  const uploadErrorHelper = errorHelper ?? restrictionsHint;

  // A single-file field holds one file, so it has no second row to rename into. `replace` stays:
  // it lets the user pick the same file again, to retry a failed upload.
  const strategy = !multiple && duplicates === 'rename' ? 'skip' : duplicates;

  /**
   * Splits off the repeats `skip` leaves out. It matches on more than the name, since two different
   * files sharing one are common; `rename` and `replace` resolve the collision by name instead.
   */
  const resolveDuplicates = (selected: File[]): { skipped: File[]; fresh: File[] } => {
    if (strategy !== 'skip') return { skipped: [], fresh: selected };

    return selected.reduce<{ skipped: File[]; fresh: File[] }>(
      (acc, file) => {
        const isRepeat =
          actualFiles.some((existing) => isSameFile(existing, file)) ||
          acc.fresh.some((candidate) => isSameFile(candidate, file));
        (isRepeat ? acc.skipped : acc.fresh).push(file);
        return acc;
      },
      { skipped: [], fresh: [] }
    );
  };

  /** The listed files a selection keeps: under `replace`, only a file that passed displaces its namesake. */
  const getRetainedFiles = (kept: FileUploadFile[]): FileUploadFile[] => {
    if (strategy !== 'replace') return actualFiles;

    const displaced = new Set(kept.filter((file) => file.isValid).map(toNameKey));
    return actualFiles.filter((file) => !displaced.has(toNameKey(file)));
  };

  // A controlled parent may keep the file, or list it later, so a reason is dropped only when the
  // hook itself takes the file out.
  const forgetReason = (file: FileUploadFile): void => {
    if (!isControlled && file.id) rejectionsById.current.delete(file.id);
  };

  const onFileChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
    if (event.target.files) {
      const { skipped, fresh } = resolveDuplicates(Array.from(event.target.files));

      // Every rule a file breaks is reported, not just the first.
      const checked = fresh.map((file) => {
        const reasons: FileRejectionType[] = [];
        if (!validFileType(file)) reasons.push('extension');
        // A limit of 0 is a limit and not "no limit".
        if (isSizeLimit(maxSize) && file.size > maxSize) reasons.push('size');
        const message = validator?.(file) || undefined;

        return { file, reasons, message, isValid: !reasons.length && !message };
      });

      // Only a listed file takes a free name, so a discarded one is reported under the name the user picked.
      const freeNames =
        strategy === 'rename'
          ? getFreeNames(
              actualFiles,
              checked.filter((entry) => entry.isValid || keepRejectedFiles).map((entry) => entry.file),
              getAcceptedExtensions(accept)
            )
          : undefined;

      const rejections = new Map<FileUploadFile, FileRejection>();
      const candidates: FileUploadFile[] = checked.map(({ file, reasons, message, isValid }) => {
        // A kept file carries its own reason, shown beside it in a list.
        const error =
          keepRejectedFiles && !isValid
            ? [...reasons.map((reason) => getLabel(`file-dropzone.file-rejected-${reason}`)), message]
                .filter(Boolean)
                .join('. ')
            : undefined;

        const candidate = Object.assign(
          copyFile(file, freeNames?.get(file)),
          { id: generateId(), isLoading: false, isValid },
          error ? { error } : {}
        );
        if (!isValid) rejections.set(candidate, { name: candidate.name, reasons, message });

        return candidate;
      });

      const kept = keepRejectedFiles ? candidates : candidates.filter((file) => file.isValid);

      // A single-file field holds the first file that passed, not a rejected one picked alongside it.
      const single = kept.find((file) => file.isValid) ?? kept[0];
      // The file kept when a selection brought more valid files than a single-file field holds.
      const trimmed = !multiple && kept.filter((file) => file.isValid).length > 1 ? single : undefined;

      // A rejected newcomer never takes the place of a valid file.
      const displaces = !!single?.isValid || actualFiles.every(isInvalidFile);

      let newFiles = actualFiles;
      if (kept.length && (multiple || displaces)) {
        newFiles = multiple ? [...getRetainedFiles(kept), ...kept] : [single];
      }

      const unlisted: FileRejection[] = [];
      rejections.forEach((rejection, file) => {
        if (!newFiles.includes(file)) unlisted.push(rejection);
        else if (file.id) rejectionsById.current.set(file.id, rejection);
      });

      if (newFiles !== actualFiles && !isControlled) {
        setInnerFiles(newFiles);
      }
      onChange?.(newFiles);

      // A replaced file leaves the list too, so it is reported like a removed one.
      actualFiles
        .filter((file) => !newFiles.includes(file))
        .forEach((file) => {
          forgetReason(file);
          onDelete?.(file);
        });

      // Announced: everything this selection rejected. Shown under the field: only what is not listed.
      const selectionSummary = getRejectionSummary(Array.from(rejections.values()));
      setUnlistedRejections(unlisted);

      // The results of one selection are announced as one message.
      const addedCount = multiple ? kept.filter((file) => file.isValid).length : Number(!!single?.isValid);
      const messages = [
        selectionSummary,
        skipped.length &&
          getLabel(
            'file-upload.duplicates-skipped',
            skipped.map((file) => `'${file.name}'`).join(', '),
            skipped.length.toString()
          ),
        trimmed
          ? getLabel('file-dropzone.single-file-kept', trimmed.name ?? '')
          : addedCount > 0 && getLabel('file-upload.added', addedCount.toString()),
      ].filter(Boolean) as string[];

      if (messages.length) {
        announce(messages.join('. '));
      }

      event.target.value = '';
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const onFileRemove = (file: FileUploadFile): void => {
    const newFiles = actualFiles.filter((f) => f !== file);

    if (!isControlled) {
      setInnerFiles(newFiles);
    }
    forgetReason(file);
    onChange?.(newFiles);
    onDelete?.(file);

    if (newFiles.length === 0 || (isInvalidFile(file) && !newFiles.some(isInvalidFile))) {
      setUnlistedRejections([]);
    }

    announce(getLabel('file-upload.removed', file.name ?? ''));

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClear = (): FileUploadFile[] => {
    const deletedFiles = [...actualFiles];

    if (!isControlled) {
      setInnerFiles([]);
    }
    onChange?.([]);
    deletedFiles.forEach((file) => {
      forgetReason(file);
      onDelete?.(file);
    });
    setUnlistedRejections([]);

    announce(getLabel('file-upload.cleared'));

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    return deletedFiles;
  };

  /** Drops the summary of the discarded files, for a field that decides itself when it is resolved. */
  const clearSelectionError = React.useCallback(() => setUnlistedRejections([]), []);

  return {
    innerFiles: actualFiles,
    uploadErrorHelper,
    errorHelper,
    /** Every rejected file the field reports: the listed ones, then the last selection's unlisted ones. */
    rejectionError,
    /** The rejected files of the last selection that are not listed, with their reasons. */
    unlistedRejectionError: selectionError,
    restrictionsHint,
    onFileChange,
    onFileRemove,
    handleClear,
    clearSelectionError,
    fileInputRef,
    announcement,
  };
};
