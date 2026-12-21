import React from 'react';

import { useWhatInput } from '../../helpers/hooks/use-what-input';

export interface LoaderObj {
  id: string;
  mountLabel?: string;
  unmountLabel?: string;
  /**
   * `assertive` for a loader the user just started on the focused element: a polite
   * message can be dropped while the screen reader reads that element's own changes.
   * @default polite
   */
  politeness?: 'polite' | 'assertive';
}

export interface IAccessibilityContext {
  addLoader: (loader: LoaderObj) => void;
  removeLoader: (id: string) => void;
}

export const AccessibilityContext = React.createContext<IAccessibilityContext | null>(null);

export interface AccessibilityProviderProps {
  /**
   * Rest of the App code
   */
  children: React.ReactNode;
}

/**
 * By default it is baked into the <Layout> component. When u are not using the layout component
 * you can use this provider to add the accessibility context to your app.
 */
export const AccessibilityProvider = (props: AccessibilityProviderProps): JSX.Element => {
  const { children } = props;
  useWhatInput(); // load what-input library only once when the component is mounted to avoid loading while SSR
  // One state so `removeLoader` queues against the same updates as `addLoader`: a loader removed before
  // its add has committed is still found and moved to the completed list.
  const [loaders, setLoaders] = React.useState<{ active: LoaderObj[]; completed: LoaderObj[] }>({
    active: [],
    completed: [],
  });
  const { active: activeLoaders, completed: completedLoaders } = loaders;
  const context = React.useContext(AccessibilityContext); // check if context already exists and prevent rendering provider again

  const addLoader = React.useCallback((loader: LoaderObj) => {
    setLoaders((prev) => ({ ...prev, active: [...prev.active, loader] }));
  }, []);

  const removeLoader = React.useCallback((id: string) => {
    setLoaders((prev) => {
      const loader = prev.active.find((loader) => loader.id === id);
      if (!loader) return prev;

      return {
        active: prev.active.filter((loader) => loader.id !== id),
        // Without an unmount label there is nothing to announce: an entry would render an empty
        // paragraph, and a loader started again within the clean-up delay would repeat its key.
        completed: loader.unmountLabel ? [...prev.completed, loader] : prev.completed,
      };
    });

    // remove completed loader from array after it has been read.
    // we don't have to wait until the message is fully read. As long as the message is rendered in the dom it will get added to the speech stack
    setTimeout(() => {
      setLoaders((prev) =>
        prev.completed.some((loader) => loader.id === id)
          ? { ...prev, completed: prev.completed.filter((loader) => loader.id !== id) }
          : prev
      );
    }, 1000);
  }, []);

  return context ? (
    <>{children}</>
  ) : (
    <AccessibilityContext.Provider value={{ addLoader, removeLoader }}>
      <div className="sr-only">
        <div role="status" aria-live="polite" aria-atomic={false} aria-relevant="additions">
          {activeLoaders
            .filter((loader) => loader.politeness !== 'assertive')
            .map((loader) => (
              <p key={loader.id}>{loader.mountLabel}</p>
            ))}
        </div>
        <div aria-live="assertive" aria-atomic={false} aria-relevant="additions">
          {activeLoaders
            .filter((loader) => loader.politeness === 'assertive')
            .map((loader) => (
              <p key={loader.id}>{loader.mountLabel}</p>
            ))}
        </div>
        <div role="status" aria-live="polite" aria-atomic={false} aria-relevant="additions">
          {completedLoaders.map((loader) => (
            <p key={loader.id}>{loader.unmountLabel}</p>
          ))}
        </div>
      </div>
      {children}
    </AccessibilityContext.Provider>
  );
};
