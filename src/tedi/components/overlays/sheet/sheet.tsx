import { ElementProps, useClick, useDismiss, useFloating, useInteractions, useRole } from '@floating-ui/react';
import { ReactNode, useCallback, useContext, useId, useMemo, useState } from 'react';

import { useIsomorphicLayoutEffect } from '../../../helpers/hooks/use-isomorphic-layout-effect';
import { getActiveElementInRoot } from '../../../helpers/shadow-dom';
import { SheetBody } from './components/sheet-body/sheet-body';
import { SheetCloser } from './components/sheet-closer/sheet-closer';
import { SheetContent } from './components/sheet-content/sheet-content';
import { SheetFooter } from './components/sheet-footer/sheet-footer';
import { SheetGroup, SheetGroupContext } from './components/sheet-group/sheet-group';
import { SheetHeader } from './components/sheet-header/sheet-header';
import { SheetTrigger } from './components/sheet-trigger/sheet-trigger';
import { SheetContext, SheetContextValue } from './sheet-context';

export type SheetRole = 'dialog' | 'alertdialog';

export interface SheetProps {
  /**
   * `Sheet.Trigger`, `Sheet.Content` and any other content.
   */
  children: ReactNode;
  /**
   * Initial open state for uncontrolled usage.
   * @default false
   */
  defaultOpen?: boolean;
  /**
   * Controlled open state. Provide together with `onToggle`.
   */
  open?: boolean;
  /**
   * Called whenever the sheet requests to open or close (trigger click, backdrop,
   * Escape, close button). Required to react to changes in controlled mode.
   */
  onToggle?: (open: boolean) => void;
  /**
   * Close the sheet when the backdrop is clicked. Ignored while the sheet is collapsed in a `Sheet.Group`.
   * @default true
   */
  closeOnBackdropClick?: boolean;
  /**
   * Close the sheet when Escape is pressed. While collapsed, only when focus is inside the sheet.
   * @default true
   */
  closeOnEscape?: boolean;
  /**
   * Initial collapsed state for uncontrolled usage. The sheet returns to this state each time it opens.
   * @default false
   */
  defaultCollapsed?: boolean;
  /**
   * Controlled collapsed state - collapsed to just its header (docked peek). Collapsing only hides the
   * body and footer, so their content and state are kept, unlike closing. Provide together with
   * `onCollapsedChange` to collapse or expand the sheet from outside (e.g. after a map interaction).
   */
  collapsed?: boolean;
  /**
   * Called whenever the sheet requests to collapse or expand (header toggle, drag handle).
   */
  onCollapsedChange?: (collapsed: boolean) => void;
  /**
   * ARIA role of the sheet dialog. Use `alertdialog` for interruptive confirmations.
   * @default dialog
   */
  role?: SheetRole;
}

export const Sheet = (props: SheetProps): JSX.Element => {
  const {
    children,
    defaultOpen = false,
    open: controlledOpen,
    onToggle,
    closeOnBackdropClick = true,
    closeOnEscape = true,
    defaultCollapsed = false,
    collapsed: controlledCollapsed,
    onCollapsedChange,
    role = 'dialog',
  } = props;

  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = typeof controlledOpen !== 'undefined';
  const isOpen = isControlled ? controlledOpen : internalOpen;

  const baseId = useId();
  const group = useContext(SheetGroupContext);
  const setGroupOpen = group?.setOpen;
  const activateInGroup = group?.activate;
  const isPresented = group ? group.activeId === baseId : isOpen;

  const [internalCollapsed, setInternalCollapsed] = useState(defaultCollapsed);
  const isCollapsedControlled = controlledCollapsed !== undefined;
  const collapsed = isCollapsedControlled ? controlledCollapsed : internalCollapsed;

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!isControlled) setInternalOpen(next);
      onToggle?.(next);
    },
    [isControlled, onToggle]
  );

  const handleCollapsedChange = useCallback(
    (next: boolean) => {
      if (!isCollapsedControlled) setInternalCollapsed(next);
      onCollapsedChange?.(next);
    },
    [isCollapsedControlled, onCollapsedChange]
  );

  // An uncontrolled sheet returns to `defaultCollapsed` each time it opens (not on mount, so a
  // `defaultOpen` + `defaultCollapsed` sheet starts collapsed). Adjusted during render rather than in
  // an effect, so the first painted frame after reopening already shows the reset state.
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen && !isCollapsedControlled) setInternalCollapsed(defaultCollapsed);
  }

  const { refs, context } = useFloating({
    open: isPresented,
    onOpenChange: (next) => {
      if (next && isOpen && activateInGroup) {
        activateInGroup(baseId);
      } else {
        handleOpenChange(next);
      }
    },
  });

  const { domReference } = refs;
  useIsomorphicLayoutEffect(() => () => setGroupOpen?.(baseId, false), [baseId, setGroupOpen]);
  useIsomorphicLayoutEffect(() => {
    if (!setGroupOpen) return;
    const trigger = domReference.current;
    const focused = trigger ? getActiveElementInRoot(trigger) : document.activeElement;
    const focusInside =
      !focused || focused === focused.ownerDocument.body || !!refs.floating.current?.contains(focused);
    setGroupOpen(baseId, isOpen, { opener: focused, focusInside });
  }, [baseId, domReference, isOpen, refs.floating, setGroupOpen]);

  const trigger = context.elements.domReference;
  const registerTrigger = group?.registerTrigger;
  useIsomorphicLayoutEffect(
    () => (trigger && registerTrigger ? registerTrigger(trigger) : undefined),
    [trigger, registerTrigger]
  );

  // In a group, another sheet's trigger switches sheets instead of closing this one.
  const isGroupTrigger = group?.isTrigger;
  const outsidePress =
    closeOnBackdropClick && !(group && collapsed) && ((event: MouseEvent) => !isGroupTrigger?.(event.target));
  const roleInteraction = useRole(context, { role });
  const dismiss = useDismiss(context, {
    enabled: Boolean(outsidePress) || closeOnEscape,
    // While collapsed, Escape closes the sheet only from inside it (handled below), so Escape on the page leaves it open.
    escapeKey: closeOnEscape && !collapsed,
    outsidePress,
  });
  const dockedEscape = useMemo<ElementProps>(
    () =>
      closeOnEscape && collapsed && isPresented
        ? {
            floating: {
              onKeyDown: (event) => {
                if (event.key !== 'Escape' || event.defaultPrevented) return;
                event.preventDefault();
                context.onOpenChange(false, event.nativeEvent, 'escape-key');
              },
            },
          }
        : {},
    [closeOnEscape, collapsed, isPresented, context]
  );
  const { getReferenceProps, getFloatingProps } = useInteractions([
    useClick(context),
    roleInteraction,
    dismiss,
    dockedEscape,
  ]);
  const { getReferenceProps: getOpenOnlyReferenceProps } = useInteractions([
    useClick(context, { toggle: false }),
    roleInteraction,
    dismiss,
    dockedEscape,
  ]);

  const labelId = `${baseId}-label`;
  const [hasTitle, setHasTitle] = useState(false);

  const value = useMemo<SheetContextValue>(
    () => ({
      open: isOpen,
      onOpenChange: handleOpenChange,
      reference: refs.setReference,
      floating: refs.setFloating,
      getReferenceProps: (props, toggle = true) =>
        toggle ? getReferenceProps(props) : getOpenOnlyReferenceProps(props),
      getFloatingProps,
      context,
      labelId: hasTitle ? labelId : '',
      titleId: labelId,
      setHasTitle,
      collapsed,
      onCollapsedChange: handleCollapsedChange,
      group,
      groupId: baseId,
    }),
    [
      isOpen,
      handleOpenChange,
      refs.setReference,
      refs.setFloating,
      getReferenceProps,
      getOpenOnlyReferenceProps,
      getFloatingProps,
      context,
      hasTitle,
      labelId,
      collapsed,
      handleCollapsedChange,
      group,
      baseId,
    ]
  );

  return (
    <SheetContext.Provider value={value}>
      <SheetGroupContext.Provider value={null}>{children}</SheetGroupContext.Provider>
    </SheetContext.Provider>
  );
};

Sheet.Trigger = SheetTrigger;
Sheet.Content = SheetContent;
Sheet.Header = SheetHeader;
Sheet.Body = SheetBody;
Sheet.Footer = SheetFooter;
Sheet.Closer = SheetCloser;
Sheet.Group = SheetGroup;

Sheet.displayName = 'Sheet';
export default Sheet;
