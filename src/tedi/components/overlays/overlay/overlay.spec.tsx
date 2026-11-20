import { act, fireEvent, render, screen } from '@testing-library/react';
import { useContext } from 'react';

import * as helpers from '../../../helpers';
import { useLabels } from '../../../providers/label-provider';
import { StyleProvider } from '../../../providers/style-provider/style-provider';
import { Icon } from '../../base/icon/icon';
import Button from '../../buttons/button/button';
import { Modal } from '../modal/modal';
import Overlay, { OverlayContext } from './overlay';

jest.mock('../../../providers/label-provider', () => ({
  useLabels: jest.fn(() => ({
    getLabel: jest.fn((key) => `Mocked Label for ${key}`),
  })),
}));

jest.mock('../../../helpers', () => ({
  ...jest.requireActual('../../../helpers'),
  useIsTouchDevice: jest.fn(),
  useIsMounted: jest.fn(() => true),
}));

describe('Overlay component', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('applies class names correctly for overlay components', () => {
    render(
      <Overlay arrowDimensions={{ width: 34, height: 17 }}>
        <Overlay.Trigger className="custom-class">Trigger Text</Overlay.Trigger>
        <Overlay.Content classNames={{ content: 'custom-content', arrow: 'custom-arrow' }}>Content</Overlay.Content>
      </Overlay>
    );
    const trigger = screen.getByText('Trigger Text');

    expect(trigger).toHaveClass('tedi-overlay__trigger');
    expect(trigger).toHaveClass('tedi-overlay__trigger--text');
    expect(trigger).toHaveClass('custom-class');

    fireEvent.mouseEnter(trigger);
    const content = screen.getByTestId('overlay-content');
    const arrow = screen.getByTestId('overlay-arrow');

    expect(content).toHaveClass('custom-content');
    expect(arrow).toHaveClass('custom-arrow');
  });

  it('renders no arrow without arrowDimensions', () => {
    render(
      <Overlay>
        <Overlay.Trigger>Trigger Text</Overlay.Trigger>
        <Overlay.Content>Content</Overlay.Content>
      </Overlay>
    );
    fireEvent.mouseEnter(screen.getByText('Trigger Text'));

    expect(screen.getByTestId('overlay-content')).toBeInTheDocument();
    expect(screen.queryByTestId('overlay-arrow')).not.toBeInTheDocument();
  });

  it('applies correct aria attributes when child is an Icon', () => {
    const { getLabel } = useLabels();

    render(
      <Overlay>
        <Overlay.Trigger>
          <Icon name="search" />
        </Overlay.Trigger>
        <Overlay.Content>Content</Overlay.Content>
      </Overlay>
    );
    expect(screen.getByRole('img')).toHaveAttribute('aria-label', getLabel('tooltip.icon-trigger'));
  });

  it('does not apply aria attributes when child is not an Icon', () => {
    const { getLabel } = useLabels();

    render(
      <Overlay>
        <Overlay.Trigger>
          <Button>Trigger</Button>
        </Overlay.Trigger>
        <Overlay.Content>Content</Overlay.Content>
      </Overlay>
    );
    expect(screen.getByText('Trigger')).not.toHaveAttribute('aria-label', getLabel('tooltip.icon-trigger'));
  });

  it('should provide default values for getReferenceProps and getFloatingProps', () => {
    const TestComponent = () => {
      const context = useContext(OverlayContext);
      const referenceProps = context.getReferenceProps();
      const floatingProps = context.getFloatingProps();

      return (
        <div data-testid="test-component">
          <div data-testid="reference-props">{JSON.stringify(referenceProps)}</div>
          <div data-testid="floating-props">{JSON.stringify(floatingProps)}</div>
        </div>
      );
    };

    const { getByTestId } = render(<TestComponent />);

    expect(JSON.parse(getByTestId('reference-props').textContent!)).toEqual({});
    expect(JSON.parse(getByTestId('floating-props').textContent!)).toEqual({});
  });

  it('should set openWith to click for touch devices', () => {
    (helpers.useIsTouchDevice as jest.Mock).mockReturnValue(true);

    render(
      <Overlay>
        <Overlay.Trigger>Trigger</Overlay.Trigger>
        <Overlay.Content>Content</Overlay.Content>
      </Overlay>
    );

    const trigger = screen.getByText('Trigger');
    fireEvent.click(trigger);

    const content = screen.getByTestId('overlay-content');
    expect(content).toBeInTheDocument();
  });

  it('should set openWith to hover for non-touch devices', () => {
    (helpers.useIsTouchDevice as jest.Mock).mockReturnValue(false);

    render(
      <Overlay>
        <Overlay.Trigger>Trigger</Overlay.Trigger>
        <Overlay.Content>Content</Overlay.Content>
      </Overlay>
    );

    const trigger = screen.getByText('Trigger');
    fireEvent.mouseEnter(trigger);

    const content = screen.getByTestId('overlay-content');
    expect(content).toBeInTheDocument();
  });

  it('should handle controlled state with onToggle', () => {
    const onToggleMock = jest.fn();

    render(
      <Overlay open={false} onToggle={onToggleMock} openWith="click">
        <Overlay.Trigger>Trigger</Overlay.Trigger>
        <Overlay.Content>Content</Overlay.Content>
      </Overlay>
    );

    fireEvent.click(screen.getByText('Trigger'));
    expect(onToggleMock).toHaveBeenCalledWith(true);
  });

  it('does not stay open after a click while hovering (hover mode)', async () => {
    render(
      <Overlay>
        <Overlay.Trigger>Trigger</Overlay.Trigger>
        <Overlay.Content>Content</Overlay.Content>
      </Overlay>
    );

    const trigger = screen.getByText('Trigger');

    await act(async () => {
      fireEvent.mouseEnter(trigger);
    });
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(trigger);
    });
    await act(async () => {
      fireEvent.mouseLeave(trigger);
    });

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  describe('Overlay scroll locking', () => {
    afterEach(() => {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    });

    it('should lock scrolling and set body overflow to scroll when page has a scrollbar', async () => {
      Object.defineProperty(document.documentElement, 'scrollHeight', {
        value: window.innerHeight + 100,
        configurable: true,
      });

      render(
        <Overlay scrollLock>
          <Overlay.Trigger>Trigger</Overlay.Trigger>
          <Overlay.Content>Content</Overlay.Content>
        </Overlay>
      );

      const trigger = screen.getByText('Trigger');

      await act(async () => {
        fireEvent.mouseEnter(trigger);
      });

      expect(document.documentElement.style.overflow).toBe('hidden');
      expect(document.body.style.overflow).toBe('scroll');

      await act(async () => {
        fireEvent.mouseLeave(trigger);
      });

      expect(document.documentElement.style.overflow).toBe('');
      expect(document.body.style.overflow).toBe('');
    });

    it('should lock the StyleProvider scroll container instead of the document', async () => {
      const scrollContainer = document.createElement('div');

      render(
        <StyleProvider scrollContainer={scrollContainer}>
          <Overlay scrollLock>
            <Overlay.Trigger>Trigger</Overlay.Trigger>
            <Overlay.Content>Content</Overlay.Content>
          </Overlay>
        </StyleProvider>
      );

      const trigger = screen.getByText('Trigger');

      await act(async () => {
        fireEvent.mouseEnter(trigger);
      });

      expect(scrollContainer.style.overflow).toBe('hidden');
      expect(document.documentElement.style.overflow).toBe('');
      expect(document.body.style.overflow).toBe('');

      await act(async () => {
        fireEvent.mouseLeave(trigger);
      });

      expect(scrollContainer.style.overflow).toBe('');
    });

    it('should release the document lock when the scroll container is set while the overlay is open', () => {
      const scrollContainer = document.createElement('div');
      const overlay = (
        <Overlay open onToggle={jest.fn()} scrollLock>
          <Overlay.Trigger>Trigger</Overlay.Trigger>
          <Overlay.Content>Content</Overlay.Content>
        </Overlay>
      );

      const { rerender, unmount } = render(<StyleProvider>{overlay}</StyleProvider>);
      expect(document.documentElement.style.overflow).toBe('hidden');

      rerender(<StyleProvider scrollContainer={scrollContainer}>{overlay}</StyleProvider>);
      expect(document.documentElement.style.overflow).toBe('');
      expect(scrollContainer.style.overflow).toBe('hidden');

      unmount();
      expect(scrollContainer.style.overflow).toBe('');
      expect(document.documentElement.style.overflow).toBe('');
    });

    it('should keep the document locked until the last overlapping overlay closes', () => {
      const overlay = (open: boolean) => (
        <Overlay open={open} onToggle={jest.fn()} scrollLock>
          <Overlay.Trigger>Trigger</Overlay.Trigger>
          <Overlay.Content>Content</Overlay.Content>
        </Overlay>
      );
      const Both = ({ a, b }: { a: boolean; b: boolean }) => (
        <>
          {overlay(a)}
          {overlay(b)}
        </>
      );

      const { rerender } = render(<Both a b={false} />);
      rerender(<Both a b />);
      expect(document.documentElement.style.overflow).toBe('hidden');

      rerender(<Both a={false} b />);
      expect(document.documentElement.style.overflow).toBe('hidden');

      rerender(<Both a={false} b={false} />);
      expect(document.documentElement.style.overflow).toBe('');
    });

    it('should release the document lock when the overlay unmounts while open', () => {
      const { unmount } = render(
        <Overlay open onToggle={jest.fn()} scrollLock>
          <Overlay.Trigger>Trigger</Overlay.Trigger>
          <Overlay.Content>Content</Overlay.Content>
        </Overlay>
      );
      expect(document.documentElement.style.overflow).toBe('hidden');

      unmount();
      expect(document.documentElement.style.overflow).toBe('');
    });

    describe.each([
      ['modal then overlay', ['modal', 'overlay']],
      ['overlay then modal', ['overlay', 'modal']],
    ])('with a modal and a scroll-locking overlay closed in the order %s', (_name, closeOrder) => {
      it('leaves the body scrollable once both are closed', () => {
        Object.defineProperty(document.documentElement, 'scrollHeight', {
          value: window.innerHeight + 100,
          configurable: true,
        });

        const Harness = ({ modalOpen, overlayOpen }: { modalOpen: boolean; overlayOpen: boolean }) => (
          <>
            <Modal open={modalOpen} onToggle={jest.fn()}>
              <Modal.Content>
                <Modal.Header title="Title" />
              </Modal.Content>
            </Modal>
            <Overlay open={overlayOpen} onToggle={jest.fn()} scrollLock>
              <Overlay.Trigger>Trigger</Overlay.Trigger>
              <Overlay.Content>Content</Overlay.Content>
            </Overlay>
          </>
        );

        const view = render(<Harness modalOpen overlayOpen={false} />);
        view.rerender(<Harness modalOpen overlayOpen />);

        const state = { modalOpen: true, overlayOpen: true };
        closeOrder.forEach((name) => {
          if (name === 'modal') state.modalOpen = false;
          else state.overlayOpen = false;
          view.rerender(<Harness {...state} />);
        });

        expect(document.body.style.overflow).toBe('');
        expect(document.documentElement.style.overflow).toBe('');
      });
    });

    it('should lock scrolling and not modify body overflow when page has no scrollbar', async () => {
      Object.defineProperty(document.documentElement, 'scrollHeight', {
        value: window.innerHeight,
        configurable: true,
      });

      render(
        <Overlay scrollLock>
          <Overlay.Trigger>Trigger</Overlay.Trigger>
          <Overlay.Content>Content</Overlay.Content>
        </Overlay>
      );

      const trigger = screen.getByText('Trigger');

      await act(async () => {
        fireEvent.mouseEnter(trigger);
      });

      expect(document.documentElement.style.overflow).toBe('hidden');
      expect(document.body.style.overflow).toBe('');

      await act(async () => {
        fireEvent.mouseLeave(trigger);
      });

      expect(document.documentElement.style.overflow).toBe('');
      expect(document.body.style.overflow).toBe('');
    });
  });

  it('does NOT add aria-label when child is valid element but NOT an Icon (cloneElement path)', () => {
    const { getLabel } = useLabels();

    render(
      <Overlay>
        <Overlay.Trigger>
          <span data-testid="span-child">Hover me</span>
        </Overlay.Trigger>
        <Overlay.Content>Content</Overlay.Content>
      </Overlay>
    );

    const span = screen.getByTestId('span-child');

    expect(span).toHaveAttribute('tabindex', '0');
    expect(span).not.toHaveAttribute('aria-label');
    expect(span).not.toHaveAttribute('aria-label', getLabel('tooltip.icon-trigger'));
  });

  it('removes aria-describedby when tooltip is closed', async () => {
    render(
      <Overlay role="tooltip">
        <Overlay.Trigger>
          <div data-testid="div-trigger">Trigger div</div>
        </Overlay.Trigger>
        <Overlay.Content>Hidden tooltip</Overlay.Content>
      </Overlay>
    );

    const trigger = screen.getByTestId('div-trigger');
    expect(trigger).not.toHaveAttribute('aria-describedby');

    await act(async () => {
      fireEvent.mouseEnter(trigger);
    });

    expect(trigger).toHaveAttribute('aria-describedby');

    await act(async () => {
      fireEvent.mouseLeave(trigger);
    });

    expect(trigger).not.toHaveAttribute('aria-describedby');
  });

  describe('hidden trigger', () => {
    const renderOpenOverlay = (onToggle?: () => void) =>
      render(
        <div data-testid="wrapper">
          <Overlay defaultOpen openWith="click" onToggle={onToggle}>
            <Overlay.Trigger>
              <button>Open</button>
            </Overlay.Trigger>
            <Overlay.Content>Content</Overlay.Content>
          </Overlay>
        </div>
      );

    const resize = () => act(async () => void window.dispatchEvent(new Event('resize')));

    it('closes an open overlay when its trigger gets hidden by a `display: none` ancestor', async () => {
      const onToggle = jest.fn();
      renderOpenOverlay(onToggle);
      expect(screen.getByTestId('overlay-content')).toBeInTheDocument();

      screen.getByTestId('wrapper').style.display = 'none';
      await resize();

      expect(screen.queryByTestId('overlay-content')).not.toBeInTheDocument();
      expect(onToggle).toHaveBeenCalledWith(false);
    });

    it('reports a hidden trigger once while the consumer keeps the overlay open, and again if it is hidden anew', async () => {
      const onToggle = jest.fn();
      render(
        <div data-testid="wrapper">
          <Overlay open onToggle={onToggle} openWith="click">
            <Overlay.Trigger>
              <button>Open</button>
            </Overlay.Trigger>
            <Overlay.Content>Content</Overlay.Content>
          </Overlay>
        </div>
      );
      const wrapper = screen.getByTestId('wrapper');
      const closes = () => onToggle.mock.calls.filter(([open]) => open === false).length;

      wrapper.style.display = 'none';
      await resize();
      await resize();
      await resize();
      expect(screen.getByTestId('overlay-content')).toBeInTheDocument();
      expect(closes()).toBe(1);

      wrapper.style.display = 'block';
      await resize();
      wrapper.style.display = 'none';
      await resize();
      expect(closes()).toBe(2);
    });

    it('stays open when its trigger is inside a `display: contents` ancestor', async () => {
      renderOpenOverlay();

      screen.getByTestId('wrapper').style.display = 'contents';
      await resize();

      expect(screen.getByTestId('overlay-content')).toBeInTheDocument();
    });

    it('stays open on resize when the trigger is not hidden', async () => {
      renderOpenOverlay();

      await resize();

      expect(screen.getByTestId('overlay-content')).toBeInTheDocument();
    });
  });
});
