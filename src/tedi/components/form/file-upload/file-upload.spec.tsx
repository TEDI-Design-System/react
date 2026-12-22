import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';

import { FileUploadFile } from '../../../helpers';
import { InputGroup } from '../input-group/input-group';
import FileUpload, { FileUploadProps } from './file-upload';

import '@testing-library/jest-dom';

/** Quotes a file name the way the rejection messages do. */
const q = (name: string) => `'${name}'`;

const addButton = () => screen.getByRole('button', { name: /file-upload.add/i });

jest.mock('../../../providers/label-provider', () => ({
  useLabels: () => ({ getLabel: jest.fn((key) => key) }),
}));

describe('FileUpload component', () => {
  const defaultProps: FileUploadProps = {
    id: 'test-file-upload',
    name: 'file-upload',
    onChange: jest.fn(),
    onDelete: jest.fn(),
    accept: '.jpg,.png',
    multiple: true,
    maxSize: 5 * 1024 ** 2,
    label: 'Upload files',
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders the FileUpload component', () => {
    render(<FileUpload {...defaultProps} />);
    const input = screen.getByLabelText(/Upload files/i);
    expect(input).toBeInTheDocument();
  });

  it('allows file selection', () => {
    render(<FileUpload {...defaultProps} />);
    const input = screen.getByLabelText(/Upload files/i);
    const file = new File(['dummy content'], 'test.jpg', { type: 'image/jpeg' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(defaultProps.onChange).toHaveBeenCalledWith([expect.objectContaining({ name: 'test.jpg' })]);
  });

  it('clears the input value after selection so the same file can be re-selected', () => {
    render(<FileUpload {...defaultProps} />);
    const input = screen.getByLabelText(/Upload files/i) as HTMLInputElement;
    const file = new File(['dummy content'], 'test.jpg', { type: 'image/jpeg' });

    fireEvent.change(input, { target: { files: [file] } });
    expect(input.value).toBe('');
  });

  it('accepts wildcard mime types like image/*', () => {
    const onChange = jest.fn();
    render(<FileUpload {...defaultProps} accept="image/*" onChange={onChange} />);
    const input = screen.getByLabelText(/Upload files/i);
    const file = new File(['x'], 'photo.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(onChange).toHaveBeenCalledWith([expect.objectContaining({ name: 'photo.png', isValid: true })]);
  });

  it('does not add the same file twice', () => {
    const onChange = jest.fn();
    render(<FileUpload {...defaultProps} onChange={onChange} />);
    const input = screen.getByLabelText(/Upload files/i);
    const file = new File(['x'], 'dup.png', { type: 'image/png' });

    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.change(input, { target: { files: [file] } });

    const lastCall = onChange.mock.calls.at(-1)?.[0];
    expect(lastCall).toHaveLength(1);
  });

  it('clears the rejection error when the offending file is removed, even if valid files remain', () => {
    render(
      <FileUpload
        {...defaultProps}
        keepRejectedFiles
        maxSize={0.00001 * 1024 ** 2}
        defaultFiles={[{ name: 'ok.jpg', id: 'v1' }]}
      />
    );
    const input = screen.getByLabelText(/Upload files/i);
    const bigFile = new File(['a'.repeat(2000)], 'big.jpg', { type: 'image/jpeg' });
    fireEvent.change(input, { target: { files: [bigFile] } });

    expect(screen.getByText(/file-upload.size-rejected/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /remove big.jpg/i }));

    expect(screen.queryByText(/file-upload.size-rejected/i)).not.toBeInTheDocument();
    expect(screen.getByText('ok.jpg')).toBeInTheDocument();
  });

  it('announces skipped duplicates to screen readers', async () => {
    render(<FileUpload {...defaultProps} />);
    const input = screen.getByLabelText(/Upload files/i);
    const file = new File(['x'], 'dup.jpg', { type: 'image/jpeg' });

    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.change(input, { target: { files: [file] } });

    expect(await screen.findByText(/file-upload.duplicates-skipped/i)).toBeInTheDocument();
  });

  it('hides the auto restrictions hint when showRestrictions is false', () => {
    render(<FileUpload {...defaultProps} showRestrictions={false} />);
    expect(screen.queryByText(/file-upload.accept/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/file-upload.max-size/i)).not.toBeInTheDocument();
  });

  it('formats the max-size hint into readable units', () => {
    render(<FileUpload {...defaultProps} accept={undefined} maxSize={0.5 * 1024 ** 2} />);
    expect(screen.getByText(/file-upload.max-size 512 KB/i)).toBeInTheDocument();
  });

  it('associates the helper text with the add button as a description', () => {
    render(<FileUpload {...defaultProps} helper={{ text: 'Some hint', id: 'my-helper' }} />);
    expect(addButton()).toHaveAttribute('aria-describedby', 'my-helper');
  });

  it('has one tab stop: the add button, named by the field label and its own text', () => {
    render(<FileUpload {...defaultProps} />);
    const input = screen.getByLabelText(/Upload files/i);

    expect(input).toHaveAttribute('tabindex', '-1');
    expect(input).toHaveAttribute('aria-hidden', 'true');
    expect(addButton()).toHaveAccessibleName('Upload files file-upload.add');
    expect(addButton()).not.toHaveAttribute('aria-invalid');
  });

  it('names the add button by its own text when the field has no label', () => {
    render(<FileUpload {...defaultProps} label={undefined} />);

    expect(addButton()).toHaveAccessibleName('file-upload.add');
  });

  it('names the add button by the label of a surrounding InputGroup', () => {
    render(
      <InputGroup label="Report" id="report">
        <InputGroup.Input>
          <FileUpload name="report-file" />
        </InputGroup.Input>
      </InputGroup>
    );

    expect(addButton()).toHaveAccessibleName('Report file-upload.add');
  });

  it('takes its id from a surrounding InputGroup', () => {
    const { container } = render(
      <InputGroup label="Report" id="report">
        <InputGroup.Input>
          <FileUpload name="report-file" />
        </InputGroup.Input>
      </InputGroup>
    );

    expect(container.querySelector('input[type="file"]')).toHaveAttribute('id', 'report');
  });

  it('generates an id when it is given none', () => {
    render(<FileUpload name="generated" label="Files" />);

    const input = screen.getByLabelText('Files');

    expect(input).toHaveAttribute('type', 'file');
    expect(input.id).not.toBe('');
  });

  it('lists files that have no id', () => {
    render(<FileUpload {...defaultProps} defaultFiles={[{ name: 'a.jpg' }, { name: 'b.jpg' }]} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('a.jpg')).toBeInTheDocument();
    expect(screen.getByText('b.jpg')).toBeInTheDocument();
  });

  it('exposes a failed single file to screen readers', () => {
    render(
      <FileUpload {...defaultProps} multiple={false} defaultFiles={[{ id: '1', name: 'bad.txt', isValid: false }]} />
    );

    expect(screen.getByText('(file-upload.failed)')).toHaveClass('sr-only');
  });

  it('picks up the label of a surrounding InputGroup that is added after mount', () => {
    const group = (label?: string) => (
      <InputGroup label={label} id="report">
        <InputGroup.Input>
          <FileUpload name="report-file" />
        </InputGroup.Input>
      </InputGroup>
    );
    const { rerender } = render(group());

    expect(addButton()).toHaveAccessibleName('file-upload.add');

    rerender(group('Report'));

    expect(addButton()).toHaveAccessibleName('Report file-upload.add');
  });

  it('keeps the summary of discarded files while a file that only carries an error is listed', () => {
    render(
      <FileUpload
        {...defaultProps}
        defaultFiles={[
          { id: '1', name: 'a.jpg' },
          { id: '2', name: 'b.jpg', error: 'Server error' },
        ]}
      />
    );
    const summary = () => document.getElementById('test-file-upload-error');

    fireEvent.change(screen.getByLabelText(/Upload files/i), {
      target: { files: [new File(['x'], 'notes.txt', { type: 'text/plain' })] },
    });
    expect(summary()).toHaveTextContent('file-upload.extension-rejected');

    fireEvent.click(screen.getByRole('button', { name: /remove a.jpg/i }));

    expect(summary()).toHaveTextContent('file-upload.extension-rejected');
  });

  it('keeps the class and position of the deprecated helper', () => {
    const { container } = render(
      <FileUpload
        {...defaultProps}
        accept={undefined}
        maxSize={undefined}
        helper={{ text: 'Old hint', className: 'own-helper', position: 'right' }}
      />
    );
    const hint = container.querySelector('.own-helper');

    expect(hint).toHaveTextContent('Old hint');
    expect(hint).toHaveClass('tedi-feedback-text--right');
  });

  it('shows a file that carries only an error as invalid', () => {
    render(<FileUpload {...defaultProps} files={[{ id: '1', name: 'a.pdf', error: 'Server error' }]} />);

    expect(screen.getByText(/file-upload.failed/)).toBeInTheDocument();
  });

  it('gives each file remove button an accessible name including the file name', () => {
    render(
      <FileUpload
        {...defaultProps}
        defaultFiles={[
          { name: 'a.jpg', id: '1' },
          { name: 'b.png', id: '2' },
        ]}
      />
    );
    expect(screen.getByRole('button', { name: /remove a.jpg/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /remove b.png/i })).toBeInTheDocument();
  });

  it('exposes a failed file to screen readers, not by colour alone', () => {
    render(<FileUpload {...defaultProps} defaultFiles={[{ name: 'bad.txt', id: '1', isValid: false }]} />);
    expect(screen.getByText(/file-upload.failed/i)).toBeInTheDocument();
  });

  describe('focus after removing a file', () => {
    const threeFiles = [
      { name: 'a.jpg', id: '1' },
      { name: 'b.png', id: '2' },
      { name: 'c.png', id: '3' },
    ];
    const removeButton = (name: string) => screen.getByRole('button', { name: new RegExp(`remove ${name}`, 'i') });

    it('moves to the remove button of the next file', () => {
      render(<FileUpload {...defaultProps} defaultFiles={threeFiles} />);

      fireEvent.click(removeButton('a.jpg'));
      expect(removeButton('b.png')).toHaveFocus();
    });

    it('moves to the previous remove button when the last file is removed', () => {
      render(<FileUpload {...defaultProps} defaultFiles={threeFiles} />);

      fireEvent.click(removeButton('c.png'));
      expect(removeButton('b.png')).toHaveFocus();
    });

    it('skips a file that is still uploading and has no remove button', () => {
      render(
        <FileUpload
          {...defaultProps}
          defaultFiles={[threeFiles[0], { ...threeFiles[1], isLoading: true }, threeFiles[2]]}
        />
      );

      fireEvent.click(removeButton('a.jpg'));
      expect(removeButton('c.png')).toHaveFocus();
    });

    it('moves to the add button when no file is left', () => {
      render(<FileUpload {...defaultProps} defaultFiles={[threeFiles[0]]} />);

      fireEvent.click(removeButton('a.jpg'));
      expect(screen.getByRole('button', { name: /file-upload.add/i })).toHaveFocus();
    });

    it('leaves the focus where the user has moved it before a controlled list drops the file', () => {
      const { rerender } = render(
        <>
          <input aria-label="Other" />
          <FileUpload {...defaultProps} files={threeFiles} />
        </>
      );

      fireEvent.click(removeButton('a.jpg'));
      screen.getByLabelText('Other').focus();
      rerender(
        <>
          <input aria-label="Other" />
          <FileUpload {...defaultProps} files={threeFiles.slice(1)} />
        </>
      );

      expect(screen.getByLabelText('Other')).toHaveFocus();
    });

    it('leaves the focus alone when a controlled list keeps the file', () => {
      const { rerender } = render(<FileUpload {...defaultProps} files={threeFiles} />);

      removeButton('a.jpg').focus();
      fireEvent.click(removeButton('a.jpg'));
      rerender(<FileUpload {...defaultProps} files={threeFiles.map((file) => ({ ...file }))} />);

      expect(removeButton('a.jpg')).toHaveFocus();
    });

    it('follows a file without an id by its name when a controlled list hands back copies', () => {
      const withoutIds = threeFiles.map(({ name }) => ({ name }));
      const { rerender } = render(<FileUpload {...defaultProps} files={withoutIds} />);

      removeButton('c.png').focus();
      fireEvent.click(removeButton('c.png'));
      rerender(<FileUpload {...defaultProps} files={withoutIds.map((file) => ({ ...file }))} />);
      expect(removeButton('c.png')).toHaveFocus();

      rerender(<FileUpload {...defaultProps} files={withoutIds.slice(0, 2).map((file) => ({ ...file }))} />);
      expect(removeButton('b.png')).toHaveFocus();
    });

    it('still moves focus when files without an id share a name', () => {
      render(
        <FileUpload
          {...defaultProps}
          defaultFiles={[{ name: 'a.jpg' }, { name: 'a.jpg' }, { name: 'b.jpg' }, { name: 'a.jpg' }]}
        />
      );
      const lastButton = screen.getAllByRole('button', { name: /remove a.jpg/i })[2];

      lastButton.focus();
      fireEvent.click(lastButton);

      expect(screen.getAllByRole('button', { name: /remove a.jpg/i })).toHaveLength(2);
      expect(removeButton('b.jpg')).toHaveFocus();
    });

    it('keeps waiting when a controlled list changes a still-listed file without an id', () => {
      const withoutIds = [
        { name: 'a.jpg', size: 1 },
        { name: 'b.png', size: 1 },
        { name: 'c.png', size: 1 },
      ];
      const { rerender } = render(<FileUpload {...defaultProps} files={withoutIds} />);

      removeButton('c.png').focus();
      fireEvent.click(removeButton('c.png'));
      rerender(<FileUpload {...defaultProps} files={[withoutIds[0], withoutIds[1], { name: 'c.png', size: 2 }]} />);
      expect(removeButton('c.png')).toHaveFocus();

      rerender(<FileUpload {...defaultProps} files={withoutIds.slice(0, 2)} />);
      expect(removeButton('b.png')).toHaveFocus();
    });

    it('waits for a controlled list to drop the file before moving focus', () => {
      const { rerender } = render(<FileUpload {...defaultProps} files={threeFiles} />);

      removeButton('a.jpg').focus();
      fireEvent.click(removeButton('a.jpg'));
      expect(removeButton('a.jpg')).toHaveFocus();

      rerender(<FileUpload {...defaultProps} files={threeFiles.slice(1)} />);
      expect(removeButton('b.png')).toHaveFocus();
    });
  });

  it('rejects files with invalid extensions', async () => {
    render(<FileUpload {...defaultProps} />);
    const input = screen.getByLabelText(/Upload files/i);
    const file = new File(['dummy content'], 'test.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => {
      expect(defaultProps.onChange).toHaveBeenCalledWith([]);
      expect(screen.getAllByText(/file-upload.extension-rejected/i)[0]).toBeInTheDocument();
    });
  });

  it('rejects files exceeding max size', () => {
    render(<FileUpload {...defaultProps} />);
    const input = screen.getByLabelText(/Upload files/i);
    const file = new File(['a'.repeat(6 * 1024 * 1024)], 'large.jpg', { type: 'image/jpeg' });
    Object.defineProperty(file, 'size', { value: 6 * 1024 * 1024 });
    fireEvent.change(input, { target: { files: [file] } });
    expect(defaultProps.onChange).toHaveBeenCalledWith([]);
    expect(screen.getAllByText(/file-upload.size-rejected/i)[0]).toBeInTheDocument();
  });

  it('marks the field invalid without a message, and hides success while it is', () => {
    const { container } = render(
      <FileUpload {...defaultProps} accept={undefined} maxSize={undefined} invalid success="Uploaded" />
    );

    expect(addButton()).toHaveAttribute('aria-invalid', 'true');
    expect(container.querySelector('.tedi-file-upload--error')).toBeInTheDocument();
    expect(container.querySelector('.tedi-file-upload--valid')).not.toBeInTheDocument();
    expect(screen.queryByText('Uploaded')).not.toBeInTheDocument();
  });

  it('shows no hint, error or success message when readOnly is true', () => {
    const feedback = { hint: 'Own hint', error: 'Own error', success: 'Own success' };
    const { rerender } = render(
      <FileUpload {...defaultProps} defaultFiles={[{ name: 'test.jpg', id: '1' }]} {...feedback} />
    );

    expect(screen.getByText(/file-upload.accept/)).toHaveTextContent('Own hint');
    expect(screen.getByText('Own error')).toBeInTheDocument();

    rerender(<FileUpload {...defaultProps} defaultFiles={[{ name: 'test.jpg', id: '1' }]} {...feedback} readOnly />);

    expect(screen.getByText('test.jpg')).toBeInTheDocument();
    expect(screen.queryByText(/file-upload.accept/)).not.toBeInTheDocument();
    expect(screen.queryByText('Own error')).not.toBeInTheDocument();

    rerender(
      <FileUpload {...defaultProps} defaultFiles={[{ name: 'test.jpg', id: '1' }]} success="Own success" readOnly />
    );

    expect(screen.queryByText('Own success')).not.toBeInTheDocument();
  });

  it('renders file list but no input when readOnly is true', () => {
    render(<FileUpload {...defaultProps} defaultFiles={[{ name: 'test.jpg', id: '1' }]} readOnly />);
    expect(screen.getByText('test.jpg')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Upload files/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Upload files/i)).not.toBeInTheDocument();
  });

  it('names the clear button apart from the remove button of each tag', () => {
    render(<FileUpload {...defaultProps} defaultFiles={[{ name: 'test.jpg', id: '1' }]} />);

    expect(screen.getByRole('button', { name: 'file-upload.remove-all' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'remove test.jpg' })).toBeInTheDocument();
  });

  it('calls the clear button plain remove when the file is not a tag', () => {
    render(<FileUpload {...defaultProps} multiple={false} defaultFiles={[{ name: 'test.jpg', id: '1' }]} />);

    expect(screen.getByRole('button', { name: 'remove' })).toBeInTheDocument();
  });

  it('clears all files when clear button is clicked', () => {
    render(<FileUpload {...defaultProps} hasClearButton defaultFiles={[{ name: 'test.jpg', id: '1' }]} />);
    const clearButton = screen.getByRole('button', { name: 'file-upload.remove-all' });
    fireEvent.click(clearButton);
    expect(defaultProps.onChange).toHaveBeenCalledWith([]);
  });

  it('renders the file list correctly', () => {
    const files = [
      { name: 'test1.jpg', id: '1' },
      { name: 'test2.png', id: '2' },
    ];
    render(<FileUpload {...defaultProps} defaultFiles={files} />);
    files.forEach((file) => {
      expect(screen.getByText(file.name)).toBeInTheDocument();
    });
  });

  it('should return helper text when accept and maxSize are provided', () => {
    const props = { ...defaultProps, accept: '.jpg,.png', maxSize: 5 * 1024 ** 2 };
    render(<FileUpload {...props} />);
    expect(screen.getByText(/file-upload.accept .jpg, .png/i)).toBeInTheDocument();
    expect(screen.getByText(/file-upload.max-size 5 MB/i)).toBeInTheDocument();
  });

  it('should not return helper text when accept and maxSize are not provided', () => {
    const props = { ...defaultProps, accept: undefined, maxSize: undefined };
    render(<FileUpload {...props} />);
    expect(screen.queryByText(/file-upload.accept/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/file-upload.max-size/i)).not.toBeInTheDocument();
  });

  it('should display error message for files with invalid extensions', () => {
    render(<FileUpload {...defaultProps} />);
    const input = screen.getByLabelText(/Upload files/i);
    const file = new File(['dummy content'], 'test.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(screen.getAllByText(/file-upload.extension-rejected/i)[0]).toBeInTheDocument();
  });

  it('should display error message for files exceeding max size', () => {
    render(<FileUpload {...defaultProps} />);
    const input = screen.getByLabelText(/Upload files/i);
    const file = new File(['a'.repeat(6 * 1024 * 1024)], 'large.jpg', { type: 'image/jpeg' });
    Object.defineProperty(file, 'size', { value: 6 * 1024 * 1024 });
    fireEvent.change(input, { target: { files: [file] } });
    expect(screen.getAllByText(/file-upload.size-rejected/i)[0]).toBeInTheDocument();
  });

  it('handles empty accept prop', () => {
    const { container } = render(<FileUpload {...defaultProps} accept={undefined} />);
    const fileInput = container.querySelector('input[type="file"]');
    expect((fileInput as HTMLInputElement)?.accept).toBe('');

    const file = new File(['test'], 'test.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput!, {
      target: { files: [file] },
    });
    expect(defaultProps.onChange).toHaveBeenCalled();
  });

  it('handles controlled and uncontrolled state transitions', () => {
    const files = [{ name: 'test.pdf', id: '1' }];
    render(<FileUpload {...defaultProps} files={files} onChange={jest.fn()} />);
    expect(screen.getByText('test.pdf')).toBeInTheDocument();

    render(<FileUpload {...defaultProps} />);
    const input = screen.getByLabelText(/Upload files/i);
    const file = new File(['test'], 'test.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(screen.getByText('test.pdf')).toBeInTheDocument();
  });

  it('handles multiple error conditions', () => {
    render(<FileUpload {...defaultProps} />);
    const input = screen.getByLabelText(/Upload files/i);

    const invalidFiles = [
      new File(['test'], 'test.txt', { type: 'text/plain' }),
      new File(['a'.repeat(6 * 1024 * 1024)], 'large.pdf', { type: 'application/pdf' }),
    ];

    fireEvent.change(input, { target: { files: invalidFiles } });
    expect(screen.getAllByText(/file-upload.extension-rejected/i)[0]).toBeInTheDocument();
    expect(screen.getAllByText(/file-upload.size-rejected/i)[0]).toBeInTheDocument();
  });

  it('calls handleClear when clicked', () => {
    const handleClear = jest.fn();
    render(
      <FileUpload
        {...defaultProps}
        hasClearButton
        defaultFiles={[{ name: 'test.pdf', id: '1' }]}
        onChange={handleClear}
      />
    );

    const clearButton = screen.getByRole('button', {
      name: 'file-upload.remove-all',
    });

    expect(clearButton).toBeInTheDocument();

    fireEvent.click(clearButton);
    expect(handleClear).toHaveBeenCalled();
  });

  it('should use files prop when provided and onChange is defined', () => {
    const files = [{ name: 'test.jpg', id: '1' }];
    render(<FileUpload {...defaultProps} files={files} onChange={jest.fn()} />);
    expect(screen.getByText('test.jpg')).toBeInTheDocument();
  });

  it('should use innerFiles when files prop is not provided', () => {
    render(<FileUpload {...defaultProps} defaultFiles={[{ name: 'test.jpg', id: '1' }]} />);
    expect(screen.getByText('test.jpg')).toBeInTheDocument();
  });

  it('should add valid files individually when keepRejectedFiles is true', () => {
    render(<FileUpload {...defaultProps} keepRejectedFiles />);
    const input = screen.getByLabelText(/Upload files/i);
    const validFile = new File(['dummy content'], 'test.jpg', { type: 'image/jpeg' });
    const invalidFile = new File(['dummy content'], 'test.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [validFile, invalidFile] } });
    expect(defaultProps.onChange).toHaveBeenCalledWith([
      expect.objectContaining({
        name: 'test.jpg',
        isValid: true,
        isLoading: false,
      }),
      expect.objectContaining({
        name: 'test.txt',
        isValid: false,
        isLoading: false,
      }),
    ]);
  });

  it('should update innerFiles when files prop is not provided', () => {
    render(<FileUpload {...defaultProps} defaultFiles={[{ name: 'test.jpg', id: '1' }]} />);
    const removeButton = screen.getByRole('button', { name: 'file-upload.remove-all' });
    fireEvent.click(removeButton);
    expect(screen.queryByText('test.jpg')).not.toBeInTheDocument();
  });

  it('should render Tag component for each file', () => {
    render(<FileUpload {...defaultProps} defaultFiles={[{ name: 'test.jpg', id: '1' }]} />);
    expect(screen.getByText('test.jpg')).toBeInTheDocument();
  });

  it('should handle file size validation correctly', () => {
    render(<FileUpload {...defaultProps} maxSize={5 * 1024 ** 2} />);

    const input = screen.getByLabelText(/Upload files/i);
    const largeFile = new File(['a'.repeat(6 * 1024 * 1024)], 'large.jpg', {
      type: 'image/jpeg',
    });

    fireEvent.change(input, { target: { files: [largeFile] } });

    expect(defaultProps.onChange).toHaveBeenCalledWith([]);
    expect(screen.getAllByText(/file-upload.size-rejected/i)[0]).toBeInTheDocument();
  });

  it('should update innerFiles when files prop is not provided', () => {
    render(<FileUpload {...defaultProps} defaultFiles={[{ name: 'test.jpg', id: '1' }]} />);

    const removeButton = screen.getByRole('button', { name: 'file-upload.remove-all' });
    fireEvent.click(removeButton);

    expect(screen.queryByText('test.jpg')).not.toBeInTheDocument();
  });

  it('should call onChange with the updated list of files', () => {
    const onChange = jest.fn();
    render(<FileUpload {...defaultProps} onChange={onChange} defaultFiles={[{ name: 'test.jpg', id: '1' }]} />);

    const removeButton = screen.getByRole('button', { name: 'file-upload.remove-all' });
    fireEvent.click(removeButton);

    expect(onChange).toHaveBeenCalledWith([]);
  });

  it('should use files prop when files and onChange are provided', () => {
    const files = [{ name: 'test.jpg', id: '1' }];
    render(<FileUpload {...defaultProps} files={files} onChange={jest.fn()} />);
    expect(screen.getByText('test.jpg')).toBeInTheDocument();
  });

  it('renders Tag component with onClose prop when file is valid and not read-only', () => {
    const file = { name: 'test.jpg', id: '1', isValid: true, isLoading: false };
    render(<FileUpload {...defaultProps} defaultFiles={[file]} />);

    const closeButton = screen.getByRole('button', { name: /remove test.jpg/i });
    expect(closeButton).toBeInTheDocument();
  });

  it('does not render onClose prop for Tag when file is disabled and read-only', () => {
    const file = { name: 'test.jpg', id: '1', isValid: true, isLoading: true };
    render(<FileUpload {...defaultProps} defaultFiles={[file]} disabled readOnly />);

    const closeButton = screen.queryByRole('button', { name: /remove test.jpg/i });
    expect(closeButton).not.toBeInTheDocument();
  });

  it('does not render onClose prop for Tag when file is disabled', () => {
    const file = { name: 'test.jpg', id: '1', isValid: true, isLoading: false };
    render(<FileUpload {...defaultProps} defaultFiles={[file]} disabled />);

    const closeButton = screen.queryByRole('button', { name: /remove test.jpg/i });
    expect(closeButton).not.toBeInTheDocument();
  });

  it('does not render onClose prop for Tag when file is read-only', () => {
    const file = { name: 'test.jpg', id: '1', isValid: true, isLoading: false };
    render(<FileUpload {...defaultProps} defaultFiles={[file]} readOnly />);

    const closeButton = screen.queryByRole('button', { name: /remove test.jpg/i });
    expect(closeButton).not.toBeInTheDocument();
  });

  it('keeps the id of the deprecated helper on its own message', () => {
    render(<FileUpload {...defaultProps} helper={{ type: 'error', text: 'Bad file', id: 'own-error' }} />);

    expect(screen.getByText('Bad file')).toHaveAttribute('id', 'own-error');
    expect(addButton().getAttribute('aria-describedby')).toContain('own-error');
  });

  it('renders the file of a single-file field as plain text', () => {
    const file = { name: 'test.jpg', id: '1' };
    render(<FileUpload {...defaultProps} multiple={false} defaultFiles={[file]} />);

    const fileName = screen.getByText('test.jpg');
    expect(fileName).toBeInTheDocument();
    expect(fileName.tagName.toLowerCase()).toBe('p');
    expect(screen.queryByRole('button', { name: /remove test.jpg/i })).not.toBeInTheDocument();
  });

  it('shows the one file of a multiple field as a removable tag', () => {
    const file = { name: 'test.jpg', id: '1' };
    render(<FileUpload {...defaultProps} hasClearButton={false} defaultFiles={[file]} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: /remove test.jpg/i }));

    expect(screen.queryByText('test.jpg')).not.toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(defaultProps.onDelete).toHaveBeenCalledWith(file);
  });

  it('calls onDelete for the file a single-file field replaces, after onChange', () => {
    const calls: string[] = [];
    const onChange = jest.fn(() => calls.push('change'));
    const onDelete = jest.fn(() => calls.push('delete'));
    const old = { name: 'old.jpg', id: '1' };

    render(
      <FileUpload {...defaultProps} multiple={false} defaultFiles={[old]} onChange={onChange} onDelete={onDelete} />
    );
    fireEvent.change(screen.getByLabelText(/Upload files/i), {
      target: { files: [new File(['a'], 'new.jpg', { type: 'image/jpeg' })] },
    });

    expect(screen.getByText('new.jpg')).toBeInTheDocument();
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledWith(old);
    expect(calls).toEqual(['change', 'delete']);
  });

  it('replaces a failed single file with the same file picked again, so the upload can be retried', () => {
    const onChange = jest.fn();
    const onDelete = jest.fn();
    const pick = () => new File(['a'], 'same.jpg', { type: 'image/jpeg', lastModified: 1 });
    const failed = Object.assign(pick(), { id: '1', isValid: false, error: 'Upload failed' });

    render(<FileUpload {...defaultProps} multiple={false} files={[failed]} onChange={onChange} onDelete={onDelete} />);
    fireEvent.change(screen.getByLabelText(/Upload files/i), { target: { files: [pick()] } });

    expect(onChange).toHaveBeenCalledTimes(1);
    const [retried] = onChange.mock.calls[0][0];
    expect(retried).not.toBe(failed);
    expect(retried).toEqual(expect.objectContaining({ name: 'same.jpg', isValid: true }));
    expect(onDelete).toHaveBeenCalledWith(failed);
  });

  it('keeps a valid file when a rejected one is picked with keepRejectedFiles, and says why', () => {
    const onDelete = jest.fn();
    const old = { name: 'old.jpg', id: '1' };

    render(
      <FileUpload {...defaultProps} multiple={false} keepRejectedFiles defaultFiles={[old]} onDelete={onDelete} />
    );
    fireEvent.change(screen.getByLabelText(/Upload files/i), {
      target: { files: [new File(['a'], 'notes.txt', { type: 'text/plain' })] },
    });

    expect(screen.getByText('old.jpg')).toBeInTheDocument();
    expect(screen.queryByText('notes.txt')).not.toBeInTheDocument();
    expect(screen.getByText(/file-upload.extension-rejected/)).toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('keeps the file, and does not call onDelete, when the replacement is rejected', () => {
    const onDelete = jest.fn();
    const old = { name: 'old.jpg', id: '1' };

    render(<FileUpload {...defaultProps} multiple={false} defaultFiles={[old]} onDelete={onDelete} />);
    fireEvent.change(screen.getByLabelText(/Upload files/i), {
      target: { files: [new File(['a'], 'notes.txt', { type: 'text/plain' })] },
    });

    expect(screen.getByText('old.jpg')).toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('clears the error for discarded files when any file is removed and no invalid file is listed', () => {
    render(
      <FileUpload
        {...defaultProps}
        defaultFiles={[
          { name: 'a.jpg', id: '1' },
          { name: 'b.jpg', id: '2' },
        ]}
      />
    );
    fireEvent.change(screen.getByLabelText(/Upload files/i), {
      target: { files: [new File(['a'], 'notes.txt', { type: 'text/plain' })] },
    });

    expect(screen.getByText(/file-upload.extension-rejected/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /remove a.jpg/i }));

    expect(screen.queryByText(/file-upload.extension-rejected/i)).not.toBeInTheDocument();
    expect(screen.getByText('b.jpg')).toBeInTheDocument();
  });

  it('keeps the error for discarded files while an invalid file is still listed', () => {
    render(
      <FileUpload
        {...defaultProps}
        defaultFiles={[
          { name: 'a.jpg', id: '1' },
          { name: 'broken.jpg', id: '2', isValid: false },
        ]}
      />
    );
    fireEvent.change(screen.getByLabelText(/Upload files/i), {
      target: { files: [new File(['a'], 'notes.txt', { type: 'text/plain' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: /remove a.jpg/i }));

    expect(screen.getByText(/file-upload.extension-rejected/i)).toBeInTheDocument();
  });

  it('triggers file input click when the "Add" button is clicked', () => {
    render(<FileUpload {...defaultProps} />);

    const fileInput = screen.getByLabelText(/Upload files/i) as HTMLInputElement;
    const clickSpy = jest.spyOn(fileInput, 'click');

    const addButton = screen.getByRole('button', { name: /file-upload.add/i });
    fireEvent.click(addButton);

    expect(clickSpy).toHaveBeenCalled();
  });

  it('handles controlled files prop correctly', () => {
    const files = [{ name: 'controlled.jpg', id: '1', isValid: true }];
    render(<FileUpload {...defaultProps} files={files} onChange={jest.fn()} />);

    expect(screen.getByText('controlled.jpg')).toBeInTheDocument();
  });

  it('handles controlled mode with file uploads and rejections', async () => {
    const ControlledWrapper = ({ initialFiles }: { initialFiles: FileUploadFile[] }) => {
      const [files, setFiles] = React.useState(initialFiles);
      return <FileUpload {...defaultProps} files={files} onChange={setFiles} />;
    };

    const initialFiles = [{ name: 'initial.jpg', id: '1', isValid: true }];
    render(<ControlledWrapper initialFiles={initialFiles} />);

    expect(screen.getByText('initial.jpg')).toBeInTheDocument();

    const input = screen.getByLabelText(/Upload files/i);
    const validFile = new File(['dummy content'], 'new.jpg', { type: 'image/jpeg' });
    const invalidFile = new File(['dummy content'], 'test.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [validFile, invalidFile] } });

    await waitFor(() => {
      expect(screen.getByText('new.jpg')).toBeInTheDocument();
      expect(screen.getAllByText(/file-upload.extension-rejected/i)[0]).toBeInTheDocument();
    });

    const clearButton = screen.getByRole('button', { name: 'file-upload.remove-all' });
    fireEvent.click(clearButton);
    await waitFor(() => {
      expect(screen.queryByText('initial.jpg')).not.toBeInTheDocument();
      expect(screen.queryByText('new.jpg')).not.toBeInTheDocument();
    });
  });

  it('announces from a persistent region outside the field, one element per message', () => {
    jest.useFakeTimers();
    try {
      const { container } = render(<FileUpload {...defaultProps} />);
      const liveRegion = document.body.querySelector('[aria-live="polite"]') as HTMLElement;

      expect(container).not.toContainElement(liveRegion);
      expect(liveRegion).toHaveAttribute('aria-atomic', 'false');
      expect(liveRegion).not.toHaveAttribute('role');
      expect(liveRegion).toBeEmptyDOMElement();

      fireEvent.change(screen.getByLabelText(/Upload files/i), {
        target: { files: [new File(['a'], 'a.jpg', { type: 'image/jpeg' })] },
      });
      act(() => {
        jest.advanceTimersByTime(700);
      });

      expect(document.body.querySelector('[aria-live="polite"]')).toBe(liveRegion);
      expect(liveRegion.children).toHaveLength(1);
      expect(liveRegion.firstElementChild).toHaveTextContent('file-upload.added');
    } finally {
      jest.useRealTimers();
    }
  });

  it('resets the live region so an identical consecutive announcement is re-announced', () => {
    jest.useFakeTimers();
    try {
      render(<FileUpload {...defaultProps} />);
      const input = screen.getByLabelText(/Upload files/i);
      const liveRegion = document.body.querySelector('[aria-live="polite"]') as HTMLElement;

      fireEvent.change(input, { target: { files: [new File(['a'], 'a.jpg', { type: 'image/jpeg' })] } });
      expect(liveRegion).toBeEmptyDOMElement();
      act(() => {
        jest.advanceTimersByTime(700);
      });
      expect(liveRegion).toHaveTextContent('file-upload.added');

      fireEvent.change(input, { target: { files: [new File(['b'], 'b.jpg', { type: 'image/jpeg' })] } });
      expect(liveRegion).toBeEmptyDOMElement();
      act(() => {
        jest.advanceTimersByTime(700);
      });
      expect(liveRegion).toHaveTextContent('file-upload.added');
    } finally {
      jest.useRealTimers();
    }
  });

  describe('showRestrictions', () => {
    it('shows the auto-generated restrictions hint by default', () => {
      render(<FileUpload {...defaultProps} />);
      expect(screen.getByText(/file-upload\.accept/)).toBeInTheDocument();
    });

    it('hides the restrictions hint when showRestrictions is false', () => {
      render(<FileUpload {...defaultProps} showRestrictions={false} />);
      expect(screen.queryByText(/file-upload\.accept/)).not.toBeInTheDocument();
    });

    it('updates the hint live when showRestrictions changes on a mounted field', () => {
      const { rerender } = render(<FileUpload {...defaultProps} showRestrictions />);
      expect(screen.getByText(/file-upload\.accept/)).toBeInTheDocument();

      rerender(<FileUpload {...defaultProps} showRestrictions={false} />);
      expect(screen.queryByText(/file-upload\.accept/)).not.toBeInTheDocument();
    });

    it('still renders rejection errors when the hint is hidden', async () => {
      render(<FileUpload {...defaultProps} showRestrictions={false} />);
      const input = screen.getByLabelText(/Upload files/i);
      fireEvent.change(input, { target: { files: [new File(['x'], 'bad.txt', { type: 'text/plain' })] } });

      await waitFor(() => expect(screen.getByText(/file-upload\.extension-rejected/)).toBeInTheDocument());
      expect(screen.queryByText(/file-upload\.accept/)).not.toBeInTheDocument();
    });
  });

  describe('single-file rejection observability', () => {
    it('fires onChange for a rejected single file so the parent can react', () => {
      const onChange = jest.fn();
      render(<FileUpload {...defaultProps} multiple={false} onChange={onChange} />);
      fireEvent.change(screen.getByLabelText(/Upload files/i), {
        target: { files: [new File(['x'], 'bad.txt', { type: 'text/plain' })] },
      });

      expect(onChange).toHaveBeenCalledWith([]);
      expect(screen.getByText(/file-upload\.extension-rejected/)).toBeInTheDocument();
    });

    it('keeps a previously-valid single file when a later invalid one is rejected', () => {
      const onChange = jest.fn();
      render(
        <FileUpload
          {...defaultProps}
          multiple={false}
          defaultFiles={[{ name: 'good.jpg', id: '1' }]}
          onChange={onChange}
        />
      );
      fireEvent.change(screen.getByLabelText(/Upload files/i), {
        target: { files: [new File(['x'], 'bad.txt', { type: 'text/plain' })] },
      });

      expect(onChange).toHaveBeenCalledWith([expect.objectContaining({ name: 'good.jpg' })]);
      expect(screen.getByText('good.jpg')).toBeInTheDocument();
    });
  });

  describe('hint, error and success', () => {
    const feedbackTexts = (container: HTMLElement) =>
      Array.from(container.querySelectorAll('[data-name="feedback-text"]')).map((node) => node.textContent);

    it('renders the validation message before the hint, combining the restrictions with hint', () => {
      const { container } = render(
        <FileUpload {...defaultProps} maxSize={undefined} accept=".pdf" hint="Own hint" error="Server error" />
      );

      expect(feedbackTexts(container)).toEqual(['Server error', 'file-upload.accept .pdf. Own hint']);
      expect(addButton()).toHaveAttribute('aria-invalid', 'true');
    });

    it('keeps the restrictions hint visible when the component rejects a file', () => {
      const { container } = render(<FileUpload {...defaultProps} maxSize={undefined} accept=".pdf" />);

      fireEvent.change(screen.getByLabelText(/Upload files/i), {
        target: { files: [new File(['x'], 'a.png', { type: 'image/png' })] },
      });

      expect(feedbackTexts(container)).toEqual(['file-upload.extension-rejected', 'file-upload.accept .pdf']);
    });

    it('shows success only while there is no error', () => {
      const { container, rerender } = render(<FileUpload {...defaultProps} success="Uploaded" />);
      expect(feedbackTexts(container)[0]).toBe('Uploaded');
      expect(container.querySelector('.tedi-file-upload--valid')).toBeInTheDocument();

      rerender(<FileUpload {...defaultProps} success="Uploaded" error="Failed" />);
      expect(screen.queryByText('Uploaded')).not.toBeInTheDocument();
      expect(screen.getByText('Failed')).toBeInTheDocument();
    });

    it('sets aria-invalid for an error passed through the deprecated helper', () => {
      render(<FileUpload {...defaultProps} helper={{ type: 'error', text: 'Required' }} />);
      expect(addButton()).toHaveAttribute('aria-invalid', 'true');
    });

    it('rejects files with the validator and reports the reason', () => {
      const onChange = jest.fn();
      render(
        <FileUpload
          {...defaultProps}
          accept={undefined}
          maxSize={undefined}
          onChange={onChange}
          validator={(file) => (file.size === 0 ? 'Empty file' : null)}
        />
      );

      fireEvent.change(screen.getByLabelText(/Upload files/i), {
        target: { files: [new File([], 'empty.png', { type: 'image/png' })] },
      });

      expect(onChange).toHaveBeenLastCalledWith([]);
      expect(screen.getByText(`Empty file: ${q('empty.png')}`)).toBeInTheDocument();
    });
  });
});
