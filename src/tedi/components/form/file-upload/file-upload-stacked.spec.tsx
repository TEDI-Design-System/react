import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';

import { useBreakpoint } from '../../../helpers';
import FileUpload from './file-upload';

import '@testing-library/jest-dom';

jest.mock('../../../helpers', () => ({
  ...jest.requireActual('../../../helpers'),
  useBreakpoint: jest.fn(),
}));

jest.mock('../../../providers/label-provider', () => ({
  useLabels: () => ({ getLabel: jest.fn((key) => key) }),
}));

const addButton = () => screen.getByRole('button', { name: /file-upload.add/ });

describe('FileUpload add button size', () => {
  it.each(['default', 'small'] as const)('is the default button below md in a %s field', (size) => {
    (useBreakpoint as jest.Mock).mockReturnValue('sm');
    render(<FileUpload id="stacked" name="stacked" label="Files" size={size} />);

    expect(addButton()).not.toHaveClass('tedi-btn--small');
  });

  it.each(['default', 'small'] as const)('is the small button from md up in a %s field', (size) => {
    (useBreakpoint as jest.Mock).mockReturnValue('md');
    render(<FileUpload id="inline" name="inline" label="Files" size={size} />);

    expect(addButton()).toHaveClass('tedi-btn--small');
  });
});

describe('FileUpload clear button', () => {
  it('is an icon button from md up, which clears the files and moves focus to the add button', () => {
    (useBreakpoint as jest.Mock).mockReturnValue('md');
    render(<FileUpload id="inline" name="inline" label="Files" defaultFiles={[{ id: '1', name: 'a.pdf' }]} />);

    fireEvent.click(screen.getByRole('button', { name: 'remove' }));

    expect(screen.queryByText('a.pdf')).not.toBeInTheDocument();
    expect(addButton()).toHaveFocus();
  });
});
