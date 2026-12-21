import { fireEvent, render, screen } from '@testing-library/react';
import { act } from 'react';
import { toast, ToastContainerProps } from 'react-toastify';

import { LabelProvider } from '../../../providers/label-provider';
import { sendNotification, ToastContainer } from './toast';

import 'react-toastify/dist/ReactToastify.css';

const liveRegionSelector = '[role="alert"], [role="status"], [aria-live]:not([aria-live="off"])';

const renderContainer = (props?: ToastContainerProps) =>
  render(
    <LabelProvider locale="et">
      <ToastContainer {...props} />
    </LabelProvider>
  );

describe('Toast Component', () => {
  describe('announcements', () => {
    afterEach(() => {
      act(() => {
        toast.dismiss();
      });
    });

    test.each(['alert', 'status'] as const)(
      'exposes only title and message in a single %s live region',
      async (role) => {
        const { container } = renderContainer();

        act(() => {
          sendNotification({ title: 'Saved', children: 'Changes stored', role, onClose: jest.fn() });
        });

        const closeButton = await screen.findByRole('button', { name: 'Sulge' });
        const liveRegions = container.querySelectorAll(liveRegionSelector);

        expect(liveRegions).toHaveLength(1);
        expect(liveRegions[0]).toHaveAttribute('role', role);
        expect(liveRegions[0]).toHaveTextContent('Saved');
        expect(liveRegions[0]).toHaveTextContent('Changes stored');
        expect(closeButton.closest(liveRegionSelector)).toBeNull();
      }
    );

    test('keeps a custom action outside the live region', async () => {
      const { container } = renderContainer();

      act(() => {
        sendNotification({ title: 'Saved', children: 'Changes stored', action: <button>Undo</button> });
      });

      const action = await screen.findByRole('button', { name: 'Undo' });

      expect(container.querySelectorAll(liveRegionSelector)).toHaveLength(1);
      expect(action.closest(liveRegionSelector)).toBeNull();
    });

    test('renders the toast wrapper as a focusable group instead of a live region', async () => {
      const { container } = renderContainer();

      act(() => {
        sendNotification({ title: 'Saved', children: 'Changes stored' });
      });

      await screen.findByText('Saved');

      expect(container.querySelector('section.Toastify')).toHaveAttribute('aria-live', 'off');
      expect(container.querySelector('.Toastify__toast')).toHaveAttribute('role', 'group');
      expect(container.querySelector('.Toastify__toast')).toHaveAttribute('tabindex', '0');
    });

    test('keeps toasts sent through toast() as a group, not a live region', async () => {
      const { container } = renderContainer();

      act(() => {
        toast('Plain toast');
      });

      await screen.findByText('Plain toast');

      expect(container.querySelector('.Toastify__toast')).toHaveAttribute('role', 'group');
      expect(container.querySelectorAll(liveRegionSelector)).toHaveLength(0);
    });
  });

  describe('default role', () => {
    afterEach(() => {
      act(() => {
        toast.dismiss();
      });
    });

    test.each([
      ['danger', 'alert'],
      ['success', 'status'],
      ['info', 'status'],
      ['warning', 'status'],
    ] as const)('announces a %s toast as %s', async (type, role) => {
      renderContainer();

      act(() => {
        sendNotification({ type, title: 'Title', children: 'Message' });
      });

      expect(await screen.findByRole(role)).toHaveTextContent('Message');
    });

    test('lets an explicit role override the severity mapping', async () => {
      renderContainer();

      act(() => {
        sendNotification({ type: 'danger', title: 'Title', children: 'Message', role: 'status' });
      });

      expect(await screen.findByRole('status')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('closing and pausing', () => {
    afterEach(() => {
      act(() => {
        toast.dismiss();
      });
      jest.restoreAllMocks();
    });

    test('calls the consumer onClose and dismisses the toast when closed', async () => {
      const onClose = jest.fn();
      const dismiss = jest.spyOn(toast, 'dismiss');
      renderContainer();

      act(() => {
        sendNotification({ type: 'success', title: 'Saved', children: 'ok', onClose });
      });

      fireEvent.click(await screen.findByRole('button', { name: 'Sulge' }));

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(dismiss).toHaveBeenCalledTimes(1);
    });

    test('pauses the timer while focus is in the toast and resumes when it leaves', async () => {
      const pause = jest.spyOn(toast, 'pause');
      const play = jest.spyOn(toast, 'play');
      const { container } = renderContainer();

      act(() => {
        sendNotification({ type: 'info', title: 'Heads up', children: 'ok', onClose: jest.fn() });
      });

      const closeButton = await screen.findByRole('button', { name: 'Sulge' });
      const toastElement = container.querySelector('.Toastify__toast') as HTMLElement;

      fireEvent.focusIn(toastElement);
      expect(pause).toHaveBeenCalledTimes(1);

      fireEvent.focusOut(toastElement, { relatedTarget: closeButton });
      expect(play).not.toHaveBeenCalled();

      fireEvent.focusOut(closeButton, { relatedTarget: document.body });
      expect(play).toHaveBeenCalledTimes(1);
    });
  });

  describe('container label', () => {
    test('names the container region with the translated label', () => {
      renderContainer();

      expect(screen.getByRole('region', { name: 'Teavitused' })).toBeInTheDocument();
    });

    test('lets a consumer aria-label override the translated label', () => {
      renderContainer({ 'aria-label': 'Custom' });

      expect(screen.getByRole('region', { name: 'Custom' })).toBeInTheDocument();
    });
  });
});
