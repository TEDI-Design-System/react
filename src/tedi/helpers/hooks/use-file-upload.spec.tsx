import { act, renderHook } from '@testing-library/react';
import React from 'react';

import { formatFileSize, getFileUploadFeedback, useFileUpload } from './use-file-upload';

import '@testing-library/jest-dom';

/** Quotes a file name the way the rejection messages do. */
const q = (name: string) => `'${name}'`;

/** Appended to every label, so a test can stand in for a language switch. */
let mockLanguageSuffix = '';

jest.mock('../../providers/label-provider', () => ({
  useLabels: () => ({
    getLabel: (key: string, ...args: string[]) => [key, ...args].join(' ') + mockLanguageSuffix,
  }),
}));

const oversizedFile = (name: string): File => new File(['a'.repeat(2000)], name, { type: 'image/jpeg' });
const makeFile = (name: string, type: string): File => new File(['x'], name, { type });
const changeEvent = (files: File[]): React.ChangeEvent<HTMLInputElement> =>
  ({ target: { files } } as unknown as React.ChangeEvent<HTMLInputElement>);

describe('useFileUpload — accept matching', () => {
  it('accepts files matching a group wildcard (`image/*`), not just exact MIME types', () => {
    const onChange = jest.fn();
    const { result } = renderHook(() => useFileUpload({ accept: 'image/*', onChange }));

    act(() => result.current.onFileChange(changeEvent([makeFile('photo.png', 'image/png')])));

    expect(onChange).toHaveBeenLastCalledWith([expect.objectContaining({ name: 'photo.png', isValid: true })]);
  });

  it('accepts any file under a universal wildcard (`*/*`)', () => {
    const onChange = jest.fn();
    const { result } = renderHook(() => useFileUpload({ accept: '*/*', onChange }));

    act(() => result.current.onFileChange(changeEvent([makeFile('data.bin', 'application/octet-stream')])));

    expect(onChange).toHaveBeenLastCalledWith([expect.objectContaining({ name: 'data.bin', isValid: true })]);
  });

  it('rejects a file whose type is outside a group wildcard', () => {
    const onChange = jest.fn();
    const { result } = renderHook(() => useFileUpload({ accept: 'image/*', onChange }));

    act(() => result.current.onFileChange(changeEvent([makeFile('doc.pdf', 'application/pdf')])));

    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it('keeps a rejected single file (marked invalid) when keepRejectedFiles is set, even without multiple', () => {
    const onChange = jest.fn();
    const { result } = renderHook(() => useFileUpload({ accept: 'image/*', keepRejectedFiles: true, onChange }));

    act(() => result.current.onFileChange(changeEvent([makeFile('doc.pdf', 'application/pdf')])));

    expect(onChange).toHaveBeenLastCalledWith([expect.objectContaining({ name: 'doc.pdf', isValid: false })]);
    expect(result.current.innerFiles).toHaveLength(1);
    expect(result.current.errorHelper).toBeDefined();
  });
});

describe('useFileUpload — more files than a single-file field holds', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const select = (props: Parameters<typeof useFileUpload>[0], files: File[]) => {
    const view = renderHook(() => useFileUpload(props));

    act(() => view.result.current.onFileChange(changeEvent(files)));
    act(() => {
      jest.advanceTimersByTime(700);
    });

    return view.result;
  };

  it('keeps the first file and says only one can be added', () => {
    const result = select({}, [makeFile('a.pdf', 'application/pdf'), makeFile('b.pdf', 'application/pdf')]);

    expect(result.current.innerFiles.map((file) => file.name)).toEqual(['a.pdf']);
    expect(result.current.announcement).toBe('file-dropzone.single-file-kept a.pdf');
  });

  it('keeps the first file that passes, not a rejected one ahead of it', () => {
    const result = select({ accept: '.pdf', keepRejectedFiles: true }, [
      makeFile('photo.png', 'image/png'),
      makeFile('a.pdf', 'application/pdf'),
      makeFile('b.pdf', 'application/pdf'),
    ]);

    expect(result.current.innerFiles).toEqual([expect.objectContaining({ name: 'a.pdf', isValid: true })]);
    expect(result.current.announcement).toBe(
      `file-upload.extension-rejected ${q('photo.png')} 1. file-dropzone.single-file-kept a.pdf`
    );
  });

  it('announces a plain addition when only one of the files passes', () => {
    const result = select({ accept: '.pdf' }, [
      makeFile('photo.png', 'image/png'),
      makeFile('a.pdf', 'application/pdf'),
    ]);

    expect(result.current.innerFiles.map((file) => file.name)).toEqual(['a.pdf']);
    expect(result.current.announcement).toBe(`file-upload.extension-rejected ${q('photo.png')} 1. file-upload.added 1`);
  });

  it('keeps every file, with the usual announcement, when multiple is set', () => {
    const result = select({ multiple: true }, [
      makeFile('a.pdf', 'application/pdf'),
      makeFile('b.pdf', 'application/pdf'),
    ]);

    expect(result.current.innerFiles).toHaveLength(2);
    expect(result.current.announcement).toBe('file-upload.added 2');
  });
});

describe('useFileUpload — replacing the file of a single-file field', () => {
  const pdf = (name: string) => makeFile(name, 'application/pdf');

  afterEach(() => jest.useRealTimers());

  it('calls onDelete for the replaced file, after onChange', () => {
    const calls: string[] = [];
    const { result } = renderHook(() =>
      useFileUpload({
        defaultFiles: [{ id: '1', name: 'old.pdf' }],
        onChange: (files) => calls.push(`change ${files.map((file) => file.name)}`),
        onDelete: (file) => calls.push(`delete ${file.name}`),
      })
    );

    act(() => result.current.onFileChange(changeEvent([pdf('new.pdf')])));

    expect(result.current.innerFiles.map((file) => file.name)).toEqual(['new.pdf']);
    expect(calls).toEqual(['change new.pdf', 'delete old.pdf']);
  });

  it('skips the same file picked again, leaving the field as it is', () => {
    jest.useFakeTimers();
    const onDelete = jest.fn();
    const { result } = renderHook(() => useFileUpload({ onDelete }));

    act(() => result.current.onFileChange(changeEvent([sizedFile('scan.pdf', 3)])));
    const listed = result.current.innerFiles[0];
    act(() => {
      jest.advanceTimersByTime(700);
    });

    act(() => result.current.onFileChange(changeEvent([sizedFile('scan.pdf', 3)])));
    act(() => {
      jest.advanceTimersByTime(700);
    });

    expect(result.current.innerFiles).toEqual([listed]);
    expect(result.current.innerFiles[0]).toBe(listed);
    expect(onDelete).not.toHaveBeenCalled();
    expect(result.current.announcement).toBe(`file-upload.duplicates-skipped ${q('scan.pdf')} 1`);
  });

  it('still replaces the file with a different one of the same name', () => {
    const { result } = renderHook(() => useFileUpload({}));

    act(() => result.current.onFileChange(changeEvent([sizedFile('scan.pdf', 3)])));
    act(() => result.current.onFileChange(changeEvent([sizedFile('scan.pdf', 9)])));

    expect(result.current.innerFiles).toHaveLength(1);
    expect(result.current.innerFiles[0].size).toBe(9);
  });

  it('replaces the file with the same file picked again under replace, so a failed upload can be retried', () => {
    jest.useFakeTimers();
    const onDelete = jest.fn();
    const { result } = renderHook(() => useFileUpload({ duplicates: 'replace', onDelete }));

    act(() => result.current.onFileChange(changeEvent([sizedFile('scan.pdf', 3)])));
    const listed = result.current.innerFiles[0];
    act(() => {
      jest.advanceTimersByTime(700);
    });

    act(() => result.current.onFileChange(changeEvent([sizedFile('scan.pdf', 3)])));
    act(() => {
      jest.advanceTimersByTime(700);
    });

    expect(result.current.innerFiles).toHaveLength(1);
    expect(result.current.innerFiles[0]).not.toBe(listed);
    expect(result.current.innerFiles[0]).toEqual(expect.objectContaining({ name: 'scan.pdf', isValid: true }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledWith(listed);
    expect(result.current.announcement).toBe('file-upload.added 1');
  });

  it('skips the same file picked again under rename too: there is no second row to rename into', () => {
    jest.useFakeTimers();
    const { result } = renderHook(() => useFileUpload({ duplicates: 'rename' }));

    act(() => result.current.onFileChange(changeEvent([sizedFile('scan.pdf', 3)])));
    const listed = result.current.innerFiles[0];
    act(() => {
      jest.advanceTimersByTime(700);
    });

    act(() => result.current.onFileChange(changeEvent([sizedFile('scan.pdf', 3)])));
    act(() => {
      jest.advanceTimersByTime(700);
    });

    expect(result.current.innerFiles).toHaveLength(1);
    expect(result.current.innerFiles[0]).toBe(listed);
    expect(result.current.announcement).toBe(`file-upload.duplicates-skipped ${q('scan.pdf')} 1`);
  });

  it.each(['rename', 'replace'] as const)(
    'replaces the file with a different one of the same name under %s, which keeps its name',
    (duplicates) => {
      const { result } = renderHook(() => useFileUpload({ duplicates }));

      act(() => result.current.onFileChange(changeEvent([sizedFile('scan.pdf', 3)])));
      act(() => result.current.onFileChange(changeEvent([sizedFile('scan.pdf', 9)])));

      expect(result.current.innerFiles.map((file) => [file.name, file.size])).toEqual([['scan.pdf', 9]]);
    }
  );

  it('leaves the listed files alone when a multiple field gains one', () => {
    const onDelete = jest.fn();
    const { result } = renderHook(() =>
      useFileUpload({ multiple: true, defaultFiles: [{ id: '1', name: 'old.pdf' }], onDelete })
    );

    act(() => result.current.onFileChange(changeEvent([pdf('new.pdf')])));

    expect(result.current.innerFiles).toHaveLength(2);
    expect(onDelete).not.toHaveBeenCalled();
  });
});

describe('useFileUpload — removing files', () => {
  it('calls onDelete after onChange when a file is removed or the field cleared', () => {
    const calls: string[] = [];
    const { result } = renderHook(() =>
      useFileUpload({
        multiple: true,
        defaultFiles: [
          { id: '1', name: 'a.pdf' },
          { id: '2', name: 'b.pdf' },
          { id: '3', name: 'c.pdf' },
        ],
        onChange: (files) => calls.push(`change ${files.length}`),
        onDelete: (file) => calls.push(`delete ${file.name}`),
      })
    );

    act(() => result.current.onFileRemove(result.current.innerFiles[0]));
    act(() => {
      result.current.handleClear();
    });

    expect(calls).toEqual(['change 2', 'delete a.pdf', 'change 0', 'delete b.pdf', 'delete c.pdf']);
  });
});

describe('useFileUpload — a controlled list that keeps a file the user removed', () => {
  it('keeps the reason of a rejected file while the file is still listed', () => {
    const onChange = jest.fn();
    const view = renderHook(
      ({ files }) => useFileUpload({ files, onChange, multiple: true, accept: '.pdf', keepRejectedFiles: true }),
      { initialProps: { files: [] as NonNullable<Parameters<typeof useFileUpload>[0]['files']> } }
    );
    const reason = `file-upload.extension-rejected ${q('notes.txt')} 1`;

    act(() => view.result.current.onFileChange(changeEvent([makeFile('notes.txt', 'text/plain')])));
    const listed = onChange.mock.calls[0][0];
    view.rerender({ files: listed });

    expect(view.result.current.rejectionError).toBe(reason);

    // The parent is asked to remove the file, and does not.
    act(() => view.result.current.onFileRemove(listed[0]));
    view.rerender({ files: listed });

    expect(view.result.current.rejectionError).toBe(reason);
  });

  it('keeps the reasons of a selection the parent has not listed yet', () => {
    const onChange = jest.fn();
    const view = renderHook(
      ({ files }) => useFileUpload({ files, onChange, multiple: true, accept: '.pdf', keepRejectedFiles: true }),
      { initialProps: { files: [] as NonNullable<Parameters<typeof useFileUpload>[0]['files']> } }
    );

    // A second selection arrives before the parent has listed the first.
    act(() => view.result.current.onFileChange(changeEvent([makeFile('notes.txt', 'text/plain')])));
    act(() => view.result.current.onFileChange(changeEvent([makeFile('todo.txt', 'text/plain')])));
    view.rerender({ files: [...onChange.mock.calls[0][0], ...onChange.mock.calls[1][0]] });

    expect(view.result.current.rejectionError).toBe(
      `file-upload.extension-rejected ${q('notes.txt')}, ${q('todo.txt')} 2`
    );
  });
});

describe('useFileUpload — a maxSize of zero', () => {
  it('is a limit, not "no limit": it shows in the hint and rejects a file with content', () => {
    const { result } = renderHook(() => useFileUpload({ maxSize: 0, multiple: true }));

    expect(result.current.restrictionsHint?.text).toMatch(/^file-upload\.max-size 0\sB$/);

    act(() => result.current.onFileChange(changeEvent([sizedFile('report.pdf', 100), sizedFile('empty.pdf', 0)])));

    expect(result.current.innerFiles.map((file) => file.name)).toEqual(['empty.pdf']);
    expect(result.current.errorHelper?.text).toBe(`file-upload.size-rejected ${q('report.pdf')} 1`);
  });

  it.each([null, Number.NaN])('treats a maxSize of %p as no limit', (maxSize) => {
    const { result } = renderHook(() => useFileUpload({ maxSize: maxSize as unknown as number, multiple: true }));

    expect(result.current.restrictionsHint).toBeUndefined();

    act(() => result.current.onFileChange(changeEvent([sizedFile('report.pdf', 100)])));

    expect(result.current.innerFiles).toHaveLength(1);
    expect(result.current.errorHelper).toBeUndefined();
  });

  it('leaves size unlimited when maxSize is not set', () => {
    const { result } = renderHook(() => useFileUpload({ multiple: true }));

    expect(result.current.restrictionsHint).toBeUndefined();

    act(() => result.current.onFileChange(changeEvent([sizedFile('report.pdf', 100)])));

    expect(result.current.innerFiles).toHaveLength(1);
    expect(result.current.errorHelper).toBeUndefined();
  });
});

describe('useFileUpload — accept matched on the end of the file name', () => {
  const accepted = (accept: string, file: File) => {
    const { result } = renderHook(() => useFileUpload({ accept, keepRejectedFiles: true }));

    act(() => result.current.onFileChange(changeEvent([file])));

    return result.current.innerFiles[0].isValid;
  };

  it('holds a double extension to as a whole', () => {
    expect(accepted('.tar.gz', makeFile('archive.tar.gz', 'application/gzip'))).toBe(true);
    expect(accepted('.tar.gz', makeFile('notes.gz', 'application/gzip'))).toBe(false);
  });

  it('ignores case in the name and in accept', () => {
    expect(accepted('.PDF', makeFile('Report.pdf', 'application/pdf'))).toBe(true);
    expect(accepted('.pdf', makeFile('REPORT.PDF', 'application/pdf'))).toBe(true);
  });

  it('does not match an extension in the middle of the name', () => {
    expect(accepted('.pdf', makeFile('report.pdf.exe', ''))).toBe(false);
  });

  it('does not let an empty accept entry admit a file with no type', () => {
    expect(accepted('.pdf, ', makeFile('notes', ''))).toBe(false);
  });

  it('still accepts everything for * and */*', () => {
    expect(accepted('*', makeFile('notes', ''))).toBe(true);
    expect(accepted('*/*', makeFile('notes.xyz', ''))).toBe(true);
  });
});

describe('useFileUpload — a rejected file in a single-file field that keeps rejected files', () => {
  const big = (name: string) => sizedFile(name, 20);
  const small = (name: string) => sizedFile(name, 5);
  const setup = (defaultFiles: { id: string; name: string; isValid?: boolean; error?: string }[] = []) => {
    const onDelete = jest.fn();
    const view = renderHook(() => useFileUpload({ maxSize: 10, keepRejectedFiles: true, defaultFiles, onDelete }));

    return { result: view.result, onDelete };
  };

  it('lists it, with its own reason, when the field is empty', () => {
    const { result } = setup();

    act(() => result.current.onFileChange(changeEvent([big('big.pdf')])));

    expect(result.current.innerFiles).toEqual([expect.objectContaining({ name: 'big.pdf', isValid: false })]);
    expect(result.current.unlistedRejectionError).toBeUndefined();
    expect(result.current.errorHelper?.text).toBe(`file-upload.size-rejected ${q('big.pdf')} 1`);
  });

  it('replaces a file that carries an error, though it is not marked invalid', () => {
    const { result, onDelete } = setup([{ id: '1', name: 'cv.pdf', error: 'Server error' }]);

    act(() => result.current.onFileChange(changeEvent([big('big.pdf')])));

    expect(result.current.innerFiles).toEqual([expect.objectContaining({ name: 'big.pdf', isValid: false })]);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('leaves a valid file in place and names the rejected one under the field', () => {
    const old = { id: '1', name: 'cv.pdf' };
    const { result, onDelete } = setup([old]);

    act(() => result.current.onFileChange(changeEvent([big('big.pdf')])));

    expect(result.current.innerFiles).toEqual([old]);
    expect(onDelete).not.toHaveBeenCalled();
    expect(result.current.unlistedRejectionError).toBe(`file-upload.size-rejected ${q('big.pdf')} 1`);
    expect(result.current.errorHelper?.text).toBe(`file-upload.size-rejected ${q('big.pdf')} 1`);
  });

  it('replaces a file that was itself rejected', () => {
    const old = { id: '1', name: 'old.pdf', isValid: false };
    const { result, onDelete } = setup([old]);

    act(() => result.current.onFileChange(changeEvent([big('big.pdf')])));

    expect(result.current.innerFiles.map((file) => file.name)).toEqual(['big.pdf']);
    expect(onDelete).toHaveBeenCalledWith(old);
  });

  it('names the rejected file a valid one was picked over', () => {
    const { result } = setup();

    act(() => result.current.onFileChange(changeEvent([big('big.pdf'), small('small.pdf')])));

    expect(result.current.innerFiles.map((file) => file.name)).toEqual(['small.pdf']);
    expect(result.current.unlistedRejectionError).toBe(`file-upload.size-rejected ${q('big.pdf')} 1`);
  });

  it('has nothing unlisted when a multiple field keeps every rejected file', () => {
    const { result } = renderHook(() => useFileUpload({ maxSize: 10, keepRejectedFiles: true, multiple: true }));

    act(() => result.current.onFileChange(changeEvent([big('big.pdf'), small('small.pdf')])));

    expect(result.current.innerFiles).toHaveLength(2);
    expect(result.current.unlistedRejectionError).toBeUndefined();
  });
});

describe('useFileUpload — rejection summaries after a language switch', () => {
  afterEach(() => {
    mockLanguageSuffix = '';
  });

  it('writes the summary of the unlisted files in the current language', () => {
    const { result, rerender } = renderHook(() => useFileUpload({ maxSize: 10, multiple: true }));

    act(() => result.current.onFileChange(changeEvent([sizedFile('big.pdf', 20)])));
    mockLanguageSuffix = ' (en)';
    rerender();

    expect(result.current.unlistedRejectionError).toBe(`file-upload.size-rejected ${q('big.pdf')} 1 (en)`);
  });

  it('writes the summary of the kept files in the current language', () => {
    const { result, rerender } = renderHook(() =>
      useFileUpload({ maxSize: 10, multiple: true, keepRejectedFiles: true })
    );

    act(() => result.current.onFileChange(changeEvent([sizedFile('big.pdf', 20)])));
    mockLanguageSuffix = ' (en)';
    rerender();

    expect(result.current.errorHelper?.text).toBe(`file-upload.size-rejected ${q('big.pdf')} 1 (en)`);
  });
});

describe('useFileUpload — onFileRemove error clearing', () => {
  it('drops the summary of discarded files with the last file that only carries an error', () => {
    const { result } = renderHook(() =>
      useFileUpload({
        multiple: true,
        accept: '.pdf',
        defaultFiles: [
          { id: '1', name: 'a.pdf', error: 'Server error' },
          { id: '2', name: 'b.pdf' },
        ],
      })
    );

    act(() => result.current.onFileChange(changeEvent([makeFile('notes.txt', 'text/plain')])));
    expect(result.current.unlistedRejectionError).toBeDefined();

    act(() => result.current.onFileRemove(result.current.innerFiles[0]));

    expect(result.current.unlistedRejectionError).toBeUndefined();
  });

  it('clears a batch rejection error when the last file is removed (empty field)', () => {
    const { result } = renderHook(() =>
      useFileUpload({ multiple: true, maxSize: 0.00001, defaultFiles: [{ name: 'ok.jpg', id: 'v1' }] })
    );

    act(() => result.current.onFileChange(changeEvent([oversizedFile('big.jpg')])));
    expect(result.current.errorHelper).toBeDefined();
    expect(result.current.innerFiles).toHaveLength(1);

    act(() => result.current.onFileRemove(result.current.innerFiles[0]));
    expect(result.current.innerFiles).toHaveLength(0);
    expect(result.current.errorHelper).toBeUndefined();
  });

  it('keeps the batch rejection error when an unrelated valid file is removed but others remain', () => {
    const { result } = renderHook(() =>
      useFileUpload({
        multiple: true,
        maxSize: 0.00001,
        defaultFiles: [
          { name: 'a.jpg', id: '1' },
          { name: 'b.jpg', id: '2' },
        ],
      })
    );

    act(() => result.current.onFileChange(changeEvent([oversizedFile('big.jpg')])));
    expect(result.current.errorHelper).toBeDefined();

    act(() => result.current.onFileRemove(result.current.innerFiles[0]));
    expect(result.current.innerFiles).toHaveLength(1);
    expect(result.current.errorHelper).toBeDefined();
  });
});

const sizedFile = (name: string, bytes: number, type = 'application/pdf', lastModified = 1): File =>
  new File(['a'.repeat(bytes)], name, { type, lastModified });

describe('useFileUpload — rejection reasons', () => {
  it('reports every reason a file fails in the one error', () => {
    const { result } = renderHook(() => useFileUpload({ accept: '.pdf', maxSize: 10, multiple: true }));

    act(() => result.current.onFileChange(changeEvent([sizedFile('photo.png', 20, 'image/png')])));

    expect(result.current.errorHelper?.text).toBe(
      `file-upload.extension-rejected ${q('photo.png')} 1. file-upload.size-rejected ${q('photo.png')} 1`
    );
  });

  it('groups files rejected for the same built-in reason and passes the count', () => {
    const { result } = renderHook(() => useFileUpload({ maxSize: 10, multiple: true }));

    act(() => result.current.onFileChange(changeEvent([sizedFile('a.pdf', 20), sizedFile('b.pdf', 30)])));

    expect(result.current.errorHelper?.text).toBe(`file-upload.size-rejected ${q('a.pdf')}, ${q('b.pdf')} 2`);
  });

  it('builds the error from the rejected files still listed with keepRejectedFiles', () => {
    const { result } = renderHook(() => useFileUpload({ maxSize: 10, multiple: true, keepRejectedFiles: true }));

    act(() => result.current.onFileChange(changeEvent([sizedFile('big.pdf', 20)])));
    act(() => result.current.onFileChange(changeEvent([sizedFile('ok.pdf', 5)])));

    expect(result.current.innerFiles).toHaveLength(2);
    expect(result.current.errorHelper?.text).toBe(`file-upload.size-rejected ${q('big.pdf')} 1`);

    act(() => result.current.onFileRemove(result.current.innerFiles[0]));

    expect(result.current.errorHelper).toBeUndefined();
  });
});

describe('useFileUpload — validator', () => {
  const noSpaces = (file: File) => (file.name.includes(' ') ? 'No spaces allowed.' : null);

  it('gives a kept file every reason it was rejected for, and a valid one none', () => {
    const { result } = renderHook(() =>
      useFileUpload({ accept: '.pdf', maxSize: 10, validator: noSpaces, multiple: true, keepRejectedFiles: true })
    );

    act(() => result.current.onFileChange(changeEvent([sizedFile('my scan.png', 20), sizedFile('ok.pdf', 5)])));

    const [rejected, valid] = result.current.innerFiles;

    expect(rejected.error).toBe(
      'file-dropzone.file-rejected-extension. file-dropzone.file-rejected-size. No spaces allowed.'
    );
    expect(valid.error).toBeUndefined();
  });

  it('gives a discarded file no error of its own', () => {
    const onChange = jest.fn();
    const { result } = renderHook(() => useFileUpload({ maxSize: 10, multiple: true, onChange }));

    act(() => result.current.onFileChange(changeEvent([sizedFile('big.pdf', 20), sizedFile('ok.pdf', 5)])));

    expect(result.current.innerFiles).toHaveLength(1);
    expect(result.current.innerFiles[0].error).toBeUndefined();
  });

  it('keeps a file the validator rejects, marked invalid, with keepRejectedFiles', () => {
    const onChange = jest.fn();
    const { result } = renderHook(() =>
      useFileUpload({ validator: noSpaces, multiple: true, keepRejectedFiles: true, onChange })
    );

    act(() => result.current.onFileChange(changeEvent([sizedFile('my scan.pdf', 1)])));

    expect(onChange).toHaveBeenLastCalledWith([expect.objectContaining({ name: 'my scan.pdf', isValid: false })]);
    expect(result.current.errorHelper?.text).toBe(`No spaces allowed: ${q('my scan.pdf')}`);
  });

  it('discards a file the validator rejects without keepRejectedFiles', () => {
    const onChange = jest.fn();
    const { result } = renderHook(() => useFileUpload({ validator: noSpaces, multiple: true, onChange }));

    act(() => result.current.onFileChange(changeEvent([sizedFile('my scan.pdf', 1), sizedFile('ok.pdf', 1)])));

    expect(onChange).toHaveBeenLastCalledWith([expect.objectContaining({ name: 'ok.pdf', isValid: true })]);
    expect(result.current.errorHelper?.text).toBe(`No spaces allowed: ${q('my scan.pdf')}`);
  });

  it('groups files failing the same rule and lists validator reasons after built-in ones', () => {
    const validator = (file: File) => (file.name.includes(' ') ? 'No spaces' : file.size === 0 ? 'Empty file' : null);
    const { result } = renderHook(() => useFileUpload({ accept: '.pdf', validator, multiple: true }));

    act(() =>
      result.current.onFileChange(
        changeEvent([sizedFile('a b.pdf', 1), sizedFile('empty.pdf', 0), sizedFile('c d.png', 1, 'image/png')])
      )
    );

    expect(result.current.errorHelper?.text).toBe(
      `file-upload.extension-rejected ${q('c d.png')} 1. No spaces: ${q('a b.pdf')}, ${q('c d.png')}. Empty file: ${q(
        'empty.pdf'
      )}`
    );
  });

  it.each([null, undefined, ''])('accepts a file when the validator returns %p', (verdict) => {
    const onChange = jest.fn();
    const { result } = renderHook(() => useFileUpload({ validator: () => verdict, onChange }));

    act(() => result.current.onFileChange(changeEvent([sizedFile('ok.pdf', 1)])));

    expect(onChange).toHaveBeenLastCalledWith([expect.objectContaining({ name: 'ok.pdf', isValid: true })]);
    expect(result.current.errorHelper).toBeUndefined();
  });
});

describe('useFileUpload — duplicates', () => {
  const names = (files: { name?: string }[]) => files.map((file) => file.name);

  it('skips a repeat matched on name, size and modification time, but keeps a different file of the same name', () => {
    const { result } = renderHook(() => useFileUpload({ multiple: true }));

    act(() => result.current.onFileChange(changeEvent([sizedFile('IMG_0001.jpg', 1, 'image/jpeg', 1)])));
    act(() => result.current.onFileChange(changeEvent([sizedFile('IMG_0001.jpg', 1, 'image/jpeg', 1)])));
    act(() => result.current.onFileChange(changeEvent([sizedFile('IMG_0001.jpg', 2, 'image/jpeg', 2)])));

    expect(names(result.current.innerFiles)).toEqual(['IMG_0001.jpg', 'IMG_0001.jpg']);
  });

  it('renames a repeat, splitting on the last dot', () => {
    const { result } = renderHook(() =>
      useFileUpload({
        multiple: true,
        duplicates: 'rename',
        defaultFiles: [{ name: 'scan.pdf' }, { name: 'archive.tar.gz' }, { name: 'README' }],
      })
    );

    act(() =>
      result.current.onFileChange(
        changeEvent([sizedFile('scan.pdf', 1), sizedFile('archive.tar.gz', 1), sizedFile('README', 1)])
      )
    );
    act(() => result.current.onFileChange(changeEvent([sizedFile('scan.pdf', 1)])));

    expect(names(result.current.innerFiles)).toEqual([
      'scan.pdf',
      'archive.tar.gz',
      'README',
      'scan (1).pdf',
      'archive.tar (1).gz',
      'README (1)',
      'scan (2).pdf',
    ]);
  });

  it('renames before a double extension listed in accept', () => {
    const { result } = renderHook(() =>
      useFileUpload({
        multiple: true,
        duplicates: 'rename',
        accept: '.gz, .TAR.GZ',
        defaultFiles: [{ name: 'archive.tar.gz' }, { name: 'notes.gz' }],
      })
    );

    act(() => result.current.onFileChange(changeEvent([sizedFile('Archive.tar.gz', 1), sizedFile('notes.gz', 1)])));

    expect(names(result.current.innerFiles).slice(2)).toEqual(['Archive (1).tar.gz', 'notes (1).gz']);
  });

  it('renames only the files it lists, so a discarded repeat is reported under the name the user picked', () => {
    const validator = jest.fn((_file: File) => null);
    const { result } = renderHook(() =>
      useFileUpload({
        multiple: true,
        duplicates: 'rename',
        maxSize: 5,
        validator,
        defaultFiles: [{ name: 'scan.pdf' }],
      })
    );

    act(() => result.current.onFileChange(changeEvent([sizedFile('scan.pdf', 9), sizedFile('scan.pdf', 3)])));

    expect(names(result.current.innerFiles)).toEqual(['scan.pdf', 'scan (1).pdf']);
    expect(result.current.unlistedRejectionError).toBe(`file-upload.size-rejected ${q('scan.pdf')} 1`);
    expect(validator.mock.calls.map(([file]) => file.name)).toEqual(['scan.pdf', 'scan.pdf']);
  });

  it('reports a kept rejected repeat under its new name', () => {
    const { result } = renderHook(() =>
      useFileUpload({
        multiple: true,
        duplicates: 'rename',
        maxSize: 5,
        keepRejectedFiles: true,
        defaultFiles: [{ name: 'scan.pdf' }],
      })
    );

    act(() => result.current.onFileChange(changeEvent([sizedFile('scan.pdf', 9)])));

    expect(names(result.current.innerFiles)).toEqual(['scan.pdf', 'scan (1).pdf']);
    expect(result.current.rejectionError).toBe(`file-upload.size-rejected ${q('scan (1).pdf')} 1`);
  });

  const inFolder = (folder: string, name: string): File => {
    const file = sizedFile(name, 1);
    Object.defineProperty(file, 'webkitRelativePath', { value: `${folder}/${name}` });
    return file;
  };

  it('keeps the folder path of a listed file', () => {
    const { result } = renderHook(() => useFileUpload({ multiple: true }));

    act(() =>
      result.current.onFileChange(changeEvent([inFolder('scans/2024', 'report.pdf'), sizedFile('loose.pdf', 1)]))
    );

    expect(result.current.innerFiles[0].webkitRelativePath).toBe('scans/2024/report.pdf');
    expect(result.current.innerFiles[1].webkitRelativePath).toBeFalsy();
  });

  it('keeps two same-named files from different folders, and skips a true repeat', () => {
    const { result } = renderHook(() => useFileUpload({ multiple: true }));

    act(() =>
      result.current.onFileChange(
        changeEvent([inFolder('trip/day-1', 'photo.jpg'), inFolder('trip/day-2', 'photo.jpg')])
      )
    );
    act(() => result.current.onFileChange(changeEvent([inFolder('trip/day-1', 'photo.jpg')])));

    expect(result.current.innerFiles.map((file) => file.webkitRelativePath)).toEqual([
      'trip/day-1/photo.jpg',
      'trip/day-2/photo.jpg',
    ]);
  });

  it('keeps a `$` in the name of a folder file as it is', () => {
    const { result } = renderHook(() => useFileUpload({ multiple: true }));

    act(() => result.current.onFileChange(changeEvent([inFolder('a', 'cost$&.pdf')])));

    expect(result.current.innerFiles[0].webkitRelativePath).toBe('a/cost$&.pdf');
  });

  it('keeps the folder path when renaming a duplicate, with the new name as its last segment', () => {
    const { result } = renderHook(() => useFileUpload({ multiple: true, duplicates: 'rename' }));

    act(() => result.current.onFileChange(changeEvent([inFolder('a', 'report.pdf'), inFolder('b', 'report.pdf')])));

    expect(result.current.innerFiles.map((file) => [file.name, file.webkitRelativePath])).toEqual([
      ['report.pdf', 'a/report.pdf'],
      ['report (1).pdf', 'b/report (1).pdf'],
    ]);
  });

  it('replaces a listed file with a newcomer of the same name, calling onDelete for it', () => {
    const onDelete = jest.fn();
    const old = { name: 'a.pdf', id: 'old' };
    const { result } = renderHook(() =>
      useFileUpload({ multiple: true, duplicates: 'replace', defaultFiles: [old], onDelete })
    );

    act(() => result.current.onFileChange(changeEvent([sizedFile('a.pdf', 5)])));

    expect(names(result.current.innerFiles)).toEqual(['a.pdf']);
    expect(result.current.innerFiles[0].id).not.toBe('old');
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledWith(old);
  });

  it('leaves the listed file alone when the newcomer is rejected', () => {
    const onDelete = jest.fn();
    const { result } = renderHook(() =>
      useFileUpload({
        multiple: true,
        duplicates: 'replace',
        maxSize: 10,
        defaultFiles: [{ name: 'a.pdf', id: 'old' }],
        onDelete,
      })
    );

    act(() => result.current.onFileChange(changeEvent([sizedFile('a.pdf', 20)])));

    expect(result.current.innerFiles).toEqual([expect.objectContaining({ id: 'old' })]);
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('lists a rejected newcomer beside the file it would replace with keepRejectedFiles', () => {
    const onDelete = jest.fn();
    const { result } = renderHook(() =>
      useFileUpload({
        multiple: true,
        duplicates: 'replace',
        keepRejectedFiles: true,
        maxSize: 10,
        defaultFiles: [{ name: 'a.pdf', id: 'old' }],
        onDelete,
      })
    );

    act(() => result.current.onFileChange(changeEvent([sizedFile('a.pdf', 20)])));

    expect(result.current.innerFiles).toEqual([
      expect.objectContaining({ id: 'old' }),
      expect.objectContaining({ name: 'a.pdf', isValid: false }),
    ]);
    expect(onDelete).not.toHaveBeenCalled();
  });
});

describe('useFileUpload — an upload the consumer reports back', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  type Files = NonNullable<Parameters<typeof useFileUpload>[0]['files']>;

  /** Renders a controlled field, replaces its files, and returns what is announced. */
  const announcedAfter = (before: Files, after: Files): string => {
    const view = renderHook(({ files }) => useFileUpload({ multiple: true, files }), {
      initialProps: { files: before },
    });
    act(() => {
      jest.advanceTimersByTime(700);
    });

    view.rerender({ files: after });
    act(() => {
      jest.advanceTimersByTime(700);
    });

    return view.result.current.announcement;
  };

  it('announces a finished upload', () => {
    expect(
      announcedAfter([{ id: '1', name: 'a.pdf', isLoading: true }], [{ id: '1', name: 'a.pdf', isLoading: false }])
    ).toBe(`file-upload.uploaded ${q('a.pdf')} 1`);
  });

  it('groups the files that finished together', () => {
    expect(
      announcedAfter(
        [
          { id: '1', name: 'a.pdf', isLoading: true },
          { id: '2', name: 'b.pdf', isLoading: true },
        ],
        [
          { id: '1', name: 'a.pdf' },
          { id: '2', name: 'b.pdf' },
        ]
      )
    ).toBe(`file-upload.uploaded ${q('a.pdf')}, ${q('b.pdf')} 2`);
  });

  it('announces a file that turned invalid as failed, with its reason, ahead of the finished ones', () => {
    expect(
      announcedAfter(
        [
          { id: '1', name: 'a.pdf', isLoading: true },
          { id: '2', name: 'b.pdf', isLoading: true },
        ],
        [
          { id: '1', name: 'a.pdf' },
          { id: '2', name: 'b.pdf', isValid: false, error: 'Virus found.' },
        ]
      )
    ).toBe(`file-upload.upload-failed ${q('b.pdf')}. Virus found. file-upload.uploaded ${q('a.pdf')} 1`);
  });

  it('counts a file that carries an error as failed, not as uploaded', () => {
    expect(
      announcedAfter([{ id: '1', name: 'a.pdf', isLoading: true }], [{ id: '1', name: 'a.pdf', error: 'Server error' }])
    ).toBe(`file-upload.upload-failed ${q('a.pdf')}. Server error`);
  });

  it('announces a retry that fails again, though the file was invalid already', () => {
    expect(
      announcedAfter(
        [{ id: '1', name: 'a.pdf', isValid: false, isLoading: true }],
        [{ id: '1', name: 'a.pdf', isValid: false, error: 'Server error' }]
      )
    ).toBe(`file-upload.upload-failed ${q('a.pdf')}. Server error`);
  });

  it('says nothing about a file that turns invalid while it is still loading', () => {
    expect(
      announcedAfter(
        [{ id: '1', name: 'a.pdf', isLoading: true }],
        [{ id: '1', name: 'a.pdf', isValid: false, isLoading: true }]
      )
    ).toBe('');
  });

  it('announces a retry that succeeds', () => {
    expect(
      announcedAfter(
        [{ id: '1', name: 'a.pdf', isValid: false, isLoading: true }],
        [{ id: '1', name: 'a.pdf', isValid: true }]
      )
    ).toBe(`file-upload.uploaded ${q('a.pdf')} 1`);
  });

  it('says nothing about a file that stays invalid without loading', () => {
    expect(
      announcedAfter(
        [{ id: '1', name: 'a.pdf', isValid: false }],
        [{ id: '1', name: 'a.pdf', isValid: false, error: 'Server error' }]
      )
    ).toBe('');
  });

  it('follows a file without an id by its name, so a changed copy still counts', () => {
    expect(
      announcedAfter([{ name: 'a.pdf', isLoading: true }], [{ name: 'a.pdf', size: 2048, isLoading: false }])
    ).toBe(`file-upload.uploaded ${q('a.pdf')} 1`);
  });

  it('tells same-named files without an id apart by their size, whatever their order', () => {
    expect(
      announcedAfter(
        [
          { name: 'a.pdf', size: 1, isLoading: true },
          { name: 'a.pdf', size: 2 },
        ],
        [
          { name: 'a.pdf', size: 2 },
          { name: 'a.pdf', size: 1 },
        ]
      )
    ).toBe(`file-upload.uploaded ${q('a.pdf')} 1`);
  });

  it('keeps following a file when its namesake is removed as it finishes', () => {
    expect(
      announcedAfter(
        [
          { name: 'a.pdf', size: 1, isLoading: true },
          { name: 'a.pdf', size: 2 },
        ],
        [{ name: 'a.pdf', size: 1 }]
      )
    ).toBe(`file-upload.uploaded ${q('a.pdf')} 1`);
  });

  it('does not pass the upload state of a removed file on to its namesake', () => {
    const namesake = { name: 'a.pdf' };

    expect(announcedAfter([{ name: 'a.pdf', isLoading: true }, namesake], [namesake])).toBe('');
    expect(
      announcedAfter(
        [
          { name: 'a.pdf', size: 1, isLoading: true },
          { name: 'a.pdf', size: 2 },
        ],
        [{ name: 'a.pdf', size: 2 }]
      )
    ).toBe('');
  });

  it('reads a queued upload result once', () => {
    const other = { id: '2', name: 'b.pdf' };
    const view = renderHook(({ files }) => useFileUpload({ multiple: true, files }), {
      initialProps: { files: [{ id: '1', name: 'a.pdf', isLoading: true }, other] as Files },
    });

    view.rerender({ files: [{ id: '1', name: 'a.pdf', isLoading: false }, other] });
    act(() => {
      jest.advanceTimersByTime(700);
    });
    act(() => view.result.current.onFileRemove(other));
    act(() => {
      jest.advanceTimersByTime(700);
    });

    expect(view.result.current.announcement).toBe('file-upload.removed b.pdf');
  });

  it('keeps an upload result not yet shown when a selection follows', () => {
    const view = renderHook(({ files }) => useFileUpload({ multiple: true, accept: '.pdf', files }), {
      initialProps: { files: [{ id: '1', name: 'a.pdf', isLoading: true }] as Files },
    });

    view.rerender({ files: [{ id: '1', name: 'a.pdf', isLoading: false }] });
    act(() => view.result.current.onFileChange(changeEvent([makeFile('notes.txt', 'text/plain')])));
    act(() => {
      jest.advanceTimersByTime(700);
    });

    expect(view.result.current.announcement).toBe(
      `file-upload.uploaded ${q('a.pdf')} 1. file-upload.extension-rejected ${q('notes.txt')} 1`
    );
  });

  it('does not let upload results trickling in extend the wait', () => {
    const loading = (names: string[], done: string[]): Files =>
      names.map((name, index) => ({ id: String(index), name, isLoading: !done.includes(name) }));
    const names = ['a.pdf', 'b.pdf', 'c.pdf'];
    const view = renderHook(({ files }) => useFileUpload({ multiple: true, files }), {
      initialProps: { files: loading(names, []) },
    });

    view.rerender({ files: loading(names, ['a.pdf']) });
    act(() => {
      jest.advanceTimersByTime(500);
    });
    view.rerender({ files: loading(names, ['a.pdf', 'b.pdf']) });
    act(() => {
      jest.advanceTimersByTime(200);
    });

    expect(view.result.current.announcement).toBe(
      `file-upload.uploaded ${q('a.pdf')} 1. file-upload.uploaded ${q('b.pdf')} 1`
    );
  });

  it('starts a new wait for an upload result that arrives while a message is shown', () => {
    const other = { id: '2', name: 'b.pdf' };
    const view = renderHook(({ files }) => useFileUpload({ multiple: true, files }), {
      initialProps: { files: [{ id: '1', name: 'a.pdf', isLoading: true }, other] as Files },
    });

    act(() => view.result.current.onFileRemove(other));
    act(() => {
      jest.advanceTimersByTime(700);
    });
    expect(view.result.current.announcement).toBe('file-upload.removed b.pdf');

    view.rerender({ files: [{ id: '1', name: 'a.pdf', isLoading: false }, other] });
    expect(view.result.current.announcement).toBe('');
    act(() => {
      jest.advanceTimersByTime(700);
    });

    expect(view.result.current.announcement).toBe(`file-upload.uploaded ${q('a.pdf')} 1`);
  });

  it('reads quick successive removals together, in order', () => {
    const first = { id: '1', name: 'a.pdf' };
    const second = { id: '2', name: 'b.pdf' };
    const view = renderHook(() => useFileUpload({ multiple: true, defaultFiles: [first, second] as Files }));

    act(() => view.result.current.onFileRemove(view.result.current.innerFiles[0]));
    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(view.result.current.announcement).toBe('');

    act(() => view.result.current.onFileRemove(view.result.current.innerFiles[0]));
    act(() => {
      jest.advanceTimersByTime(700);
    });

    expect(view.result.current.announcement).toBe('file-upload.removed a.pdf. file-upload.removed b.pdf');
  });

  it('keeps an upload result not yet shown when a file is removed meanwhile', () => {
    const other = { id: '2', name: 'b.pdf' };
    const view = renderHook(({ files }) => useFileUpload({ multiple: true, files }), {
      initialProps: { files: [{ id: '1', name: 'a.pdf', isLoading: true }, other] as Files },
    });

    view.rerender({ files: [{ id: '1', name: 'a.pdf', isLoading: false }, other] });
    act(() => view.result.current.onFileRemove(other));
    act(() => {
      jest.advanceTimersByTime(700);
    });

    expect(view.result.current.announcement).toBe(`file-upload.uploaded ${q('a.pdf')} 1. file-upload.removed b.pdf`);
  });

  it('reads a selection result not yet shown together with the upload result', () => {
    const view = renderHook(({ files }) => useFileUpload({ multiple: true, accept: '.pdf', files }), {
      initialProps: { files: [{ id: '1', name: 'a.pdf', isLoading: true }] as Files },
    });

    act(() => view.result.current.onFileChange(changeEvent([makeFile('notes.txt', 'text/plain')])));
    view.rerender({ files: [{ id: '1', name: 'a.pdf', isLoading: false }] });
    act(() => {
      jest.advanceTimersByTime(700);
    });

    // The rejection is still heard: an upload result does not replace it.
    expect(view.result.current.announcement).toBe(
      `file-upload.extension-rejected ${q('notes.txt')} 1. file-upload.uploaded ${q('a.pdf')} 1`
    );
  });

  it('says nothing while a file is still loading, or about a file new to the list', () => {
    expect(
      announcedAfter(
        [{ id: '1', name: 'a.pdf', isLoading: true }],
        [
          { id: '1', name: 'a.pdf', isLoading: true },
          { id: '2', name: 'b.pdf', isValid: false },
        ]
      )
    ).toBe('');
  });
});

describe('useFileUpload — under StrictMode', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('still announces, although the hook is mounted twice in development', () => {
    const { result } = renderHook(() => useFileUpload({ multiple: true }), { wrapper: React.StrictMode });

    act(() => result.current.onFileChange(changeEvent([makeFile('a.pdf', 'application/pdf')])));
    act(() => {
      jest.advanceTimersByTime(700);
    });

    expect(result.current.announcement).toBe('file-upload.added 1');
  });
});

describe('formatFileSize', () => {
  it('puts a no-break space, not a plain one, before the English byte unit', () => {
    expect(formatFileSize(512, 'en')).toBe('512\u00a0B');
  });

  it.each([
    ['et', '1,5 TB'],
    ['en', '1.5 TB'],
    ['ru', '1,5 ТБ'],
  ] as const)('formats terabytes in %s', (language, expected) => {
    expect(formatFileSize(1.5 * 1024 ** 4, language).replace(/\u00a0/g, ' ')).toBe(expected);
  });

  it.each([
    [512, 'et', '512 B'],
    [512, 'en', '512 B'],
    [1023, 'en', '1,023 B'],
    [512, 'ru', '512 Б'],
    [512 * 1024, 'et', '512 kB'],
    [1.5 * 1024 ** 2, 'et', '1,5 MB'],
    [1.5 * 1024 ** 2, 'en', '1.5 MB'],
    [2 * 1024 ** 3, 'en', '2 GB'],
    [512 * 1024, 'ru', '512 кБ'],
    [1.5 * 1024 ** 2, 'ru', '1,5 МБ'],
    [2 * 1024 ** 3, 'ru', '2 ГБ'],
  ] as const)('formats %p bytes in %s as %p', (bytes, language, expected) => {
    expect(formatFileSize(bytes, language).replace(/\u00a0/g, ' ')).toBe(expected);
  });

  it('returns an empty string for an invalid size', () => {
    expect(formatFileSize(-1)).toBe('');
  });
});

describe('getFileUploadFeedback', () => {
  const feedback = (props: Omit<Parameters<typeof getFileUploadFeedback>[0], 'id'>) =>
    getFileUploadFeedback({ id: 'field', ...props });

  it('joins the rejection with the consumer error and the restrictions with the hint', () => {
    expect(
      feedback({ rejectionError: 'Rejected', error: 'Server', restrictionsHint: 'Max 1 MB', hint: 'Own' })
    ).toEqual({
      error: 'Rejected. Server',
      success: undefined,
      hint: 'Max 1 MB. Own',
      invalid: true,
      ids: { error: 'field-error', success: undefined, hint: 'field-helper' },
      helperProps: { error: undefined, success: undefined, hint: undefined },
      describedBy: 'field-error field-helper',
    });
  });

  it('keeps the class and position of the deprecated helper on the message its text lands in', () => {
    const helper = { type: 'error' as const, text: 'Helper', className: 'own', position: 'right' as const };

    expect(feedback({ helper }).helperProps).toEqual({
      error: { className: 'own', position: 'right' },
      success: undefined,
      hint: undefined,
    });
    expect(feedback({ error: 'Own error', helper }).helperProps.error).toBeUndefined();
  });

  it('is invalid through an error or the invalid flag, and hides success either way', () => {
    expect(feedback({ success: 'Good' })).toMatchObject({ invalid: false, success: 'Good' });
    expect(feedback({ success: 'Good', invalid: true })).toMatchObject({
      invalid: true,
      error: undefined,
      success: undefined,
    });
    expect(feedback({ error: 'Bad' }).invalid).toBe(true);
  });

  it('hides success while there is an error', () => {
    expect(feedback({ error: 'Bad', success: 'Good' }).success).toBeUndefined();
    expect(feedback({ success: 'Good' }).success).toBe('Good');
  });

  it('maps the deprecated helper by its type', () => {
    expect(feedback({ helper: { type: 'error', text: 'E' } }).error).toBe('E');
    expect(feedback({ helper: { type: 'valid', text: 'S' } }).success).toBe('S');
    expect(feedback({ helper: { text: 'H' } }).hint).toBe('H');
  });

  it('keeps the id of the deprecated helper on the message its text lands in', () => {
    const helper = (type?: 'error' | 'valid') => ({ type, text: 'Helper', id: 'own' });

    expect(feedback({ restrictionsHint: 'Max 1 MB', helper: helper('error') }).ids).toEqual({
      error: 'own',
      success: undefined,
      hint: 'field-helper',
    });
    expect(feedback({ restrictionsHint: 'Max 1 MB', helper: helper('valid') }).ids).toEqual({
      error: undefined,
      success: 'own',
      hint: 'field-helper',
    });
    expect(feedback({ helper: helper() }).ids.hint).toBe('own');
    expect(feedback({ error: 'Own error', helper: helper('error') }).ids.error).toBe('field-error');
  });
});
