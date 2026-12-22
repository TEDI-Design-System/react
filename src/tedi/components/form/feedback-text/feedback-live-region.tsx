import React from 'react';

const FeedbackLiveRegionContext = React.createContext(false);

/** Whether the nearest ancestor already is the live region for feedback texts. */
export const useFeedbackLiveRegion = (): boolean => React.useContext(FeedbackLiveRegionContext);

export interface FeedbackLiveRegionProps {
  /**
   * The feedback text, when there is one.
   */
  children?: React.ReactNode;
}

/**
 * A polite live region that is on the page before its feedback text. A message is only announced
 * when it is added to a region that already exists, and a nested live region silences VoiceOver.
 */
export const FeedbackLiveRegion = ({ children }: FeedbackLiveRegionProps): JSX.Element => (
  <FeedbackLiveRegionContext.Provider value>
    <div aria-live="polite">{children}</div>
  </FeedbackLiveRegionContext.Provider>
);

FeedbackLiveRegion.displayName = 'FeedbackLiveRegion';
