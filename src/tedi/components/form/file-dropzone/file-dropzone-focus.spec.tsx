import { act, fireEvent, render, screen } from '@testing-library/react';
import React from 'react';

import { FileUploadFile } from '../../../helpers/hooks/use-file-upload';
import FileDropzone from './file-dropzone';

jest.mock('../../../providers/label-provider', () => ({
  useLabels: () => ({ getLabel: (key: string, ...args: string[]) => [key, ...args].join(' ') }),
}));
// The icon-only tooltip opens on hover only off touch devices, and jsdom is not one.
jest.mock('../../../helpers/hooks/use-is-touch-device', () => ({
  useIsTouchDevice: () => false,
}));

const files: FileUploadFile[] = [
  { id: '1', name: 'a.pdf' },
  { id: '2', name: 'b.pdf' },
  { id: '3', name: 'c.pdf' },
];

const removeButton = (name: string) => screen.getByRole('button', { name: `remove ${name}` });
const zone = () => screen.getByRole('button', { name: /file-dropzone.instructions/ });

describe('FileDropzone focus after removing a file', () => {
  it('moves to the next row, so several files can be removed in a row', () => {
    render(<FileDropzone id="focus" name="file" multiple defaultFiles={files} />);

    fireEvent.click(removeButton('b.pdf'));

    expect(screen.queryByText('b.pdf')).not.toBeInTheDocument();
    expect(removeButton('c.pdf')).toHaveFocus();
  });

  it('moves to the first control of the next row, which may be a custom action', () => {
    render(
      <FileDropzone
        id="focus"
        name="file"
        multiple
        defaultFiles={files}
        attachmentProps={{ actions: <button type="button">Download</button> }}
      />
    );

    fireEvent.click(removeButton('a.pdf'));

    expect(screen.getAllByRole('button', { name: 'Download' })[0]).toHaveFocus();
  });

  it('moves to the previous row when the last file is removed', () => {
    render(<FileDropzone id="focus" name="file" multiple defaultFiles={files} />);

    fireEvent.click(removeButton('c.pdf'));

    expect(removeButton('b.pdf')).toHaveFocus();
  });

  it('follows the rendered order, where rejected files lead the list', () => {
    render(
      <FileDropzone
        id="focus"
        name="file"
        multiple
        defaultFiles={[...files, { id: '4', name: 'bad.png', isValid: false }]}
      />
    );

    fireEvent.click(removeButton('a.pdf'));

    expect(removeButton('b.pdf')).toHaveFocus();
  });

  it('moves to the dropzone when the last file is removed', () => {
    render(<FileDropzone id="focus" name="file" defaultFiles={[files[0]]} />);

    fireEvent.click(removeButton('a.pdf'));

    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(zone()).toHaveFocus();
  });

  describe('when a controlled list removes the file later', () => {
    const LateRemoval = () => {
      const [list, setList] = React.useState(files);

      return (
        <>
          <input aria-label="Other" />
          <FileDropzone
            id="focus"
            name="file"
            multiple
            files={list}
            onChange={(next) => setTimeout(() => setList(next), 50)}
          />
        </>
      );
    };

    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('leaves the focus where the user has moved it', () => {
      render(<LateRemoval />);

      fireEvent.click(removeButton('b.pdf'));
      screen.getByLabelText('Other').focus();
      act(() => {
        jest.advanceTimersByTime(50);
      });

      expect(screen.queryByText('b.pdf')).not.toBeInTheDocument();
      expect(screen.getByLabelText('Other')).toHaveFocus();
    });

    it('still restores the focus when it was lost with the row', () => {
      render(<LateRemoval />);

      removeButton('b.pdf').focus();
      fireEvent.click(removeButton('b.pdf'));
      act(() => {
        jest.advanceTimersByTime(50);
      });

      expect(removeButton('c.pdf')).toHaveFocus();
    });
  });

  const withoutIds: FileUploadFile[] = files.map(({ name }) => ({ name }));

  it.each([
    ['with ids', files],
    ['without ids', withoutIds],
  ])('restores the focus when a controlled list re-renders before the file leaves, %s', (_, initial) => {
    jest.useFakeTimers();

    // The parent first writes the list back as copies, with the file still in it, then drops it.
    const TwoStepRemoval = () => {
      const [list, setList] = React.useState(initial);

      return (
        <FileDropzone
          id="focus"
          name="file"
          multiple
          files={list}
          onChange={(next) => {
            setList((current) => current.map((file) => ({ ...file })));
            setTimeout(() => setList(next), 50);
          }}
        />
      );
    };

    try {
      render(<TwoStepRemoval />);

      removeButton('b.pdf').focus();
      fireEvent.click(removeButton('b.pdf'));
      act(() => {
        jest.advanceTimersByTime(50);
      });

      expect(screen.queryByText('b.pdf')).not.toBeInTheDocument();
      expect(removeButton('c.pdf')).toHaveFocus();
    } finally {
      jest.useRealTimers();
    }
  });

  it('leaves the focus alone when a controlled list keeps the file', () => {
    render(<FileDropzone id="focus" name="file" multiple files={files} onChange={jest.fn()} />);

    removeButton('b.pdf').focus();
    fireEvent.click(removeButton('b.pdf'));

    expect(removeButton('b.pdf')).toHaveFocus();
  });
});
