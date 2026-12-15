import { act, render, screen } from '@testing-library/react';
import { useContext } from 'react';

import { AccessibilityContext, AccessibilityProvider } from './accessibility-provider';

jest.mock('../../helpers/hooks/use-what-input', () => ({ useWhatInput: jest.fn() }));

const Controls = () => {
  const context = useContext(AccessibilityContext);
  return (
    <>
      <button onClick={() => context?.addLoader({ id: 'a', mountLabel: 'Saving', unmountLabel: 'Saved' })}>add</button>
      <button
        onClick={() => {
          context?.addLoader({ id: 'b', mountLabel: 'Loading', unmountLabel: 'Loaded' });
          context?.removeLoader('b');
        }}
      >
        add and remove
      </button>
      <button onClick={() => context?.removeLoader('a')}>remove</button>
      <button onClick={() => context?.addLoader({ id: 'c', mountLabel: 'Sending' })}>add silent</button>
      <button onClick={() => context?.removeLoader('c')}>remove silent</button>
    </>
  );
};

describe('AccessibilityProvider', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('moves a removed loader from the mount to the unmount announcement, then clears it', () => {
    render(
      <AccessibilityProvider>
        <Controls />
      </AccessibilityProvider>
    );

    act(() => screen.getByText('add').click());
    expect(screen.getByText('Saving')).toBeInTheDocument();

    act(() => screen.getByText('remove').click());
    expect(screen.queryByText('Saving')).not.toBeInTheDocument();
    expect(screen.getByText('Saved')).toBeInTheDocument();

    act(() => jest.advanceTimersByTime(1000));
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
  });

  it('removes a loader whose add has not committed yet', () => {
    render(
      <AccessibilityProvider>
        <Controls />
      </AccessibilityProvider>
    );

    act(() => screen.getByText('add and remove').click());
    expect(screen.queryByText('Loading')).not.toBeInTheDocument();
    expect(screen.getByText('Loaded')).toBeInTheDocument();

    act(() => jest.advanceTimersByTime(1000));
    expect(screen.queryByText('Loaded')).not.toBeInTheDocument();
  });

  it('leaves no unmount announcement for a loader without an unmount label', () => {
    const { container } = render(
      <AccessibilityProvider>
        <Controls />
      </AccessibilityProvider>
    );

    act(() => screen.getByText('add silent').click());
    act(() => screen.getByText('remove silent').click());
    act(() => screen.getByText('add silent').click());
    act(() => screen.getByText('remove silent').click());

    expect(container.querySelectorAll('.sr-only p')).toHaveLength(0);
  });
});
