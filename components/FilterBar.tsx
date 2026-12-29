import { Check, ChevronDown, LayoutGrid, List, Search } from "lucide-react";
import { useRef, useState } from "react";
import { useCloseDetailsOnOutsideClick } from "@/lib/use-close-details-outside";
import { Button } from "@/components/Button";
import { HEALTH_FLAG } from "@/components/HealthFlag";
import { MobileFilters, type MobileFilterGroup } from "@/components/MobileFilters";
import type { DesignSystem, HealthLabel } from "@/lib/types";
import {
  GUIDELINES_OPTIONS, INCLUDES_OPTIONS, TECHNOLOGY_OPTIONS, systemValues,
  type CatalogFilters, type FilterGroup, type SortOption,
} from "@/lib/catalog-filters";
import styles from "./FilterBar.module.css";

export type Filters = CatalogFilters;

const SORT_OPTIONS: [SortOption, string][] = [
  ["recommended", "Recommended"], ["updated", "Recently updated"], ["name", "Name A–Z"],
  ["stars", "Most GitHub stars"], ["downloads", "Most downloaded"],
];

const SEARCHABLE_FROM = 12; // shorter lists are quicker to read than to search

function FilterMenu({ label, group, options, systems, filters, onChange }: {
  label: string; group: FilterGroup; options: readonly (readonly [string, string])[];
  systems: DesignSystem[]; filters: CatalogFilters; onChange: (filters: CatalogFilters) => void;
}) {
  const selected = filters[group];
  const [query, setQuery] = useState("");
  const visibleOptions = options.filter(([value, optionLabel]) =>
    `${optionLabel} ${value}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <details name="catalog-filter" className={styles.filter}>
      <summary>{label}{selected.length > 0 && <span className={styles.count}>{selected.length}</span>}<ChevronDown size={15} aria-hidden="true" /></summary>
      <fieldset className={styles.menu}>
        <legend className={styles.srOnly}>{label}</legend>
        {options.length >= SEARCHABLE_FROM && (
          <input
            className={styles.menuSearch}
            type="search"
            aria-label={`Search ${label.toLowerCase()} filters`}
            placeholder={`Search ${label.toLowerCase()}`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        )}
        {visibleOptions.length === 0 && (
          <div className={styles.noResults}>
            <Search size={18} aria-hidden="true" />
            <span>No results</span>
          </div>
        )}
        {visibleOptions.map(([value, optionLabel]) => {
          const checked = selected.includes(value);
          const count = systems.filter((system) => systemValues(system, group).includes(value)).length;
          return (
            <label key={value} className={styles.option}>
              <input
                className={styles.srOnly}
                type="checkbox"
                name={group}
                value={value}
                checked={checked}
                disabled={count === 0}
                onChange={() => onChange({ ...filters, [group]: checked ? selected.filter((item) => item !== value) : [...selected, value] })}
              />
              <i className={styles.checkbox}>{checked && <Check size={13} aria-hidden="true" />}</i>
              <span>{optionLabel}</span><small>{count}</small>
            </label>
          );
        })}
      </fieldset>
    </details>
  );
}

export function FilterBar({ systems, filters, onChange, view, onViewChange, resultCount }: {
  systems: DesignSystem[]; filters: CatalogFilters; onChange: (filters: CatalogFilters) => void; resultCount: number;
  view?: "grid" | "list"; onViewChange?: (view: "grid" | "list") => void;
}) {
  const toolbarRef = useRef<HTMLDivElement>(null);
  const status = (Object.keys(HEALTH_FLAG) as HealthLabel[])
    .filter((health) => systems.some((system) => system.health === health))
    .map((health) => [health, HEALTH_FLAG[health].text] as const);
  const groups: [string, FilterGroup, readonly (readonly [string, string])[]][] = [
    ["Technology", "technology", TECHNOLOGY_OPTIONS], ["What's included", "includes", INCLUDES_OPTIONS],
    ["Guidelines", "guidelines", GUIDELINES_OPTIONS], ["Status", "status", status],
  ];
  const activeCount = groups.reduce((total, [, group]) => total + filters[group].length, 0);
  const sortLabel = SORT_OPTIONS.find(([value]) => value === filters.sort)?.[1];
  const clearFilters = () => onChange({ ...filters, technology: [], includes: [], guidelines: [], status: [] });
  const mobileGroups: MobileFilterGroup[] = groups.map(([label, group, options]) => ({
    label,
    options: options.map(([value, optionLabel]) => ({
      value, label: optionLabel, count: systems.filter((system) => systemValues(system, group).includes(value)).length,
    })),
    selected: filters[group],
    onChange: (selected) => onChange({ ...filters, [group]: selected }),
  }));

  useCloseDetailsOnOutsideClick(toolbarRef);

  return (
    <div ref={toolbarRef} className={styles.toolbar}>
      <MobileFilters
        groups={mobileGroups}
        resultCount={resultCount}
        onClear={clearFilters}
        sort={{ value: filters.sort, options: SORT_OPTIONS, onChange: (sort) => onChange({ ...filters, sort }) }}
      />
      <div className={styles.filters}>
        {groups.map(([label, group, options]) => (
          <FilterMenu key={group} label={label} group={group} options={options} systems={systems} filters={filters} onChange={onChange} />
        ))}
        {activeCount > 0 && (
          <Button
            hierarchy="tertiaryGray"
            onClick={clearFilters}
          >
            Clear all
          </Button>
        )}
      </div>
      <details name="catalog-filter" className={`${styles.filter} ${styles.sort}`}>
        <summary>{sortLabel}<ChevronDown size={15} aria-hidden="true" /></summary>
        <fieldset className={styles.menu}>
          <legend className={styles.srOnly}>Sort systems</legend>
          {SORT_OPTIONS.map(([value, label]) => (
            <label key={value} className={styles.option}>
              <input className={styles.srOnly} type="radio" name="catalog-sort" value={value} checked={filters.sort === value} onChange={() => onChange({ ...filters, sort: value })} />
              <span>{label}</span>{filters.sort === value && <Check size={15} aria-hidden="true" />}
            </label>
          ))}
        </fieldset>
      </details>
      {view && onViewChange && (
        <div className={styles.viewToggle} aria-label="Catalog view">
          <button type="button" aria-label="Grid view" aria-pressed={view === "grid"} onClick={() => onViewChange("grid")}><LayoutGrid size={16} /></button>
          <button type="button" aria-label="List view" aria-pressed={view === "list"} onClick={() => onViewChange("list")}><List size={16} /></button>
        </div>
      )}
    </div>
  );
}
