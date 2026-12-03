import { type ReactNode, useEffect, useRef, useState } from 'react';

import type { CategorySearchCategory } from './category-search.types';

interface CategorySearchState {
  draft: unknown;
  completedSearch?: { input: unknown; result: unknown };
  status: 'idle' | 'loading' | 'error';
  /** An async validateFilters call is pending; onSearch has not run yet. */
  validating?: boolean;
  validation?: ReactNode;
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return (
    (typeof value === 'object' || typeof value === 'function') &&
    value !== null &&
    typeof (value as PromiseLike<unknown>).then === 'function'
  );
}

/** Whether React renders something for the node: false, true, null, undefined and '' render nothing. */
export function hasContent(node: unknown): boolean {
  return node !== undefined && node !== null && typeof node !== 'boolean' && node !== '';
}

function createState(category: CategorySearchCategory): CategorySearchState {
  return { draft: category.initialValue(), status: 'idle' };
}

function getIdsKey(categories: readonly CategorySearchCategory[]) {
  const ids = categories.map((category) => category.id);
  if (new Set(ids).size !== ids.length) throw new Error('CategorySearch category IDs must be unique.');
  return JSON.stringify(ids);
}

export function useCategorySearch(categories: readonly CategorySearchCategory[]) {
  const idsKey = getIdsKey(categories);
  const [states, setStates] = useState<ReadonlyMap<string, CategorySearchState>>(
    () => new Map(categories.map((category) => [category.id, createState(category)]))
  );
  const [syncedIdsKey, setSyncedIdsKey] = useState(idsKey);
  const requests = useRef(new Map<string, AbortController>());
  const validating = useRef(new Set<string>());

  let currentStates = states;
  if (syncedIdsKey !== idsKey) {
    currentStates = new Map(
      categories.map((category) => [category.id, states.get(category.id) ?? createState(category)])
    );
    setSyncedIdsKey(idsKey);
    setStates(currentStates);
  }

  useEffect(() => {
    const ids = new Set(JSON.parse(idsKey) as string[]);
    requests.current.forEach((controller, categoryId) => {
      if (ids.has(categoryId)) return;
      controller.abort();
      requests.current.delete(categoryId);
    });
  }, [idsKey]);

  useEffect(() => {
    const controllers = requests.current;
    return () => {
      controllers.forEach((controller) => controller.abort());
      controllers.clear();
    };
  }, []);

  function updateState(categoryId: string, changes: Partial<CategorySearchState>) {
    setStates((previous) => {
      const current = previous.get(categoryId);
      if (!current) return previous;
      const next = new Map(previous);
      next.set(categoryId, { ...current, ...changes });
      return next;
    });
  }

  function changeDraft(categoryId: string, draft: unknown) {
    if (validating.current.has(categoryId)) {
      cancel(categoryId);
      updateState(categoryId, { draft, validation: undefined, status: 'idle' });
      return;
    }
    updateState(categoryId, { draft, validation: undefined });
  }

  function stopValidating(categoryId: string) {
    if (validating.current.delete(categoryId)) updateState(categoryId, { validating: false });
  }

  function cancel(categoryId: string) {
    stopValidating(categoryId);
    requests.current.get(categoryId)?.abort();
    requests.current.delete(categoryId);
  }

  function discardResults(categoryId: string) {
    cancel(categoryId);
    updateState(categoryId, { completedSearch: undefined, status: 'idle' });
  }

  function clear(category: CategorySearchCategory) {
    cancel(category.id);
    updateState(category.id, {
      draft: category.mode === 'search' ? '' : category.initialValue(),
      completedSearch: undefined,
      status: 'idle',
      validation: undefined,
    });
  }

  function select(categoryId: string, text: string) {
    cancel(categoryId);
    updateState(categoryId, { draft: text, status: 'idle' });
  }

  async function search(category: CategorySearchCategory, input: unknown) {
    const categoryId = category.id;
    cancel(categoryId);
    const request = new AbortController();
    requests.current.set(categoryId, request);
    const isCurrent = () => requests.current.get(categoryId) === request;
    const context = { signal: request.signal };

    try {
      if (category.validateFilters) {
        let validation = category.validateFilters(input, context);
        if (isThenable(validation)) {
          validating.current.add(categoryId);
          updateState(categoryId, { status: 'loading', validating: true, validation: undefined });
          validation = await validation;
          if (!isCurrent()) return;
          // Batched with onSearch below, so an app that clears its validationMessage there never sees a discard.
          stopValidating(categoryId);
        }
        if (hasContent(validation)) {
          updateState(categoryId, { completedSearch: undefined, status: 'idle', validation: validation as ReactNode });
          return;
        }
      }

      // Keep the submitted input. Filter edits must replace objects, never mutate this one.
      const pending = category.onSearch(input, context);
      if (!isThenable(pending)) {
        updateState(categoryId, { completedSearch: { input, result: pending }, status: 'idle', validation: undefined });
        return;
      }
      updateState(categoryId, { status: 'loading', validation: undefined });
      const result = await pending;
      // Callbacks may ignore abort, so only the current request may save its result.
      if (!isCurrent()) return;
      updateState(categoryId, { completedSearch: { input, result }, status: 'idle' });
    } catch {
      if (!isCurrent()) return;
      updateState(categoryId, { status: 'error', validation: undefined });
    } finally {
      if (isCurrent()) {
        requests.current.delete(categoryId);
        stopValidating(categoryId);
      }
    }
  }

  return { states: currentStates, changeDraft, search, clear, select, discardResults };
}
