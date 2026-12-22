import { FileUploadFile } from './hooks/use-file-upload';

/** Identifies a file's row: by its id, or else by what the file itself gives away. */
export const rowKeyOf = (file: FileUploadFile): string =>
  file.id ?? `${file.webkitRelativePath ?? ''}-${file.name ?? 'file'}-${file.size ?? ''}-${file.lastModified ?? ''}`;

// Counted by row key, not by object: a controlled parent may hand back copies of the files.
export const countRows = (files: FileUploadFile[], file: FileUploadFile): number =>
  files.filter((listed) => rowKeyOf(listed) === rowKeyOf(file)).length;
