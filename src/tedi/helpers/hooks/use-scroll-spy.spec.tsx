import { act, renderHook } from '@testing-library/react';

import { useScrollSpy, type UseScrollSpyOptions } from './use-scroll-spy';

type ObserverCallback = (entries: Array<{ target: Element; isIntersecting: boolean }>) => void;

const observers: MockIntersectionObserver[] = [];

class MockIntersectionObserver {
  readonly observed: Element[] = [];
  readonly disconnect = jest.fn();

  constructor(readonly callback: ObserverCallback, readonly options: IntersectionObserverInit) {
    observers.push(this);
  }

  observe(element: Element): void {
    this.observed.push(element);
  }

  fire(states: Record<string, boolean>): void {
    act(() =>
      this.callback(
        Object.entries(states).map(([id, isIntersecting]) => ({
          target: document.getElementById(id) as Element,
          isIntersecting,
        }))
      )
    );
  }
}

const IDS = ['one', 'two', 'three'];

const rect = (top: number): DOMRect =>
  ({ top, bottom: top + 100, left: 0, right: 0, width: 0, height: 100, x: 0, y: top, toJSON: () => ({}) } as DOMRect);

const lastObserver = (): MockIntersectionObserver => observers[observers.length - 1];

const setDocumentScroll = (scrollY: number, scrollHeight: number): void => {
  Object.defineProperty(window, 'scrollY', { value: scrollY, configurable: true });
  // Taller than `clientHeight`, as with a horizontal scrollbar.
  Object.defineProperty(window, 'innerHeight', { value: 515, configurable: true });
  Object.defineProperty(document.documentElement, 'clientHeight', { value: 500, configurable: true });
  Object.defineProperty(document.documentElement, 'scrollHeight', { value: scrollHeight, configurable: true });
};

const renderSpy = (options: Partial<UseScrollSpyOptions> = {}) =>
  renderHook((props: UseScrollSpyOptions) => useScrollSpy(props), { initialProps: { ids: IDS, ...options } });

describe('useScrollSpy', () => {
  const originalObserver = window.IntersectionObserver;

  beforeEach(() => {
    observers.length = 0;
    window.IntersectionObserver = MockIntersectionObserver as unknown as typeof IntersectionObserver;
    window.scrollTo = jest.fn();
    setDocumentScroll(0, 5000);
    IDS.forEach((id) => {
      const section = document.createElement('section');
      section.id = id;
      document.body.appendChild(section);
    });
  });

  afterEach(() => {
    window.IntersectionObserver = originalObserver;
    document.body.innerHTML = '';
    jest.useRealTimers();
  });

  it('starts with the first id active', () => {
    const { result } = renderSpy();
    expect(result.current.activeId).toBe('one');
  });

  it('observes every section against the window, inset by the offset', () => {
    renderSpy({ offset: 64 });
    const observer = lastObserver();
    expect(observer.observed.map((el) => el.id)).toEqual(IDS);
    expect(observer.options).toEqual({ root: null, rootMargin: '-64px 0px -55% 0px' });
  });

  it('makes the first id active once ids that started empty are set', () => {
    const { result, rerender } = renderSpy({ ids: [] });
    expect(result.current.activeId).toBeUndefined();

    rerender({ ids: IDS });
    expect(result.current.activeId).toBe('one');
  });

  it('falls back to the first id when the active one is removed', () => {
    const { result, rerender } = renderSpy();
    lastObserver().fire({ three: true });
    expect(result.current.activeId).toBe('three');

    rerender({ ids: ['one', 'two'] });
    expect(result.current.activeId).toBe('one');
  });

  it('keeps the first section active on a page too short to scroll', () => {
    setDocumentScroll(0, 400);
    const { result } = renderSpy();
    lastObserver().fire({ one: true, two: true, three: true });
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(result.current.activeId).toBe('one');
  });

  it('keeps the first section active in a container too short to scroll', () => {
    const { result } = renderSpy({ scrollContainer: document.createElement('div') });
    lastObserver().fire({ one: true, two: true });
    expect(result.current.activeId).toBe('one');
  });

  it.each([-8, NaN])('treats an offset of %p as 0', (offset) => {
    renderSpy({ offset });
    expect(lastObserver().options.rootMargin).toBe('-0px 0px -55% 0px');
  });

  it('makes the first visible section active, in document order', () => {
    const { result } = renderSpy();
    lastObserver().fire({ two: true, three: true });
    expect(result.current.activeId).toBe('two');

    lastObserver().fire({ two: false });
    expect(result.current.activeId).toBe('three');
  });

  it('keeps the active id while no section is visible', () => {
    const { result } = renderSpy();
    lastObserver().fire({ two: true });
    lastObserver().fire({ two: false });
    expect(result.current.activeId).toBe('two');
  });

  it('makes the last section active at the bottom of the page', () => {
    const { result } = renderSpy();
    setDocumentScroll(4500, 5000);
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(result.current.activeId).toBe('three');
  });

  it('follows a scroll container instead of the window', () => {
    const container = document.createElement('div');
    Object.defineProperty(container, 'clientHeight', { value: 200, configurable: true });
    Object.defineProperty(container, 'scrollHeight', { value: 1000, configurable: true });
    const { result } = renderSpy({ scrollContainer: container });
    expect(lastObserver().options.root).toBe(container);

    container.scrollTop = 800;
    act(() => {
      container.dispatchEvent(new Event('scroll'));
    });
    expect(result.current.activeId).toBe('three');
  });

  it('waits while the scroll container is null and re-observes when it changes', () => {
    const { rerender } = renderSpy({ scrollContainer: null });
    expect(observers).toHaveLength(0);

    const container = document.createElement('div');
    rerender({ ids: IDS, scrollContainer: container });
    expect(observers).toHaveLength(1);

    rerender({ ids: IDS, scrollContainer: undefined });
    expect(observers[0].disconnect).toHaveBeenCalled();
    expect(lastObserver().options.root).toBeNull();
  });

  it('re-observes when the offset changes', () => {
    const { rerender } = renderSpy();
    rerender({ ids: IDS, offset: 48 });
    expect(observers[0].disconnect).toHaveBeenCalled();
    expect(lastObserver().options.rootMargin).toBe('-48px 0px -55% 0px');
  });

  it('re-observes when the ids change', () => {
    const { rerender } = renderSpy();
    rerender({ ids: ['one', 'two'] });
    expect(observers[0].disconnect).toHaveBeenCalled();
    expect(lastObserver().observed.map((el) => el.id)).toEqual(['one', 'two']);
  });

  it('does not re-observe when given an equal ids array', () => {
    const { rerender } = renderSpy();
    rerender({ ids: [...IDS] });
    expect(observers).toHaveLength(1);
  });

  it('does nothing without IntersectionObserver', () => {
    window.IntersectionObserver = undefined as unknown as typeof IntersectionObserver;
    const { result } = renderSpy();
    expect(result.current.activeId).toBe('one');
    expect(observers).toHaveLength(0);
  });

  it('disconnects and stops listening on unmount', () => {
    const removeListener = jest.spyOn(window, 'removeEventListener');
    const { unmount } = renderSpy();
    const observer = lastObserver();
    unmount();
    expect(observer.disconnect).toHaveBeenCalled();
    expect(removeListener).toHaveBeenCalledWith('scroll', expect.any(Function));
    removeListener.mockRestore();
  });

  describe('scrollToSection', () => {
    it('makes the section active and smooth-scrolls the window to it, minus the offset', () => {
      setDocumentScroll(100, 5000);
      (document.getElementById('three') as HTMLElement).getBoundingClientRect = () => rect(900);
      const { result } = renderSpy({ offset: 40 });

      act(() => result.current.scrollToSection('three'));

      expect(result.current.activeId).toBe('three');
      expect(window.scrollTo).toHaveBeenCalledWith({ top: 960, behavior: 'smooth' });
    });

    it('scrolls the scroll container when one is given', () => {
      const container = document.createElement('div');
      container.scrollTop = 50;
      container.scrollTo = jest.fn();
      container.getBoundingClientRect = () => rect(100);
      (document.getElementById('two') as HTMLElement).getBoundingClientRect = () => rect(400);
      const { result } = renderSpy({ scrollContainer: container, offset: 32 });

      act(() => result.current.scrollToSection('two'));

      expect(container.scrollTo).toHaveBeenCalledWith({ top: 318, behavior: 'smooth' });
      expect(window.scrollTo).not.toHaveBeenCalled();
    });

    it('clears the pending hold on unmount', () => {
      jest.useFakeTimers();
      const { result, unmount } = renderSpy();
      act(() => result.current.scrollToSection('two'));
      const pending = jest.getTimerCount();

      unmount();
      expect(jest.getTimerCount()).toBe(pending - 1);
    });

    it('holds the clicked section until the scroll settles', () => {
      jest.useFakeTimers();
      const { result } = renderSpy();

      act(() => result.current.scrollToSection('three'));
      lastObserver().fire({ two: true });
      expect(result.current.activeId).toBe('three');

      // Each scroll event while smooth-scrolling extends the hold.
      act(() => {
        jest.advanceTimersByTime(80);
        window.dispatchEvent(new Event('scroll'));
        jest.advanceTimersByTime(80);
      });
      lastObserver().fire({ two: true });
      expect(result.current.activeId).toBe('three');

      act(() => {
        jest.advanceTimersByTime(100);
      });
      lastObserver().fire({ two: true });
      expect(result.current.activeId).toBe('two');
    });

    it('rechecks the active section when the scroll is interrupted', () => {
      jest.useFakeTimers();
      (document.getElementById('three') as HTMLElement).getBoundingClientRect = () => rect(900);
      const { result } = renderSpy();

      act(() => result.current.scrollToSection('three'));
      setDocumentScroll(300, 5000);
      window.dispatchEvent(new Event('scroll'));
      lastObserver().fire({ two: true });
      expect(result.current.activeId).toBe('three');

      act(() => {
        jest.advanceTimersByTime(100);
      });
      expect(result.current.activeId).toBe('two');
    });

    it('keeps the clicked section when the scroll reaches it', () => {
      jest.useFakeTimers();
      (document.getElementById('three') as HTMLElement).getBoundingClientRect = () => rect(900);
      const { result } = renderSpy();

      act(() => result.current.scrollToSection('three'));
      setDocumentScroll(900, 5000);
      window.dispatchEvent(new Event('scroll'));
      lastObserver().fire({ two: true });

      act(() => {
        jest.advanceTimersByTime(100);
      });
      expect(result.current.activeId).toBe('three');
    });

    it('keeps the clicked section when the scroll area ends before it', () => {
      jest.useFakeTimers();
      (document.getElementById('two') as HTMLElement).getBoundingClientRect = () => rect(4800);
      const { result } = renderSpy();

      act(() => result.current.scrollToSection('two'));
      setDocumentScroll(4500, 5000);
      window.dispatchEvent(new Event('scroll'));

      act(() => {
        jest.advanceTimersByTime(100);
      });
      expect(result.current.activeId).toBe('two');
    });

    it('releases the hold when the scroll container changes', () => {
      const { result, rerender } = renderSpy();
      act(() => result.current.scrollToSection('three'));

      rerender({ ids: IDS, scrollContainer: document.createElement('div') });
      lastObserver().fire({ two: true });
      expect(result.current.activeId).toBe('two');
    });

    it('keeps the hold when the ids or offset change', () => {
      const { result, rerender } = renderSpy();
      act(() => result.current.scrollToSection('three'));

      rerender({ ids: ['one', 'two', 'three', 'four'], offset: 16 });
      lastObserver().fire({ two: true });
      expect(result.current.activeId).toBe('three');
    });

    it('jumps instantly with prefers-reduced-motion', () => {
      (window.matchMedia as jest.Mock).mockImplementation((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        addListener: jest.fn(),
        removeListener: jest.fn(),
        dispatchEvent: jest.fn(),
      }));
      const { result } = renderSpy();

      act(() => result.current.scrollToSection('two'));

      expect(window.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'instant' }));
    });

    it('does nothing while the scroll container is null', () => {
      const { result } = renderSpy({ scrollContainer: null });

      act(() => result.current.scrollToSection('two'));

      expect(result.current.activeId).toBe('one');
      expect(window.scrollTo).not.toHaveBeenCalled();
    });

    it('ignores an unknown id', () => {
      const { result } = renderSpy();
      act(() => result.current.scrollToSection('missing'));
      expect(result.current.activeId).toBe('one');
      expect(window.scrollTo).not.toHaveBeenCalled();
    });
  });
});
