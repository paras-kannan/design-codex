"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useId, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { ArrowRight, LoaderCircle, Search } from "lucide-react";
import type { DesignSystem } from "@/lib/types";
import { CATALOG_POSITION } from "./BackToCatalog";
import { SystemCard } from "./SystemCard";
import { FilterBar, type Filters } from "./FilterBar";
import { SearchInput } from "./SearchInput";
import { Button } from "./Button";
import { matchesFilters, searchComponents, searchSystems, sortSystems, suggestSystems, type SearchableComponent } from "@/lib/catalog-filters";
import styles from "./CatalogView.module.css";

const PAGE_SIZE = 24;
const LOAD_DELAY_MS = 1000;
// The most systems shown so far. Kept while moving between pages, so the list
// does not load step by step again. A full page refresh resets it.
let mostShown = PAGE_SIZE;

const EMPTY_FILTERS: Filters = {
  query: "",
  technology: [],
  includes: [],
  guidelines: [],
  status: [],
  sort: "recommended",
};

function CatalogSearch({ systems, query, onChange }: { systems: DesignSystem[]; query: string; onChange: (query: string) => void }) {
  const listboxId = useId();
  const searchRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const suggestions = suggestSystems(systems, query);

  useEffect(() => {
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!searchRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, []);

  const select = (system: DesignSystem) => {
    onChange(system.name);
    setOpen(false);
    setActiveIndex(-1);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      if (open) event.preventDefault(); // browsers clear a search input on Escape, which would reopen the list
      setOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (!suggestions.length || !["ArrowDown", "ArrowUp", "Enter"].includes(event.key)) return;
    if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      select(suggestions[activeIndex]);
      return;
    }
    if (event.key === "Enter") return;
    event.preventDefault();
    setOpen(true);
    setActiveIndex((current) => event.key === "ArrowDown"
      ? Math.min(current + 1, suggestions.length - 1)
      : Math.max(current - 1, 0));
  };

  return (
    <div ref={searchRef} className={styles.searchWrap} onFocus={() => setOpen(true)} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <SearchInput
        role="combobox"
        aria-label="Search the design system catalog"
        aria-autocomplete="list"
        aria-controls={listboxId}
        aria-expanded={open && suggestions.length > 0}
        aria-activedescendant={activeIndex >= 0 ? `${listboxId}-${activeIndex}` : undefined}
        placeholder="Search systems or components"
        value={query}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onKeyDown={onKeyDown}
        onClear={() => {
          onChange("");
          setOpen(false);
          setActiveIndex(-1);
        }}
      />
      {open && suggestions.length > 0 && (
        <div id={listboxId} className={styles.suggestions} role="listbox" aria-label={query ? "Search suggestions" : "Suggested systems"}>
          <small>{query ? "Matching systems" : "Suggested systems"}</small>
          {suggestions.map((system, index) => (
            <button
              id={`${listboxId}-${index}`}
              key={system.id}
              type="button"
              role="option"
              aria-selected={index === activeIndex}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(system)}
            >
              <span>{system.name}</span>
              <small>{system.company}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function CatalogView({
  systems,
  components,
}: {
  systems: DesignSystem[];
  components: SearchableComponent[];
}) {
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState<Filters>({
    ...EMPTY_FILTERS,
    query: searchParams.get("q") ?? "",
    technology: searchParams.getAll("technology"),
    includes: searchParams.getAll("includes"),
    guidelines: searchParams.getAll("guidelines"),
    status: searchParams.getAll("status"),
    sort: (searchParams.get("sort") ?? EMPTY_FILTERS.sort) as Filters["sort"],
  });
  const [shown, setShown] = useState(Math.max(mostShown, Number(searchParams.get("show")) || 0));
  const listRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<"grid" | "list">(searchParams.get("view") === "list" ? "list" : "grid");
  const stickySentinelRef = useRef<HTMLDivElement>(null);
  const [isControlsStuck, setIsControlsStuck] = useState(false);

  useEffect(() => {
    const sentinel = stickySentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(([entry]) => {
      setIsControlsStuck(!entry.isIntersecting && entry.boundingClientRect.top < 8);
    }, { rootMargin: "-8px 0px 0px" });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  const changeFilters = (next: Filters) => {
    setFilters(next);
    setShown(PAGE_SIZE);
  };

  // The exact spot is kept with this page's history entry, because browsers lose
  // it when the system page was refreshed. BackToCatalog hands it back.
  const rememberPosition = () => window.history.replaceState({ ...window.history.state, catalogY: window.scrollY }, "");
  useEffect(() => {
    const position = window.sessionStorage.getItem(CATALOG_POSITION);
    if (!position) return;
    window.sessionStorage.removeItem(CATALOG_POSITION);
    window.scrollTo({ top: Number(position), behavior: "instant" });
  }, []);

  useEffect(() => {
    mostShown = Math.max(mostShown, shown);
  }, [shown]);

  // Keep the address bar in step with the list, so it can be shared and Back
  // returns to the same place.
  useEffect(() => {
    const url = new URL(window.location.href);
    const params = url.searchParams;
    const values = {
      q: [filters.query.trim()].filter(Boolean),
      technology: filters.technology,
      includes: filters.includes,
      guidelines: filters.guidelines,
      status: filters.status,
      sort: filters.sort === EMPTY_FILTERS.sort ? [] : [filters.sort],
      view: view === "grid" ? [] : [view],
      show: shown > PAGE_SIZE ? [String(shown)] : [],
    };
    for (const [name, list] of Object.entries(values)) {
      params.delete(name);
      for (const value of list) params.append(name, value);
    }
    if (url.href !== window.location.href) window.history.replaceState(null, "", url);
  }, [filters, shown, view]);

  const matchingComponents = searchComponents(components, filters.query);
  const searched = searchSystems(systems, filters.query);
  const filteredByControls = searched.filter((system) => matchesFilters(system, { ...filters, query: "" }));
  const filtered = filters.query.trim() && filters.sort === "recommended"
    ? filteredByControls
    : sortSystems(filteredByControls, filters.sort);

  const hasMore = filtered.length > shown;
  const showMore = () => {
    const wasFocused = moreRef.current?.contains(document.activeElement);
    flushSync(() => setShown(shown + PAGE_SIZE));
    // Continue from the first new card, not from the button that moved below them.
    if (wasFocused) listRef.current?.children[shown]?.querySelector("a")?.focus({ preventScroll: true });
  };
  const loadNext = useEffectEvent(showMore);

  // Loads the next systems once the button has been on screen for a moment.
  useEffect(() => {
    if (!hasMore || !moreRef.current) return;
    let timer: number | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      window.clearTimeout(timer);
      if (entry.isIntersecting) timer = window.setTimeout(loadNext, LOAD_DELAY_MS);
    });
    observer.observe(moreRef.current);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [hasMore, shown]);

  return (
    <section id="catalog" className={styles.catalog}>
      <div ref={stickySentinelRef} className={styles.stickySentinel} aria-hidden="true" />
      <div className={styles.stickyControls} data-stuck={isControlsStuck}>
        <CatalogSearch systems={systems} query={filters.query} onChange={(query) => changeFilters({ ...filters, query })} />
        <FilterBar systems={systems} filters={filters} onChange={changeFilters} view={view} onViewChange={setView} resultCount={filtered.length} />
      </div>
      <div className={styles.results}>
        {matchingComponents.length > 0 && (
          <nav className={styles.componentMatches} aria-label="Matching components">
            <span>Matching components</span>
            {matchingComponents.map((component) => (
              <Link key={component.slug} href={`/components/${component.slug}`}>{component.name}<ArrowRight size={14} aria-hidden="true" /></Link>
            ))}
          </nav>
        )}
        {filtered.length === 0 ? (
          <div className={styles.emptyState}>
            <Search size={24} aria-hidden="true" />
            <h3>No systems found</h3>
            <p>{matchingComponents.length > 0 ? "This looks like a component. Open a match above to compare it across systems." : "Try another search or clear the filters to explore all systems."}</p>
            <Button type="button" onClick={() => changeFilters(EMPTY_FILTERS)}>
              Clear search and filters
            </Button>
          </div>
        ) : (
          <>
            <div ref={listRef} onClickCapture={rememberPosition} className={view === "grid" ? styles.grid : styles.list}>
              {filtered.slice(0, shown).map((system) => (
                <SystemCard key={system.id} system={system} view={view} />
              ))}
            </div>
            {hasMore && (
              <div ref={moreRef} className={styles.more}>
                <Button hierarchy="secondaryGray" size="lg" leadingIcon={<LoaderCircle aria-hidden="true" />} onClick={showMore}>
                  Show more
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
