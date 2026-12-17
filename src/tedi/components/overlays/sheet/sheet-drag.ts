export const DRAG_DISMISS_THRESHOLD = 120;
export const DRAG_EXPAND_THRESHOLD = 40;

// A press only becomes a drag after moving this far, so a tap stays a tap.
const DRAG_START_THRESHOLD_TOUCH = 10;
const DRAG_START_THRESHOLD_MOUSE = 2;

export const dragStartThreshold = (event: { pointerType: string }): number =>
  event.pointerType === 'touch' ? DRAG_START_THRESHOLD_TOUCH : DRAG_START_THRESHOLD_MOUSE;
