import { autoUpdate, shift, size as sizePanel, useFloating } from '@floating-ui/react';
import cn from 'classnames';
import React, { forwardRef, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';

import { Icon } from '../../../../tedi/components/base/icon/icon';
import { Button } from '../../../../tedi/components/buttons/button/button';
import { EmptyState } from '../../../../tedi/components/content/empty-state/empty-state';
import { InputGroup } from '../../../../tedi/components/form/input-group/input-group';
import { Search } from '../../../../tedi/components/form/search/search';
import type { TextFieldForwardRef } from '../../../../tedi/components/form/textfield/textfield';
import HeaderMobileButton from '../../../../tedi/components/layout/header/components/header-mobile-button/header-mobile-button';
import { Spinner } from '../../../../tedi/components/loaders/spinner/spinner';
import { Dropdown } from '../../../../tedi/components/overlays/dropdown/dropdown';
import { Modal } from '../../../../tedi/components/overlays/modal/modal';
import { isBreakpointBelow, useBreakpoint } from '../../../../tedi/helpers';
import styles from './category-search.module.scss';
import type { CategorySearchCategory, CategorySearchLabels, CategorySearchProps } from './category-search.types';
import { hasContent, useCategorySearch } from './use-category-search';

// Hidden labels reserve space for the widest category name.
function renderCategoryLabel(
  categories: readonly CategorySearchCategory[],
  selectedCategory: CategorySearchCategory,
  isMobile: boolean
) {
  if (isMobile) return selectedCategory.label;

  return categories.map((category) => {
    const selected = category.id === selectedCategory.id;

    return (
      <span
        key={category.id}
        aria-hidden={!selected}
        className={selected ? undefined : styles['tedi-category-search__category-label--hidden']}
      >
        {category.label}
      </span>
    );
  });
}

const defaultLabels: CategorySearchLabels = {
  category: 'Search category',
  searchInput: 'Search',
  search: 'Search',
  clear: 'Clear',
  close: 'Close',
  filter: 'Filter',
  cancelFilter: 'Clear filter',
  showFilters: 'Show filters',
  showResults: 'Show results',
  results: 'Results',
  loading: 'Searching…',
  noResults: 'No results found.',
  searchError: 'The search failed. Please try again.',
  filtersChanged: 'Filters edited since searching.',
  resultCount: (count) => `${count} results`,
};

/**
 * Search categories with independent drafts and results in a desktop panel or full-screen mobile modal.
 * The desktop panel is non-modal. Closing, switching categories, or changing presentation
 * preserves drafts and results; clearing or emptying text resets only the active category.
 */
export const CategorySearch = forwardRef<HTMLDivElement, CategorySearchProps>(
  (
    {
      categories,
      id,
      categoryId: controlledCategoryId,
      defaultCategoryId,
      onCategoryChange,
      open: controlledOpen,
      defaultOpen = false,
      onOpenChange,
      minimizeCounter,
      focusOnOpen = true,
      mobile,
      hideSearchBar = false,
      mobileOpener = 'search',
      disabled = false,
      size = 'default',
      searchButtonIconSize,
      validationPosition = 'before',
      showCountInResultsPanel = true,
      labels: labelOverrides,
      searchBarWidth = '100%',
      textResultsPanelWidth = '100%',
      fullWidthFilterPanel = false,
      maxPanelHeight = 'min(32rem, 70dvh)',
      panelBoundary,
      className,
    },
    forwardedRef
  ) => {
    const breakpoint = useBreakpoint();
    const isMobile = mobile ?? isBreakpointBelow(breakpoint, 'md');
    const generatedId = useId();
    const rootId = id ?? `category-search-${generatedId}`;
    const panelId = `${rootId}-panel`;
    const labels = { ...defaultLabels, ...labelOverrides };
    const [categoryId, setCategoryId] = useState(controlledCategoryId ?? defaultCategoryId ?? categories[0].id);
    const [internalOpen, setInternalOpen] = useState(defaultOpen);
    const open = controlledOpen ?? internalOpen;
    const { states, changeDraft, search, clear, select, discardResults } = useCategorySearch(categories);
    const [keepFiltersVisible, setKeepFiltersVisible] = useState(false);
    if (controlledCategoryId === undefined && !categories.some((item) => item.id === categoryId)) {
      setCategoryId(categories[0].id);
      setKeepFiltersVisible(false);
    }

    const rootRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLElement | null>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const searchRef = useRef<TextFieldForwardRef>(null);
    const headerOpenerRef = useRef<HTMLButtonElement>(null);
    const previousMinimizeCounter = useRef(minimizeCounter);
    const previousOpen = useRef(open);
    const openRequestedInside = useRef(false);
    // Re-renders after each inside open request, so a request the controlled parent declined can be forgotten.
    const [openRequest, setOpenRequest] = useState(0);
    const searchedOnOpen = useRef(new Set<string>());
    const filterFormSubmitted = useRef(false);

    useEffect(() => {
      if (previousMinimizeCounter.current !== minimizeCounter) {
        previousMinimizeCounter.current = minimizeCounter;
        if (controlledOpen === undefined) setInternalOpen(false);
        onOpenChange?.(false);
      }
    }, [minimizeCounter]);

    const category = categories.find((item) => item.id === categoryId) ?? categories[0];
    const categoryState = states.get(category.id)!;
    const completedSearch = categoryState.completedSearch;
    const loading = categoryState.status === 'loading';
    const hasError = categoryState.status === 'error';
    const hasSearch = Boolean(completedSearch || loading || hasError);
    const textMode = category.mode === 'search';
    const minQueryLength = category.minQueryLength ?? 1;
    const fullWidthPanel = !textMode && fullWidthFilterPanel;
    let validationMessage: React.ReactNode;
    if (!textMode) {
      validationMessage = hasContent(category.validationMessage)
        ? category.validationMessage
        : categoryState.validation;
    }
    const hasValidationMessage = hasContent(validationMessage);
    // The filter form stays mounted while validateFilters runs, so its own field errors survive a failed validation.
    const validatingFilters = Boolean(categoryState.validating);
    const canShowResults = hasSearch && !hasValidationMessage && !validatingFilters;
    const buttonSize = size === 'small' ? 'small' : 'default';

    const searchButton =
      category.showSearchButton === false
        ? undefined
        : {
            icon: searchButtonIconSize === undefined ? 'search' : { name: 'search', size: searchButtonIconSize },
            disabled,
            'aria-label': labels.search,
          };

    // Layout effect: an opening with a new controlled category would otherwise paint the previous one first.
    useLayoutEffect(() => {
      if (controlledCategoryId !== undefined && controlledCategoryId !== categoryId && !loading) {
        setCategoryId(controlledCategoryId);
        setKeepFiltersVisible(false);
      }
    }, [controlledCategoryId, categoryId, loading]);

    // Apps clear their validationMessage in onSearch, which runs only after an async validateFilters resolves.
    useEffect(() => {
      if (hasValidationMessage && hasSearch && !validatingFilters) discardResults(category.id);
    }, [category.id, discardResults, hasSearch, hasValidationMessage, validatingFilters]);

    // HeaderMobileButton takes no aria props, so the dialog semantics of the 'search' opener are set on its button here.
    useLayoutEffect(() => {
      const opener = headerOpenerRef.current;
      if (!opener) return;
      opener.setAttribute('aria-haspopup', 'dialog');
      opener.setAttribute('aria-expanded', String(open));
    }, [open, isMobile, mobileOpener, hideSearchBar]);

    // StrictMode's simulated unmount aborts requests, so the remount must be allowed to search again.
    useEffect(() => () => searchedOnOpen.current.clear(), []);

    // Layout effect: the filter form would otherwise flash before the spinner replaces it.
    useLayoutEffect(() => {
      if (!open) {
        searchedOnOpen.current.clear();
        setKeepFiltersVisible(false);
        return;
      }
      if (controlledCategoryId !== undefined && controlledCategoryId !== category.id && !loading) return;
      if (!category.searchOnOpen || disabled || searchedOnOpen.current.has(category.id)) return;
      searchedOnOpen.current.add(category.id);
      if (hasSearch || hasValidationMessage) return;
      setKeepFiltersVisible(false);
      void search(category, categoryState.draft);
    }, [open, category.id, controlledCategoryId, disabled]);

    let panelView: 'closed' | 'filters' | 'results' = 'closed';
    if (open) {
      if (textMode) {
        if (categoryState.draft && hasSearch) panelView = 'results';
      } else if (canShowResults && !keepFiltersVisible) {
        panelView = 'results';
      } else {
        panelView = 'filters';
      }
    }
    const panelVisible = panelView !== 'closed';
    const count = completedSearch
      ? category.getResultCount?.(completedSearch.result) ??
        (Array.isArray(completedSearch.result) ? completedSearch.result.length : undefined)
      : undefined;
    const showEmptyState = count === 0 && !loading && !hasError;

    const { refs: panelRefs, floatingStyles: panelStyles } = useFloating<HTMLElement>({
      open: !isMobile && panelVisible,
      placement: 'bottom-start',
      whileElementsMounted: autoUpdate,
      middleware: [
        textMode && shift(),
        sizePanel({
          boundary: panelBoundary ?? undefined,
          padding: 8,
          apply({ rects, availableWidth, availableHeight, elements }) {
            elements.floating.style.setProperty(
              '--category-search-panel-available-height',
              `${Math.max(0, availableHeight)}px`
            );
            // Text results may be wider; filter panels match their reference.
            if (textMode) {
              elements.floating.style.width = '';
              elements.floating.style.maxWidth = `${Math.max(0, availableWidth)}px`;
            } else {
              elements.floating.style.width = `${rects.reference.width}px`;
              elements.floating.style.maxWidth = '';
            }
          },
        }),
      ],
    });

    let toggleLabel = labels.filter;
    let showToggleResultCount = false;
    if (panelView === 'results') {
      toggleLabel = labels.showFilters;
    } else if (canShowResults) {
      toggleLabel = labels.showResults;
      showToggleResultCount = true;
    }

    useImperativeHandle(forwardedRef, () => rootRef.current as HTMLDivElement);

    function setOpen(nextOpen: boolean) {
      if (nextOpen && !open) {
        openRequestedInside.current = true;
        setOpenRequest((request) => request + 1);
      }
      if (controlledOpen === undefined) setInternalOpen(nextOpen);
      onOpenChange?.(nextOpen);
    }

    function selectCategory(next: CategorySearchCategory) {
      if (disabled || loading) return;
      if (controlledCategoryId === undefined) {
        if (next.id !== category.id) setKeepFiltersVisible(false);
        setCategoryId(next.id);
      }
      onCategoryChange?.(next.id);
      setOpen(true);
    }

    function focusSearchControl() {
      if (textMode) searchRef.current?.input?.focus();
      else triggerRef.current?.focus();
    }

    function openMobile() {
      if (!disabled) setOpen(true);
    }

    function closePanel() {
      setOpen(false);
      if (!isMobile) focusSearchControl();
    }

    function clearSearch() {
      if (disabled) return;
      clear(category);
      setKeepFiltersVisible(false);
      // Opening to show the reset form must not count as an opening that searches.
      if (!open) searchedOnOpen.current.add(category.id);
      setOpen(true);
    }

    function changeQuery(query: string) {
      if (disabled) return;
      setOpen(isMobile || query.length > 0);

      if (!query) {
        clear(category);
        return;
      }

      changeDraft(category.id, query);
      if (query.length < minQueryLength) {
        discardResults(category.id);
        return;
      }
      // Use this change's text; categoryState.draft still belongs to the previous render.
      void search(category, query);
    }

    function selectResult(text: string) {
      if (!textMode || disabled) return;
      select(category.id, text);
      closePanel();
    }

    function submitSearch() {
      if (disabled || (textMode && !categoryState.draft)) return;
      if (textMode && (categoryState.draft as string).length < minQueryLength) return;
      // Recover focus before the text retry button disappears.
      if (textMode && panelRef.current?.contains(document.activeElement)) focusSearchControl();
      filterFormSubmitted.current =
        panelView === 'filters' && Boolean(panelRef.current?.contains(document.activeElement));
      setKeepFiltersVisible(false);
      setOpen(true);
      if (
        !textMode &&
        !hasValidationMessage &&
        categoryState.status === 'idle' &&
        completedSearch &&
        categoryState.draft === completedSearch.input
      ) {
        return;
      }
      void search(category, categoryState.draft);
    }

    function toggleView() {
      if (panelView === 'closed') {
        setKeepFiltersVisible(false);
        setOpen(true);
      } else if (panelView === 'results') {
        setKeepFiltersVisible(true);
      } else if (canShowResults) {
        setKeepFiltersVisible(false);
      } else {
        closePanel();
      }
    }

    // An opening requested from outside the component, such as an external menu, would otherwise leave focus there.
    useEffect(() => {
      const wasOpen = previousOpen.current;
      const requestedInside = openRequestedInside.current;
      previousOpen.current = open;
      openRequestedInside.current = false;
      if (!open || wasOpen || requestedInside || isMobile || !focusOnOpen) return;
      const input = searchRef.current?.input;
      if (textMode && input) input.focus();
      else panelRef.current?.focus();
    }, [open]);

    // The parent accepts a request in the same commit; if it declined, a later outside opening must still move focus.
    useEffect(() => {
      if (open) return;
      openRequestedInside.current = false;
      searchedOnOpen.current.clear();
    }, [openRequest]);

    // Checked after the swap, as only validation decides whether a focused filter form is replaced.
    // A submit swaps in its own commit, or in the one that ends validateFilters, so the flag is kept only until then.
    const previousPanelView = useRef(panelView);
    useLayoutEffect(() => {
      const previous = previousPanelView.current;
      const submitted = filterFormSubmitted.current;
      previousPanelView.current = panelView;
      if (!validatingFilters) filterFormSubmitted.current = false;
      if (!submitted || previous !== 'filters' || panelView !== 'results') return;
      const active = document.activeElement;
      if (!active || active === document.body) panelRef.current?.focus();
    });

    function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
      if (isMobile) return;
      if (event.key !== 'Escape' || event.defaultPrevented || !panelVisible) return;
      const target = event.target as HTMLElement;
      if (!rootRef.current?.contains(target)) return;
      // Let an open field dropdown handle Escape before the search panel does.
      if (target.closest('[role="combobox"][aria-expanded="true"]')) return;
      event.stopPropagation();
      event.preventDefault();
      closePanel();
    }

    const categorySelector = (
      <Dropdown
        defaultActiveIndex={categories.indexOf(category)}
        modal={false}
        width={isMobile ? 'trigger' : undefined}
        placement={isMobile ? 'bottom-start' : 'bottom-end'}
        className={cn(styles['tedi-category-search__menu'], styles[`tedi-category-search__menu--${size}`])}
      >
        <Dropdown.Trigger>
          <Button
            noStyle={!isMobile}
            visualType={isMobile ? 'secondary' : undefined}
            fullWidth={isMobile}
            iconLeft={isMobile ? 'menu' : undefined}
            size={buttonSize}
            disabled={disabled || loading}
            aria-label={`${labels.category}: ${category.label}`}
          >
            <span className={styles['tedi-category-search__category-label']}>
              {renderCategoryLabel(categories, category, isMobile)}
            </span>
            {!isMobile && <Icon name="arrow_drop_down" color="inherit" />}
          </Button>
        </Dropdown.Trigger>
        <Dropdown.Content>
          {categories.map((item, index) => (
            <Dropdown.Item
              key={item.id}
              index={index}
              className={styles['tedi-category-search__menu-item']}
              role="menuitemradio"
              aria-checked={category.id === item.id}
              active={category.id === item.id}
              disabled={disabled || loading}
              onClick={() => selectCategory(item)}
            >
              {item.label}
            </Dropdown.Item>
          ))}
        </Dropdown.Content>
      </Dropdown>
    );

    const searchBar = (
      <div
        ref={!isMobile && fullWidthPanel ? panelRefs.setReference : undefined}
        className={styles['tedi-category-search__bar']}
      >
        <InputGroup id={`${rootId}-input`} label={textMode ? labels.searchInput : null} hideLabel disabled={disabled}>
          <div
            ref={isMobile || fullWidthPanel ? undefined : panelRefs.setReference}
            className={styles['tedi-category-search__main']}
          >
            {textMode ? (
              <InputGroup.Input>
                <Search
                  ref={searchRef}
                  id={`${rootId}-input`}
                  name={`${rootId}-query`}
                  value={categoryState.draft as string}
                  disabled={disabled}
                  size={size}
                  ariaLabel={category.label}
                  placeholder={category.placeholder}
                  onChange={changeQuery}
                  onClear={focusSearchControl}
                  onSearch={submitSearch}
                  button={searchButton}
                  input={{
                    'aria-controls': panelVisible ? panelId : undefined,
                    onClick: () => {
                      if (!disabled && completedSearch) setOpen(true);
                    },
                  }}
                />
              </InputGroup.Input>
            ) : (
              <div className={styles['tedi-category-search__actions']}>
                {(!isMobile || canShowResults) && (
                  <Button
                    id={`${rootId}-input`}
                    ref={triggerRef}
                    size={buttonSize}
                    visualType="link"
                    iconLeft="tune"
                    disabled={disabled}
                    aria-expanded={panelVisible}
                    aria-controls={panelVisible ? panelId : undefined}
                    onClick={toggleView}
                  >
                    {toggleLabel}
                    {showToggleResultCount && count !== undefined ? ` (${count})` : ''}
                  </Button>
                )}
                {hasSearch && (
                  <Button
                    size={buttonSize}
                    visualType="link"
                    iconLeft="close"
                    disabled={disabled}
                    onClick={() => {
                      clearSearch();
                      if (isMobile) panelRef.current?.focus();
                      else focusSearchControl();
                    }}
                  >
                    {labels.cancelFilter}
                  </Button>
                )}
              </div>
            )}
          </div>
          {!isMobile && (
            <InputGroup.Suffix className={styles['tedi-category-search__suffix']}>{categorySelector}</InputGroup.Suffix>
          )}
        </InputGroup>
      </div>
    );

    const panel = panelVisible && (
      <section
        id={panelId}
        ref={(node) => {
          panelRef.current = node;
          if (!isMobile) panelRefs.setFloating(node);
        }}
        style={isMobile ? undefined : panelStyles}
        tabIndex={-1}
        aria-label={`${category.label}: ${panelView === 'results' ? labels.results : labels.filter}`}
        className={isMobile ? undefined : styles['tedi-category-search__panel']}
      >
        {panelView === 'filters' ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              // A loading Button skips only onClick, so Enter and the submit click still arrive here.
              if (!validatingFilters) submitSearch();
            }}
          >
            <fieldset disabled={disabled} className={styles['tedi-category-search__fields']}>
              <legend className={styles['tedi-category-search__sr-only']}>{category.label}</legend>
              {validationPosition === 'before' && validationMessage}
              {category.renderFilters?.({
                values: categoryState.draft,
                onChange: (values) => changeDraft(category.id, values),
                disabled,
                size,
              })}
              {validationPosition === 'after' && validationMessage}
            </fieldset>
            <div
              className={cn(
                styles['tedi-category-search__footer'],
                size === 'large' && styles['tedi-category-search__footer--large']
              )}
            >
              <Button size={buttonSize} visualType="link" onClick={closePanel}>
                {labels.close}
              </Button>
              <Button size={buttonSize} visualType="secondary" disabled={disabled} onClick={clearSearch}>
                {labels.clear}
              </Button>
              <Button
                size={buttonSize}
                type="submit"
                formNoValidate={false}
                disabled={disabled}
                isLoading={validatingFilters}
              >
                {labels.search}
              </Button>
            </div>
          </form>
        ) : (
          <>
            {loading && (
              <Spinner size={36} label={labels.loading} className={styles['tedi-category-search__loading']} />
            )}
            {hasError && <p role="alert">{labels.searchError}</p>}
            {!loading && completedSearch && (
              <div aria-label={labels.results}>
                {!textMode && categoryState.draft !== completedSearch.input && <p>{labels.filtersChanged}</p>}
                {!textMode && showCountInResultsPanel && count !== undefined && count > 0 && (
                  <p>{labels.resultCount(count)}</p>
                )}
                {showEmptyState && <EmptyState type="inside">{labels.noResults}</EmptyState>}
                {count !== 0 &&
                  category.renderResults({
                    value: completedSearch.input,
                    result: completedSearch.result,
                    selectResult,
                  })}
              </div>
            )}
            <div
              className={cn(
                styles['tedi-category-search__footer'],
                size === 'large' && styles['tedi-category-search__footer--large']
              )}
            >
              <Button size={buttonSize} visualType="link" onClick={closePanel}>
                {labels.close}
              </Button>
              {textMode && hasError && (
                <Button size={buttonSize} disabled={disabled} onClick={submitSearch}>
                  {labels.search}
                </Button>
              )}
            </div>
          </>
        )}
      </section>
    );

    const announcement = (
      <span className={styles['tedi-category-search__sr-only']} role="status" aria-live="polite" aria-atomic="true">
        {panelVisible && validatingFilters && labels.loading}
        {panelVisible && !loading && !hasError && completedSearch
          ? `${category.label}: ${count !== undefined ? labels.resultCount(count) : labels.results}`
          : ''}
      </span>
    );

    return (
      <div
        id={rootId}
        ref={rootRef}
        className={cn(styles['tedi-category-search'], styles[`tedi-category-search--${size}`], className)}
        style={
          {
            width: searchBarWidth,
            '--category-search-text-results-panel-width':
              typeof textResultsPanelWidth === 'number' ? `${textResultsPanelWidth}px` : textResultsPanelWidth,
            '--category-search-panel-max-height':
              typeof maxPanelHeight === 'number' ? `${maxPanelHeight}px` : maxPanelHeight,
          } as React.CSSProperties
        }
        onKeyDown={handleKeyDown}
      >
        {isMobile ? (
          <>
            {!hideSearchBar && mobileOpener === 'header-button' && (
              <HeaderMobileButton
                ref={headerOpenerRef}
                icon={{ name: 'search', size: 24, color: 'inherit' }}
                label={labels.searchInput}
                disabled={disabled}
                onClick={openMobile}
              />
            )}
            {!hideSearchBar && mobileOpener === 'search' && (
              <Search
                id={`${rootId}-opener`}
                label={labels.searchInput}
                hideLabel
                ariaLabel={category.label}
                value={textMode ? (categoryState.draft as string) : ''}
                placeholder={category.placeholder ?? category.label}
                size={size}
                disabled={disabled}
                isClearable={false}
                onClick={openMobile}
                onSearch={openMobile}
                input={{
                  readOnly: true,
                  'aria-haspopup': 'dialog',
                  'aria-expanded': open,
                }}
                button={searchButton}
              />
            )}
            <Modal open={open} onToggle={setOpen}>
              <Modal.Content fullscreen="edge" returnFocus={previousMinimizeCounter.current === minimizeCounter}>
                <Modal.Header title={labels.searchInput} closeButtonProps={{ 'aria-label': labels.close }} />
                <Modal.Body>
                  <div
                    className={cn(
                      styles['tedi-category-search'],
                      styles[`tedi-category-search--${size}`],
                      styles['tedi-category-search__mobile-body']
                    )}
                  >
                    <div className={styles['tedi-category-search__mobile-controls']}>
                      {categorySelector}
                      {(textMode || hasSearch) && searchBar}
                    </div>
                    {panel}
                    {announcement}
                  </div>
                </Modal.Body>
              </Modal.Content>
            </Modal>
          </>
        ) : (
          <>
            {hideSearchBar ? <div ref={panelRefs.setReference} /> : searchBar}
            {panel}
            {announcement}
          </>
        )}
      </div>
    );
  }
);

CategorySearch.displayName = 'CategorySearch';
export default CategorySearch;
