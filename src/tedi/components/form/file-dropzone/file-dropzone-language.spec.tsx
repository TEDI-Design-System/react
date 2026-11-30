import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';

import { LabelProvider } from '../../../providers/label-provider';
import FileDropzone from './file-dropzone';

// The icon-only tooltip opens on hover only off touch devices, and jsdom is not one.
jest.mock('../../../helpers/hooks/use-is-touch-device', () => ({
  useIsTouchDevice: () => false,
}));

describe('FileDropzone rejection summary after a language switch', () => {
  it('rewrites the error naming a discarded file', async () => {
    const Field = ({ locale }: { locale: 'et' | 'en' }) => (
      <LabelProvider locale={locale}>
        <FileDropzone id="lang" name="file" multiple maxSize={2} />
      </LabelProvider>
    );
    const big = new File(['a'.repeat(10)], 'big.pdf', { type: 'application/pdf' });

    const { rerender } = render(<Field locale="et" />);
    fireEvent.drop(screen.getByRole('button', { name: /Lohista/ }), {
      dataTransfer: {
        files: [big],
        items: [{ kind: 'file', type: big.type, getAsFile: () => big }],
        types: ['Files'],
      },
    });

    await waitFor(() => expect(screen.getByText(/^Fail 'big\.pdf' on liiga suur$/)).toBeInTheDocument());

    rerender(<Field locale="en" />);

    expect(screen.getByText(/^File 'big\.pdf' is too large$/)).toBeInTheDocument();
  });
});
