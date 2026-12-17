import { render } from '@testing-library/react';
import { run } from 'axe-core';

import FileDropzone from './file-dropzone';

jest.mock('../../../providers/label-provider', () => ({
  useLabels: () => ({ getLabel: (key: string) => key }),
}));
jest.mock('../../../helpers/hooks/use-file-upload', () => ({
  ...jest.requireActual('../../../helpers/hooks/use-file-upload'),
  useFileUpload: () => ({
    innerFiles: [],
    uploadErrorHelper: undefined,
    onFileChange: jest.fn(),
    onFileRemove: jest.fn(),
    announcement: '',
  }),
}));

describe('FileDropzone accept attribute', () => {
  const acceptAttr = (accept: string): string | null => {
    const { container } = render(<FileDropzone id="fd" name="file" label="Upload" accept={accept} multiple />);
    return container.querySelector<HTMLInputElement>('input[type="file"]')?.getAttribute('accept') ?? null;
  };

  it('renders the input accept attribute exactly equal to the prop (extensions)', () => {
    expect(acceptAttr('.pdf,.txt')).toBe('.pdf,.txt');
  });

  it('renders the input accept attribute exactly equal to the prop (MIME types)', () => {
    expect(acceptAttr('image/png,image/jpeg')).toBe('image/png,image/jpeg');
  });

  it('no longer leaks the hardcoded application/* wildcard', () => {
    expect(acceptAttr('.pdf,.txt')).not.toContain('application/*');
  });

  it('keeps a mixed list in the order given, without empty entries', () => {
    expect(acceptAttr('.pdf, image/png, ,.txt')).toBe('.pdf,image/png,.txt');
  });

  it('leaves the attribute out for an accept with no entries', () => {
    expect(acceptAttr(' , ')).toBeNull();
  });

  it('does not make react-dropzone warn about a list of extensions', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    acceptAttr('.pdf,.txt');

    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('has no unnamed-input or nested-interactive a11y violations', async () => {
    const { container } = render(<FileDropzone id="fd" name="file" label="Upload files" accept=".pdf,.txt" multiple />);

    const style = document.createElement('style');
    style.textContent = '.tedi-file-dropzone__input { display: none; }';
    document.head.appendChild(style);
    const res = await run(container, { runOnly: ['label', 'nested-interactive', 'aria-hidden-focus'] });
    document.head.removeChild(style);
    expect(res.violations).toEqual([]);
  });
});
