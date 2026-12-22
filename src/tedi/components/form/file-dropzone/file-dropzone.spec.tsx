import { fireEvent, render, screen, within } from '@testing-library/react';
import React from 'react';
import { useDropzone } from 'react-dropzone';

import { useFileUpload } from '../../../helpers/hooks/use-file-upload';
import { useLabels } from '../../../providers/label-provider';
import FileDropzone from './file-dropzone';

jest.mock('../../../helpers/hooks/use-file-upload', () => ({
  ...jest.requireActual('../../../helpers/hooks/use-file-upload'),
  useFileUpload: jest.fn(),
}));
// The icon-only tooltip opens on hover only off touch devices, and jsdom is not one.
jest.mock('../../../helpers/hooks/use-is-touch-device', () => ({
  useIsTouchDevice: () => false,
}));
jest.mock('../../../providers/label-provider');

jest.mock('react-dropzone', () => ({
  useDropzone: jest.fn(),
}));

describe('FileDropzone', () => {
  const mockUseFileUpload = useFileUpload as jest.Mock;
  const mockUseLabels = useLabels as jest.Mock;
  const mockUseDropzone = useDropzone as jest.Mock;

  beforeEach(() => {
    mockUseFileUpload.mockReturnValue({
      innerFiles: [],
      uploadErrorHelper: undefined,
      onFileChange: jest.fn(),
      onFileRemove: jest.fn(),
      handleClear: jest.fn(),
      fileInputRef: { current: null },
    });

    mockUseLabels.mockReturnValue({
      getLabel: (key: string) => key,
    });

    mockUseDropzone.mockImplementation((props) => {
      return {
        getRootProps: jest.fn((rootProps) => ({
          className: 'tedi-file-dropzone',
          ...rootProps,
        })),
        getInputProps: jest.fn(() => ({
          type: 'file',
        })),
        isDragActive: false,
        rootRef: { current: null },
        ...props,
      };
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders the dropzone with the correct label', () => {
    render(<FileDropzone id="1" name="file" label="Upload File" />);
    expect(screen.getByText('Upload File')).toBeInTheDocument();
  });

  it('puts className on the root and zoneClassName on the drop zone alone', () => {
    const { container } = render(
      <FileDropzone id="classes" name="file" label="Upload File" className="own-root" zoneClassName="own-zone" />
    );
    const zone = screen.getByRole('button', { name: /Upload File/ });

    expect(container.firstElementChild).toHaveClass('own-root');
    expect(zone).toHaveClass('own-zone');
    expect(zone).not.toHaveClass('own-root');
    expect(container.firstElementChild).not.toHaveClass('own-zone');
  });

  it('renders the dropzone with a helper text', () => {
    render(<FileDropzone id="2" name="file" label="Upload File" helper={{ text: 'Helper text' }} />);
    expect(screen.getByText('Helper text')).toBeInTheDocument();
  });

  it('renders the dropzone with an error message', () => {
    mockUseFileUpload.mockReturnValue({
      innerFiles: [],
      unlistedRejectionError: 'Error message',
      restrictionsHint: undefined,
      onFileChange: jest.fn(),
      onFileRemove: jest.fn(),
      handleClear: jest.fn(),
      fileInputRef: { current: null },
    });

    render(<FileDropzone id="3" name="file" label="Upload File" />);
    expect(screen.getByText('Error message')).toBeInTheDocument();
  });

  it('shows each kept file its own reason instead of a summary under the dropzone', () => {
    mockUseFileUpload.mockReturnValue({
      innerFiles: [
        { id: 'a', name: 'photo.png', isValid: false, error: 'Wrong format. Too large' },
        { id: 'b', name: 'video.mov', isValid: false, error: 'Wrong format' },
        { id: 'c', name: 'ok.pdf', isValid: true },
      ],
      // The summary of the listed files, which FileUpload shows; the dropzone leaves it to the rows.
      errorHelper: { type: 'error', text: 'Aggregate error' },
      unlistedRejectionError: undefined,
      restrictionsHint: undefined,
      onFileChange: jest.fn(),
      onFileRemove: jest.fn(),
      handleClear: jest.fn(),
      fileInputRef: { current: null },
    });

    render(<FileDropzone id="3b" name="file" label="Upload File" multiple keepRejectedFiles />);

    const [photo, video, ok] = screen.getAllByRole('listitem');

    expect(within(photo).getByText('Wrong format. Too large')).toBeInTheDocument();
    expect(within(video).getByText('Wrong format')).toBeInTheDocument();
    expect(ok.querySelector('[data-name="feedback-text"]')).not.toBeInTheDocument();
    expect(screen.queryByText('Aggregate error')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Upload File/ })).toHaveAttribute('aria-invalid', 'false');
  });

  it('treats a file that carries an error as invalid, even without isValid false', () => {
    mockUseFileUpload.mockReturnValue({
      innerFiles: [
        { id: 'a', name: 'ok.pdf' },
        { id: 'b', name: 'infected.pdf', error: 'Virus found' },
      ],
      unlistedRejectionError: undefined,
      restrictionsHint: undefined,
      onFileChange: jest.fn(),
      onFileRemove: jest.fn(),
    });

    render(<FileDropzone id="3f" name="file" label="Upload File" multiple />);

    const [first, second] = screen.getAllByRole('listitem');

    expect(within(first).getByText('Virus found')).toBeInTheDocument();
    expect(first.querySelector('.tedi-attachment--invalid')).toBeInTheDocument();
    expect(within(first).getByText('file-dropzone.failed infected.pdf')).toBeInTheDocument();
    expect(second.querySelector('.tedi-attachment--invalid')).not.toBeInTheDocument();
    expect(within(second).getByText('ok.pdf')).toBeInTheDocument();
  });

  it('names a rejected file that is not listed under the dropzone, even with keepRejectedFiles', () => {
    mockUseFileUpload.mockReturnValue({
      innerFiles: [{ id: 'a', name: 'ok.pdf', isValid: true }],
      unlistedRejectionError: 'big.pdf is too large',
      restrictionsHint: undefined,
      onFileChange: jest.fn(),
      onFileRemove: jest.fn(),
    });

    render(<FileDropzone id="3e" name="file" label="Upload File" keepRejectedFiles />);

    expect(screen.getByText('big.pdf is too large')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Upload File/ })).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows the error of a file in place of the feedback passed through attachmentProps', () => {
    mockUseFileUpload.mockReturnValue({
      innerFiles: [
        { id: 'a', name: 'photo.png', isValid: false, error: 'Wrong format' },
        { id: 'b', name: 'ok.pdf', isValid: true },
      ],
      errorHelper: undefined,
      restrictionsHint: undefined,
      onFileChange: jest.fn(),
      onFileRemove: jest.fn(),
    });

    render(
      <FileDropzone
        id="3d"
        name="file"
        label="Upload File"
        multiple
        attachmentProps={{ feedback: { text: 'Signed' } }}
      />
    );

    const [photo, ok] = screen.getAllByRole('listitem');

    expect(within(photo).getByText('Wrong format')).toBeInTheDocument();
    expect(within(photo).queryByText('Signed')).not.toBeInTheDocument();
    expect(within(ok).getByText('Signed')).toBeInTheDocument();
  });

  it('still renders a consumer-provided error helper under the dropzone with individual validation', () => {
    mockUseFileUpload.mockReturnValue({
      innerFiles: [],
      errorHelper: undefined,
      restrictionsHint: undefined,
      onFileChange: jest.fn(),
      onFileRemove: jest.fn(),
      handleClear: jest.fn(),
      fileInputRef: { current: null },
    });

    render(
      <FileDropzone
        id="3c"
        name="file"
        label="Upload File"
        keepRejectedFiles
        helper={{ type: 'error', text: 'Required' }}
      />
    );
    expect(screen.getByText('Required')).toBeInTheDocument();
  });

  it('gives each instance a unique helper association when no id is provided', () => {
    mockUseFileUpload.mockReturnValue({
      innerFiles: [],
      uploadErrorHelper: undefined,
      onFileChange: jest.fn(),
      onFileRemove: jest.fn(),
      handleClear: jest.fn(),
      fileInputRef: { current: null },
    });

    const { container } = render(
      <>
        <FileDropzone name="a" label="First" helper={{ text: 'Hint A' }} />
        <FileDropzone name="b" label="Second" helper={{ text: 'Hint B' }} />
      </>
    );

    const [first, second] = Array.from(container.querySelectorAll<HTMLElement>('[role="button"]'));
    const firstDescribedBy = first.getAttribute('aria-describedby');
    const secondDescribedBy = second.getAttribute('aria-describedby');

    expect(firstDescribedBy).toBeTruthy();
    expect(secondDescribedBy).toBeTruthy();
    expect(firstDescribedBy).not.toContain('undefined');
    expect(firstDescribedBy).not.toBe(secondDescribedBy);
  });

  it('shows the error and the restrictions hint together, with invalid styling', () => {
    mockUseFileUpload.mockReturnValue({
      innerFiles: [],
      errorHelper: undefined,
      restrictionsHint: { type: 'hint', text: 'Max 1 MB' },
      onFileChange: jest.fn(),
      onFileRemove: jest.fn(),
      handleClear: jest.fn(),
      fileInputRef: { current: null },
    });

    render(<FileDropzone id="9" name="file" label="Upload File" helper={{ type: 'error', text: 'Required' }} />);

    // Both lines render: the red error and the gray restrictions hint.
    expect(screen.getByText('Required')).toBeInTheDocument();
    expect(screen.getByText('Max 1 MB')).toBeInTheDocument();
    expect(screen.getByRole('button')).toHaveClass('tedi-file-dropzone--invalid');
  });

  it('configures useDropzone with correct props and handles file drop', () => {
    const onFileChange = jest.fn();
    mockUseFileUpload.mockReturnValue({
      innerFiles: [],
      uploadErrorHelper: undefined,
      onFileChange,
      onFileRemove: jest.fn(),
      handleClear: jest.fn(),
      fileInputRef: { current: null },
    });

    render(<FileDropzone id="5" name="file" label="Upload File" accept="image/png" multiple maxSize={5 * 1024 ** 2} />);

    const useDropzoneMock = useDropzone as jest.Mock;
    const dropzoneProps = useDropzoneMock.mock.calls[0][0];

    // The type is checked by the upload hook, for picked and dropped files alike.
    expect(dropzoneProps.accept).toBeUndefined();
    expect(dropzoneProps.multiple).toBe(true);
    expect(dropzoneProps.maxSize).toBe(5 * 1024 ** 2);

    const file = new File(['file content'], 'file.png', { type: 'image/png' });
    const rejectedFile = new File(['too big'], 'big.pdf', { type: 'application/pdf' });

    dropzoneProps.onDrop([file], [{ file: rejectedFile, errors: [{ code: 'file-too-large', message: 'too large' }] }]);

    expect(onFileChange).toHaveBeenCalledWith({
      target: { files: [file, rejectedFile] },
    } as unknown as React.ChangeEvent<HTMLInputElement>);
  });

  it('hands the hook the files react-dropzone turned away from a single-file zone', () => {
    const onFileChange = jest.fn();
    mockUseFileUpload.mockReturnValue({
      innerFiles: [],
      uploadErrorHelper: undefined,
      onFileChange,
      onFileRemove: jest.fn(),
      handleClear: jest.fn(),
      fileInputRef: { current: null },
    });

    render(<FileDropzone id="8" name="file" label="Upload File" />);
    const dropzoneProps = (useDropzone as jest.Mock).mock.calls[0][0];

    const a = new File(['a'], 'a.png', { type: 'image/png' });
    const b = new File(['b'], 'b.png', { type: 'image/png' });
    dropzoneProps.onDrop(
      [],
      [
        { file: a, errors: [{ code: 'too-many-files', message: 'too many' }] },
        { file: b, errors: [{ code: 'too-many-files', message: 'too many' }] },
      ]
    );

    expect(onFileChange).toHaveBeenCalledWith({ target: { files: [a, b] } });
  });

  it('does not re-accept files react-dropzone rejected for reasons the hook cannot classify', () => {
    const onFileChange = jest.fn();
    mockUseFileUpload.mockReturnValue({
      innerFiles: [],
      uploadErrorHelper: undefined,
      onFileChange,
      onFileRemove: jest.fn(),
      handleClear: jest.fn(),
      fileInputRef: { current: null },
    });

    render(<FileDropzone id="8" name="file" label="Upload File" />);
    const dropzoneProps = (useDropzone as jest.Mock).mock.calls[0][0];

    const a = new File(['a'], 'a.png', { type: 'image/png' });
    dropzoneProps.onDrop([], [{ file: a, errors: [{ code: 'file-too-small', message: 'too small' }] }]);

    expect(onFileChange).not.toHaveBeenCalled();
  });

  it('forwards showRestrictions to the upload hook and never leaks it to the DOM', () => {
    const { container } = render(<FileDropzone id="sr" name="file" label="Upload File" showRestrictions={false} />);

    expect(mockUseFileUpload).toHaveBeenCalledWith(expect.objectContaining({ showRestrictions: false }));
    expect(container.querySelector('[showrestrictions]')).toBeNull();
  });

  it('exposes the dropzone as a button whose description is wired to the helper', () => {
    render(<FileDropzone id="role-test" name="file" label="Upload File" helper={{ text: 'PDF only' }} />);
    const dropzone = screen.getByRole('button');
    expect(dropzone).toHaveAttribute('aria-describedby', 'role-test-helper');
    expect(screen.getByText('PDF only')).toHaveAttribute('id', 'role-test-helper');
  });

  it('names the dropzone button with the field label followed by its instructions', () => {
    render(<FileDropzone id="name-test" name="file" label="Application files" />);
    const dropzone = screen.getByRole('button');

    expect(dropzone).toHaveAttribute('aria-labelledby', 'name-test-label name-test-instructions');
    expect(dropzone).toHaveAccessibleName('Application files file-dropzone.instructions');
    expect(dropzone).not.toHaveAttribute('aria-label');
  });

  it('keeps naming the dropzone button from its instructions alone with no label', () => {
    const { container } = render(<FileDropzone id="no-label" name="file" />);
    const dropzone = screen.getByRole('button');

    expect(dropzone).not.toHaveAttribute('aria-labelledby');
    expect(dropzone).toHaveAccessibleName('file-dropzone.instructions');
    expect(container.querySelector('label')).toBeNull();
  });

  it('renders the label above the dropzone and custom instructions inside it', () => {
    render(<FileDropzone id="parts" name="file" label="Application files" instructions="Drop the application here" />);
    const dropzone = screen.getByRole('button');

    expect(dropzone).toContainElement(screen.getByText('Drop the application here'));
    expect(dropzone).not.toContainElement(screen.getByText('Application files'));
    expect(dropzone).toHaveAccessibleName('Application files Drop the application here');
  });

  it('marks the field label as required and announces it, keeping the asterisk out of the accessible name', () => {
    render(<FileDropzone id="req" name="file" label="Application files" required />);
    const dropzone = screen.getByRole('button');

    expect(screen.getByText('Application files')).toHaveTextContent('Application files*');
    expect(dropzone).toHaveAttribute('aria-labelledby', 'req-label req-instructions req-required');
    expect(dropzone).toHaveAccessibleName('Application files file-dropzone.instructions file-dropzone.required');
  });

  describe('a required dropzone without a visible label', () => {
    let warn: jest.SpyInstance;

    beforeEach(() => {
      warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    afterEach(() => warn.mockRestore());

    it('is still announced as required, and warns that the asterisk is missing', () => {
      render(<FileDropzone id="req-bare" name="file" required />);
      const dropzone = screen.getByRole('button');

      expect(dropzone).not.toHaveAttribute('aria-labelledby');
      expect(dropzone).toHaveAccessibleName('file-dropzone.instructions file-dropzone.required');
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('`required` needs a visible `label`'));
    });

    it.each([true, 'keep-space'] as const)('warns when the label is hidden with hideLabel=%p', (hideLabel) => {
      render(<FileDropzone id="req-hidden" name="file" label="Files" hideLabel={hideLabel} required />);

      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('does not warn with a visible label, or when the field is optional', () => {
      render(<FileDropzone id="req-ok" name="file" label="Files" required />);
      render(<FileDropzone id="opt-bare" name="file-2" />);

      expect(warn).not.toHaveBeenCalled();
    });
  });

  it('shows an info button with the tooltip next to the label, outside the dropzone name', () => {
    render(<FileDropzone id="tip" name="file" label="Application files" tooltip="PDF or DOCX" />);

    expect(screen.getByRole('button', { name: 'infoButton.moreInformation' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /file-dropzone\.instructions/ })).toHaveAccessibleName(
      'Application files file-dropzone.instructions'
    );
  });

  it('hides the label visually while it still names the dropzone', () => {
    render(<FileDropzone id="hidden" name="file" label="Application files" hideLabel />);

    expect(screen.getByText('Application files')).toHaveClass('sr-only');
    expect(screen.getByRole('button')).toHaveAccessibleName('Application files file-dropzone.instructions');
  });

  it('keeps the room of a hidden label with keep-space', () => {
    render(<FileDropzone id="kept" name="file" label="Application files" hideLabel="keep-space" />);
    const label = screen.getByText('Application files');

    expect(label).toHaveClass('tedi-file-dropzone__label--hidden-keep-space');
    expect(label).not.toHaveClass('sr-only');
    expect(screen.getByRole('button')).toHaveAccessibleName('Application files file-dropzone.instructions');
  });

  it('leaves the required wording out when the field is optional', () => {
    render(<FileDropzone id="opt" name="file" label="Application files" />);

    expect(screen.getByRole('button')).toHaveAccessibleName('Application files file-dropzone.instructions');
  });

  it('exposes an invalid file status to screen readers', () => {
    mockUseFileUpload.mockReturnValue({
      innerFiles: [{ id: '1', name: 'big.pdf', isValid: false }],
      uploadErrorHelper: undefined,
      onFileChange: jest.fn(),
      onFileRemove: jest.fn(),
      handleClear: jest.fn(),
      fileInputRef: { current: null },
    });

    render(<FileDropzone id="invalid" name="file" label="Upload File" />);
    expect(screen.getByText('file-dropzone.failed big.pdf')).toBeInTheDocument();
  });

  it('drives the status live region from the hook announcement', () => {
    mockUseFileUpload.mockReturnValue({
      innerFiles: [],
      uploadErrorHelper: undefined,
      onFileChange: jest.fn(),
      onFileRemove: jest.fn(),
      handleClear: jest.fn(),
      fileInputRef: { current: null },
      announcement: 'file-upload.added',
    });

    render(<FileDropzone id="ann" name="file" label="Upload File" />);
    expect(document.body.querySelector('[aria-live="polite"]')).toHaveTextContent('file-upload.added');
  });

  it('renders uploaded files', () => {
    const file = { id: '1', name: 'file.png', isValid: true };
    mockUseFileUpload.mockReturnValue({
      innerFiles: [file],
      uploadErrorHelper: undefined,
      onFileChange: jest.fn(),
      onFileRemove: jest.fn(),
      handleClear: jest.fn(),
      fileInputRef: { current: null },
    });

    render(<FileDropzone id="6" name="file" label="Upload File" />);
    expect(screen.getByText('file.png')).toBeInTheDocument();
  });

  it('calls onFileRemove when a file is removed', () => {
    const onFileRemove = jest.fn();
    const file = { id: '1', name: 'file.png', isValid: true };
    mockUseFileUpload.mockReturnValue({
      innerFiles: [file],
      uploadErrorHelper: undefined,
      onFileChange: jest.fn(),
      onFileRemove,
      handleClear: jest.fn(),
      fileInputRef: { current: null },
    });

    render(<FileDropzone id="test-file-dropzone" name="file" label="Upload File" />);
    const removeButton = screen.getByRole('button', { name: /remove/i });
    fireEvent.click(removeButton);

    expect(onFileRemove).toHaveBeenCalledWith(file);
  });

  describe('showFileSize', () => {
    const sized = () =>
      mockUseFileUpload.mockReturnValue({
        innerFiles: [
          { id: '1', name: 'a.pdf', size: 1536 },
          { id: '2', name: 'b.pdf' },
        ],
        uploadErrorHelper: undefined,
        onFileChange: jest.fn(),
        onFileRemove: jest.fn(),
      });
    const sizeOf = (row: HTMLElement) => within(row).queryByText(/kB|MB/);

    it('hides the file size unless showFileSize is set', () => {
      sized();
      const { rerender } = render(<FileDropzone id="size" name="file" label="Upload File" multiple />);

      expect(sizeOf(screen.getAllByRole('listitem')[0])).not.toBeInTheDocument();

      rerender(<FileDropzone id="size" name="file" label="Upload File" multiple showFileSize />);
      const [withSize, withoutSize] = screen.getAllByRole('listitem');

      expect(sizeOf(withSize)).toHaveTextContent(/^1,5\skB$/);
      expect(sizeOf(withoutSize)).not.toBeInTheDocument();
    });

    it('writes the size the way the current language does', () => {
      sized();
      mockUseLabels.mockReturnValue({ getLabel: (key: string) => key, locale: 'en' });
      render(<FileDropzone id="size" name="file" label="Upload File" multiple showFileSize />);

      expect(sizeOf(screen.getAllByRole('listitem')[0])).toHaveTextContent(/^1\.5\skB$/);
    });

    it('lets a fileSize from attachmentProps take its place', () => {
      sized();
      render(
        <FileDropzone
          id="size"
          name="file"
          label="Upload File"
          multiple
          showFileSize
          attachmentProps={{ fileSize: 'about 2 kB' }}
        />
      );

      expect(within(screen.getAllByRole('listitem')[0]).getByText('about 2 kB')).toBeInTheDocument();
    });
  });

  it('disables the remove buttons of a disabled dropzone, leaving own actions alone', () => {
    const onFileRemove = jest.fn();
    mockUseFileUpload.mockReturnValue({
      innerFiles: [{ id: '1', name: 'a.pdf' }],
      uploadErrorHelper: undefined,
      onFileChange: jest.fn(),
      onFileRemove,
    });

    render(
      <FileDropzone
        id="off"
        name="file"
        label="Upload File"
        disabled
        attachmentProps={{ actions: <button type="button">Download</button> }}
      />
    );

    const removeButton = screen.getByRole('button', { name: /remove/i });

    expect(removeButton).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Download' })).toBeEnabled();

    fireEvent.click(removeButton);

    expect(onFileRemove).not.toHaveBeenCalled();
  });

  it('gives the remove button a tooltip without naming it twice', async () => {
    const file = { id: '1', name: 'file.png', isValid: true };
    mockUseFileUpload.mockReturnValue({
      innerFiles: [file],
      uploadErrorHelper: undefined,
      onFileChange: jest.fn(),
      onFileRemove: jest.fn(),
      handleClear: jest.fn(),
      fileInputRef: { current: null },
    });

    render(<FileDropzone id="test-file-dropzone" name="file" label="Upload File" />);
    const removeButton = screen.getByRole('button', { name: /remove/i });

    fireEvent.mouseEnter(removeButton);

    // Visual only: a tooltip repeating the button's own text would have the
    // name announced twice.
    const content = await screen.findByTestId('overlay-content');
    expect(content).toHaveAttribute('aria-hidden', 'true');
  });

  it('disables the dropzone when disabled prop is true', () => {
    render(<FileDropzone id="7" name="file" label="Upload File" disabled />);
    const dropzone = screen.getByRole('button');
    expect(dropzone).toHaveClass('tedi-file-dropzone--disabled');
    expect(dropzone).toHaveAttribute('aria-disabled', 'true');
  });

  it('does not leak upload props onto the <label>, and puts name on the input', () => {
    const { container } = render(
      <FileDropzone
        id="upload"
        name="docs"
        label="Label"
        accept=".pdf,.txt"
        maxSize={100 * 1024 ** 2}
        multiple
        keepRejectedFiles
        files={[]}
        defaultFiles={[]}
        onChange={() => undefined}
        onDelete={() => undefined}
        announcementTimeout={5000}
      />
    );

    const label = container.querySelector('label');
    ['accept', 'maxsize', 'files', 'name', 'defaultfiles', 'announcementtimeout', 'keeprejectedfiles'].forEach((attr) =>
      expect(label).not.toHaveAttribute(attr)
    );
    expect(container.querySelector('input[type="file"]')).toHaveAttribute('name', 'docs');
  });

  it('associates the label with the input via the generated id fallback', () => {
    const { container } = render(<FileDropzone name="file" label="Upload File" />);
    const input = screen.getByRole('button').querySelector('input');

    expect(input).toHaveAttribute('id');
    expect(container.querySelector('label')).toHaveAttribute('for', input?.id);
  });

  it('renders the error or success before the combined hint', () => {
    mockUseFileUpload.mockReturnValue({
      innerFiles: [],
      errorHelper: undefined,
      restrictionsHint: { text: 'Max 1 MB' },
      onFileChange: jest.fn(),
      onFileRemove: jest.fn(),
    });

    const { container, rerender } = render(
      <FileDropzone id="fb" name="file" label="Upload File" hint="No spaces" success="Uploaded" />
    );
    const texts = () =>
      Array.from(container.querySelectorAll('[data-name="feedback-text"]')).map((node) => node.textContent);

    expect(texts()).toEqual(['Uploaded', 'Max 1 MB. No spaces']);
    expect(screen.getByRole('button', { name: /Upload File/ })).toHaveClass('tedi-file-dropzone--valid');

    rerender(
      <FileDropzone id="fb" name="file" label="Upload File" hint="No spaces" success="Uploaded" error="Server" />
    );
    expect(texts()).toEqual(['Server', 'Max 1 MB. No spaces']);
    expect(screen.getByRole('button', { name: /Upload File/ })).toHaveAttribute(
      'aria-describedby',
      'fb-error fb-helper'
    );
  });

  it('marks the dropzone invalid without a message, and hides success while it is', () => {
    const { container } = render(<FileDropzone id="inv" name="file" label="Upload File" invalid success="Uploaded" />);
    const dropzone = screen.getByRole('button', { name: /Upload File/ });

    expect(dropzone).toHaveAttribute('aria-invalid', 'true');
    expect(dropzone).toHaveClass('tedi-file-dropzone--invalid');
    expect(dropzone).not.toHaveClass('tedi-file-dropzone--valid');
    expect(screen.queryByText('Uploaded')).not.toBeInTheDocument();
    expect(container.querySelector('[data-name="feedback-text"]')).not.toBeInTheDocument();
  });

  it('combines the rejection message with a consumer error', () => {
    mockUseFileUpload.mockReturnValue({
      innerFiles: [],
      unlistedRejectionError: 'Rejected',
      restrictionsHint: undefined,
      onFileChange: jest.fn(),
      onFileRemove: jest.fn(),
    });

    render(<FileDropzone id="combo" name="file" label="Upload File" error="Server" />);
    expect(screen.getByText('Rejected. Server')).toBeInTheDocument();
  });

  it('runs validator and duplicates in the hook, not in react-dropzone', () => {
    const validator = jest.fn();
    render(<FileDropzone id="val" name="file" label="Upload File" validator={validator} duplicates="rename" />);

    expect(mockUseFileUpload).toHaveBeenCalledWith(expect.objectContaining({ validator, duplicates: 'rename' }));
    expect(mockUseDropzone.mock.calls[0][0]).not.toHaveProperty('validator');
  });

  it('sets webkitdirectory on the input with uploadFolder', () => {
    const { container, rerender } = render(<FileDropzone id="folder" name="file" label="Upload File" />);
    expect(container.querySelector('input[type="file"]')).not.toHaveAttribute('webkitdirectory');

    rerender(<FileDropzone id="folder" name="file" label="Upload File" uploadFolder />);
    expect(container.querySelector('input[type="file"]')).toHaveAttribute('webkitdirectory');
  });

  it('holds several files with uploadFolder when multiple is left unset', () => {
    const lastMultiple = (mock: jest.Mock) => mock.mock.calls[mock.mock.calls.length - 1][0].multiple;
    const { rerender } = render(<FileDropzone id="folder" name="file" label="Upload File" />);

    expect(lastMultiple(mockUseFileUpload)).toBe(false);
    expect(lastMultiple(mockUseDropzone)).toBe(false);

    rerender(<FileDropzone id="folder" name="file" label="Upload File" uploadFolder />);

    expect(lastMultiple(mockUseFileUpload)).toBe(true);
    expect(lastMultiple(mockUseDropzone)).toBe(true);
  });

  it('keeps an own multiple over the one uploadFolder implies', () => {
    render(<FileDropzone id="folder" name="file" label="Upload File" uploadFolder multiple={false} />);

    expect(mockUseFileUpload).toHaveBeenLastCalledWith(expect.objectContaining({ multiple: false }));
    expect(mockUseDropzone).toHaveBeenLastCalledWith(expect.objectContaining({ multiple: false }));
  });

  describe('drops', () => {
    const renderWithHook = (props: Partial<React.ComponentProps<typeof FileDropzone>> = {}) => {
      const onFileChange = jest.fn();
      mockUseFileUpload.mockReturnValue({ innerFiles: [], onFileChange, onFileRemove: jest.fn() });
      render(<FileDropzone id="drop" name="file" label="Upload File" {...props} />);

      return { onFileChange, onDrop: mockUseDropzone.mock.calls[0][0].onDrop };
    };
    const file = new File(['a'], 'a.png', { type: 'image/png' });

    it('hands over a drop that comes without a list of rejections', () => {
      const { onFileChange, onDrop } = renderWithHook();

      onDrop([file]);

      expect(onFileChange).toHaveBeenCalledWith({ target: { files: [file] } });
    });

    it('ignores a drop that reaches a disabled zone', () => {
      const { onFileChange, onDrop } = renderWithHook({ disabled: true });

      onDrop([file]);

      expect(onFileChange).not.toHaveBeenCalled();
    });
  });

  it('gives files without an id that sit in different folders rows of their own', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    mockUseFileUpload.mockReturnValue({
      innerFiles: [
        { name: 'a.pdf', webkitRelativePath: 'one/a.pdf' },
        { name: 'a.pdf', webkitRelativePath: 'two/a.pdf' },
      ],
      onFileChange: jest.fn(),
      onFileRemove: jest.fn(),
    });

    try {
      render(<FileDropzone id="folders" name="file" label="Upload File" multiple />);

      expect(screen.getAllByRole('listitem')).toHaveLength(2);
      // React reports two rows that share a key.
      expect(consoleError.mock.calls.flat().join(' ')).not.toContain('same key');
    } finally {
      consoleError.mockRestore();
    }
  });

  it('keeps the class and position of the deprecated helper', () => {
    const { container } = render(
      <FileDropzone
        id="old"
        name="file"
        label="Upload File"
        helper={{ text: 'Old hint', className: 'own-helper', position: 'right' }}
      />
    );
    const hint = container.querySelector('.own-helper');

    expect(hint).toHaveTextContent('Old hint');
    expect(hint).toHaveClass('tedi-feedback-text--right');
  });

  it('calls a function passed as attachmentProps with each file', () => {
    mockUseFileUpload.mockReturnValue({
      innerFiles: [
        { id: 'a', name: 'a.pdf' },
        { id: 'b', name: 'b.pdf' },
      ],
      onFileChange: jest.fn(),
      onFileRemove: jest.fn(),
    });

    render(
      <FileDropzone
        id="fn"
        name="file"
        label="Upload File"
        multiple
        attachmentProps={(file) => ({ feedback: { text: `Signed ${file.name}` } })}
      />
    );

    const [a, b] = screen.getAllByRole('listitem');

    expect(within(a).getByText('Signed a.pdf')).toBeInTheDocument();
    expect(within(b).getByText('Signed b.pdf')).toBeInTheDocument();
  });

  it('lists files that have no id, and one that has no name either', () => {
    mockUseFileUpload.mockReturnValue({
      innerFiles: [{ name: 'a.pdf', size: 1, lastModified: 2 }, { isValid: false }],
      onFileChange: jest.fn(),
      onFileRemove: jest.fn(),
    });

    render(<FileDropzone id="bare" name="file" label="Upload File" multiple />);

    // The rejected file leads the list.
    const [nameless, named] = screen.getAllByRole('listitem');

    expect(within(named).getByText('a.pdf')).toBeInTheDocument();
    expect(within(named).getByRole('button', { name: 'remove a.pdf' })).toBeInTheDocument();
    expect(within(nameless).getByRole('button', { name: 'remove' })).toBeInTheDocument();
    expect(within(nameless).getByText('file-dropzone.failed')).toHaveClass('sr-only');
  });
});
