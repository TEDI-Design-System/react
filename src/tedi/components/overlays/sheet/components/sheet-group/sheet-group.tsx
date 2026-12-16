import { createContext, ReactNode, useCallback, useMemo, useRef, useState } from 'react';

export type SheetDirection = 'previous' | 'next';

interface SheetGroupState {
  openIds: string[];
  activeId?: string;
  direction?: SheetDirection;
  opener?: Element | null;
  switching?: boolean;
  keepFocus?: boolean;
}

interface SheetGroupOpenOptions {
  opener?: Element | null;
  focusInside?: boolean;
}

interface SheetGroupContextValue extends SheetGroupState {
  setOpen: (id: string, open: boolean, options?: SheetGroupOpenOptions) => void;
  activate: (id: string) => void;
  move: (direction: SheetDirection) => void;
  /** Registers a sheet's trigger; returns the cleanup. */
  registerTrigger: (trigger: Element) => () => void;
  /** Whether the target is inside the trigger of any sheet in the group, open or not. */
  isTrigger: (target: EventTarget | null) => boolean;
}

export const SheetGroupContext = createContext<SheetGroupContextValue | null>(null);

export interface SheetGroupProps {
  /** Sheets that share navigation. The most recently opened sheet becomes active. */
  children: ReactNode;
}

export const SheetGroup = ({ children }: SheetGroupProps): JSX.Element => {
  const [state, setState] = useState<SheetGroupState>({ openIds: [] });

  const setOpen = useCallback(
    (id: string, open: boolean, { opener, focusInside = true }: SheetGroupOpenOptions = {}) => {
      setState((current) => {
        const index = current.openIds.indexOf(id);

        if (open) {
          if (index !== -1) return current;

          return {
            openIds: [...current.openIds, id],
            activeId: id,
            opener: current.openIds.length ? current.opener : opener,
            switching: current.openIds.length > 0,
          };
        }

        if (index === -1) return current;

        const openIds = current.openIds.filter((openId) => openId !== id);

        if (current.activeId !== id) return { ...current, openIds };

        return {
          openIds,
          activeId: openIds[Math.min(index, openIds.length - 1)],
          opener: openIds.length ? current.opener : undefined,
          switching: openIds.length > 0,
          keepFocus: openIds.length > 0 && !focusInside,
        };
      });
    },
    []
  );

  const activate = useCallback((id: string) => {
    setState((current) =>
      current.openIds.includes(id)
        ? { ...current, activeId: id, direction: undefined, switching: true, keepFocus: undefined }
        : current
    );
  }, []);

  const move = useCallback((direction: SheetDirection) => {
    setState((current) => {
      const { openIds, activeId } = current;

      if (!activeId || openIds.length < 2) return current;

      const offset = direction === 'previous' ? -1 : 1;
      const index = (openIds.indexOf(activeId) + offset + openIds.length) % openIds.length;

      return { ...current, activeId: openIds[index], direction, switching: true, keepFocus: undefined };
    });
  }, []);

  const triggers = useRef(new Set<Element>());

  const registerTrigger = useCallback((trigger: Element) => {
    triggers.current.add(trigger);
    return () => {
      triggers.current.delete(trigger);
    };
  }, []);

  const isTrigger = useCallback(
    (target: EventTarget | null) =>
      target instanceof Node && [...triggers.current].some((trigger) => trigger.contains(target)),
    []
  );

  const value = useMemo(
    () => ({ ...state, setOpen, activate, move, registerTrigger, isTrigger }),
    [state, setOpen, activate, move, registerTrigger, isTrigger]
  );

  return <SheetGroupContext.Provider value={value}>{children}</SheetGroupContext.Provider>;
};

SheetGroup.displayName = 'Sheet.Group';
