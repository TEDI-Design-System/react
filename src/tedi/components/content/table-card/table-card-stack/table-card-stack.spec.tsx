import { render, screen } from '@testing-library/react';

import { useBreakpointProps } from '../../../../helpers';
import { TableCard } from '../table-card';
import { TableCardStack } from './table-card-stack';

import '@testing-library/jest-dom';

jest.mock('../../../../helpers', () => ({
  ...jest.requireActual('../../../../helpers'),
  useBreakpointProps: jest.fn(),
}));

beforeEach(() => {
  (useBreakpointProps as jest.Mock).mockReturnValue({
    getCurrentBreakpointProps: (props: unknown) => props,
  });
});

describe('TableCardStack', () => {
  it('renders its cards as direct children', () => {
    const { container } = render(
      <TableCardStack>
        <TableCard title="Meelis Mägi" selectable rows={[{ label: 'Vanus', value: '23' }]} />
        <TableCard title="Madis Tamm" selectable rows={[{ label: 'Vanus', value: '12' }]} />
      </TableCardStack>
    );

    const stack = container.firstElementChild as HTMLElement;

    expect(stack).toHaveClass('tedi-table-card-stack');
    expect(Array.from(stack.children)).toEqual([
      screen.getByText('Meelis Mägi').closest('[data-name="card"]'),
      screen.getByText('Madis Tamm').closest('[data-name="card"]'),
    ]);
  });

  it('appends a custom class name', () => {
    const { container } = render(
      <TableCardStack className="custom">
        <TableCard rows={[]} />
      </TableCardStack>
    );

    expect(container.firstElementChild).toHaveClass('tedi-table-card-stack', 'custom');
  });
});
