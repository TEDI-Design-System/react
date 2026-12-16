import { type PointerEvent as ReactPointerEvent, useEffect, useLayoutEffect, useRef } from 'react';

const SWIPE_START_THRESHOLD = 8;
const SWIPE_EXPAND_THRESHOLD = 40;
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface Swipe {
  start: PointerEvent;
  listeners: AbortController;
  distance: number;
  travel: number;
  panel?: HTMLElement;
}

function updatePanelGeometry(bar: HTMLElement, panel: HTMLElement, list: HTMLElement, overlay: HTMLElement) {
  const rect = bar.getBoundingClientRect();
  const bounds = overlay.getBoundingClientRect();
  const bottom = bounds.bottom - rect.bottom;
  const travel = Math.max(0, list.getBoundingClientRect().height - bottom);

  panel.style.setProperty('--toc-left', `${rect.left - bounds.left}px`);
  panel.style.setProperty('--toc-right', `${bounds.right - rect.right}px`);
  panel.style.setProperty('--toc-bottom', `${bottom}px`);
  panel.style.setProperty('--toc-travel', `${travel}px`);

  return travel;
}

function updateSwipe({ panel, distance, travel }: Swipe) {
  if (!panel) return;

  // A high inline bar may already be above the expanded header. Open on release.
  const progress = travel > 0 ? Math.min(1, distance / travel) : 0;

  panel.style.setProperty('--toc-row', `${progress}fr`);
  panel.style.setProperty('--toc-remaining', String(1 - progress));
  panel.setAttribute('data-swiping', '');
}

export function useSheetSwipe(open: boolean, setOpen: (open: boolean) => void, list: HTMLElement | null) {
  const barRef = useRef<HTMLDivElement>(null);
  const swipeRef = useRef<Swipe | null>(null);

  function resetSwipe() {
    const swipe = swipeRef.current;
    if (!swipe) return;

    swipeRef.current = null;
    const { panel, listeners, start } = swipe;

    listeners.abort();

    panel?.style.removeProperty('--toc-row');
    panel?.style.removeProperty('--toc-remaining');
    panel?.removeAttribute('data-swiping');

    const target = panel ?? barRef.current;
    if (target?.hasPointerCapture(start.pointerId)) {
      target.releasePointerCapture(start.pointerId);
    }
  }

  function onMove(event: PointerEvent) {
    const swipe = swipeRef.current;
    if (swipe?.start.pointerId !== event.pointerId) return;

    const up = swipe.start.clientY - event.clientY;

    if (!swipe.panel) {
      const sideways = Math.abs(event.clientX - swipe.start.clientX);
      if (Math.max(Math.abs(up), sideways) < SWIPE_START_THRESHOLD) return;
      if (up <= sideways) return resetSwipe();
      setOpen(true);
    }

    swipe.distance = Math.max(0, up);
    updateSwipe(swipe);
  }

  function onEnd(event: PointerEvent) {
    const swipe = swipeRef.current;
    if (swipe?.start.pointerId !== event.pointerId) return;
    if (event.type === 'lostpointercapture' && swipe.panel && event.currentTarget !== swipe.panel) {
      return;
    }

    const up = swipe.start.clientY - event.clientY;
    resetSwipe();

    if (
      event.type !== 'pointerup' ||
      up <= SWIPE_EXPAND_THRESHOLD ||
      up <= Math.abs(event.clientX - swipe.start.clientX)
    ) {
      setOpen(false);
    }
  }

  function capture(target: HTMLElement, swipe: Swipe) {
    const options = { signal: swipe.listeners.signal };
    target.setPointerCapture(swipe.start.pointerId);
    target.addEventListener('pointermove', onMove, options);
    target.addEventListener('pointerup', onEnd, options);
    target.addEventListener('pointercancel', onEnd, options);
    target.addEventListener('lostpointercapture', onEnd, options);
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (
      swipeRef.current ||
      !event.isPrimary ||
      event.button !== 0 ||
      event.ctrlKey ||
      (event.target instanceof Element && event.target.closest('button'))
    ) {
      return;
    }

    swipeRef.current = { start: event.nativeEvent, listeners: new AbortController(), distance: 0, travel: 0 };
    capture(event.currentTarget, swipeRef.current);
  }

  useIsomorphicLayoutEffect(() => () => resetSwipe(), []);

  useIsomorphicLayoutEffect(() => {
    if (!open) resetSwipe();

    const bar = barRef.current;
    const panel = list?.closest<HTMLElement>('[role="dialog"]');
    const overlay = panel?.parentElement;
    if (!bar || !list || !panel || !overlay) return;

    // Refresh on press in case the viewport or list resized while open.
    const measure = () => updatePanelGeometry(bar, panel, list, overlay);
    const travel = measure();

    if (!open) return;

    panel.addEventListener('pointerdown', measure);

    const swipe = swipeRef.current;
    if (swipe && !swipe.panel) {
      swipe.travel = travel;
      swipe.panel = panel;
      updateSwipe(swipe);
      if (bar.hasPointerCapture(swipe.start.pointerId)) capture(panel, swipe);
    }

    return () => panel.removeEventListener('pointerdown', measure);
  }, [open, list]);

  return { barRef, onPointerDown };
}
