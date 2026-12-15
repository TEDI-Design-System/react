import { useCallback, useEffect, useRef, useState } from 'react';

export interface UseScrollSpyOptions {
  /**
   * Ids of the observed sections, in document order. Sections are looked up when the ids change, so
   * add an id only once its section is rendered.
   */
  ids: string[];
  /**
   * Element whose scroll drives the active id. Leave `undefined` to follow the window. `null` means
   * the element has not mounted yet, so nothing is observed until it is set. Pass a callback-ref's
   * state rather than `ref.current`, so a changed container (e.g. on a breakpoint switch) is re-observed.
   */
  scrollContainer?: HTMLElement | null;
  /**
   * Height in px of anything covering the top of the scroll container, such as a sticky header.
   * @default 0
   */
  offset?: number;
}

export interface UseScrollSpyReturn {
  /**
   * Id of the section currently being read; the first id until another section is picked.
   */
  activeId: string | undefined;
  /**
   * Make the section active and scroll it to the top of the scroll container. The active id is held
   * until the scroll settles, so it doesn't pass through the sections in between. Does nothing while
   * `scrollContainer` is `null`.
   */
  scrollToSection: (id: string) => void;
}

/** How long scrolling must pause before a `scrollToSection` scroll counts as finished. */
const SCROLL_IDLE_MS = 100;
/** Sub-pixel rounding tolerance (px) when comparing scroll positions. */
const SCROLL_TOLERANCE = 2;

// `> 0`: an area too short to scroll is at its top, not its bottom. `clientHeight` rather than
// `innerHeight`, which includes a horizontal scrollbar.
const isAtBottom = (container: HTMLElement | undefined): boolean =>
  container
    ? container.scrollTop > 0 &&
      container.scrollTop + container.clientHeight >= container.scrollHeight - SCROLL_TOLERANCE
    : window.scrollY > 0 &&
      document.documentElement.clientHeight + window.scrollY >=
        document.documentElement.scrollHeight - SCROLL_TOLERANCE;

const reachedTop = (container: HTMLElement | null | undefined, top: number): boolean => {
  const current = container ? container.scrollTop : window.scrollY;
  const max = container
    ? container.scrollHeight - container.clientHeight
    : document.documentElement.scrollHeight - document.documentElement.clientHeight;
  const target = Math.min(Math.max(0, top), Math.max(0, max));
  return Math.abs(current - target) <= SCROLL_TOLERANCE;
};

/**
 * Tracks which page section is in view, e.g. for `TableOfContents`' `activeId` or any other in-page
 * navigation. A section is active while it is the first one in the top part of the scroll container;
 * at the bottom of the scroll area the last section is active. Does nothing without
 * `IntersectionObserver` (e.g. on the server).
 */
export const useScrollSpy = (options: UseScrollSpyOptions): UseScrollSpyReturn => {
  const { ids, scrollContainer } = options;
  // A negative or NaN offset would build an invalid `rootMargin`.
  const offset = Math.max(0, options.offset || 0);
  const [picked, setPicked] = useState<string | undefined>(undefined);
  const activeId = picked !== undefined && ids.includes(picked) ? picked : ids[0];
  const idsRef = useRef(ids);
  idsRef.current = ids;
  const idsKey = ids.join(' ');

  const lockedRef = useRef(false);
  const unlockTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const heldRef = useRef<{ container: HTMLElement | null | undefined; top: number }>({ container: undefined, top: 0 });
  const pickActiveRef = useRef<(() => void) | undefined>(undefined);

  const holdUntilScrollSettles = useCallback(() => {
    lockedRef.current = true;
    clearTimeout(unlockTimerRef.current);
    unlockTimerRef.current = setTimeout(() => {
      lockedRef.current = false;
      // An interrupted scroll stopped somewhere else, so the clicked section may not be in view.
      const { container, top } = heldRef.current;
      if (!reachedTop(container, top)) pickActiveRef.current?.();
    }, SCROLL_IDLE_MS);
  }, []);

  // A hold belongs to the scroll it was made for, which a new container ends.
  useEffect(() => {
    lockedRef.current = false;
    clearTimeout(unlockTimerRef.current);
  }, [scrollContainer]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || scrollContainer === null) return undefined;

    const container = scrollContainer;
    const sectionIds = idsRef.current;
    const visibility = new Map<string, boolean>();

    const pickActive = (): void => {
      if (lockedRef.current) return;

      if (isAtBottom(container)) {
        setPicked(sectionIds[sectionIds.length - 1]);
        return;
      }

      const visible = sectionIds.find((id) => visibility.get(id));
      if (visible) setPicked(visible);
    };

    pickActiveRef.current = pickActive;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => visibility.set(entry.target.id, entry.isIntersecting));
        pickActive();
      },
      { root: container ?? null, rootMargin: `-${offset}px 0px -55% 0px` }
    );

    sectionIds.forEach((id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });

    const onScroll = (): void => {
      if (lockedRef.current) {
        holdUntilScrollSettles();
        return;
      }
      pickActive();
    };

    const scroller: HTMLElement | Window = container ?? window;
    scroller.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      observer.disconnect();
      scroller.removeEventListener('scroll', onScroll);
      pickActiveRef.current = undefined;
    };
  }, [scrollContainer, offset, idsKey, holdUntilScrollSettles]);

  useEffect(() => () => clearTimeout(unlockTimerRef.current), []);

  const scrollToSection = useCallback(
    (id: string) => {
      const section = document.getElementById(id);
      // A `null` container is not ready yet; falling through would scroll the window instead.
      if (!section || scrollContainer === null) return;

      const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const behavior: ScrollBehavior = prefersReducedMotion ? 'instant' : 'smooth';
      const sectionTop = section.getBoundingClientRect().top;

      const top = scrollContainer
        ? scrollContainer.scrollTop + sectionTop - scrollContainer.getBoundingClientRect().top - offset
        : window.scrollY + sectionTop - offset;

      setPicked(id);
      heldRef.current = { container: scrollContainer, top };
      holdUntilScrollSettles();

      (scrollContainer ?? window).scrollTo({ top, behavior });
    },
    [scrollContainer, offset, holdUntilScrollSettles]
  );

  return { activeId, scrollToSection };
};
