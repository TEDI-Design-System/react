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
   * Sections under it don't count as in view, and `scrollToSection` stops this far below the top.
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
   * until the scroll settles, so it doesn't pass through the sections in between.
   */
  scrollToSection: (id: string) => void;
}

/** How long scrolling must pause before a `scrollToSection` scroll counts as finished. */
const SCROLL_IDLE_MS = 100;
/** Tolerance (px) for sub-pixel rounding when checking whether the end of the scroll area is reached. */
const BOTTOM_TOLERANCE = 2;

// `> 0`: an area too short to scroll is at its top, not its bottom.
const isAtBottom = (container: HTMLElement | undefined): boolean =>
  container
    ? container.scrollTop > 0 &&
      container.scrollTop + container.clientHeight >= container.scrollHeight - BOTTOM_TOLERANCE
    : window.scrollY > 0 &&
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - BOTTOM_TOLERANCE;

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

  const holdUntilScrollSettles = useCallback(() => {
    lockedRef.current = true;
    clearTimeout(unlockTimerRef.current);
    unlockTimerRef.current = setTimeout(() => {
      lockedRef.current = false;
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
    };
  }, [scrollContainer, offset, idsKey, holdUntilScrollSettles]);

  useEffect(() => () => clearTimeout(unlockTimerRef.current), []);

  const scrollToSection = useCallback(
    (id: string) => {
      const section = document.getElementById(id);
      if (!section) return;

      setPicked(id);
      holdUntilScrollSettles();

      const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const behavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';
      const sectionTop = section.getBoundingClientRect().top;

      if (scrollContainer) {
        const containerTop = scrollContainer.getBoundingClientRect().top;
        scrollContainer.scrollTo({ top: scrollContainer.scrollTop + sectionTop - containerTop - offset, behavior });
      } else {
        window.scrollTo({ top: window.scrollY + sectionTop - offset, behavior });
      }
    },
    [scrollContainer, offset, holdUntilScrollSettles]
  );

  return { activeId, scrollToSection };
};
