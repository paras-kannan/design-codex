import Fuse from "fuse.js";
import type { CatalogComponent } from "./components-catalog";
import { repoLink } from "./repo";
import type { DesignSystem } from "./types";

export type FilterGroup = "technology" | "includes" | "guidelines" | "status";
export type SortOption = "recommended" | "updated" | "name" | "stars" | "downloads";

export interface CatalogFilters extends Record<FilterGroup, string[]> {
  query: string;
  sort: SortOption;
}

// Only the major platforms, so the list stays short. Smaller ones can still be found with search.
const TECHNOLOGIES: Record<string, string[]> = {
  React: ["React"],
  "Web Components": ["Web Components", "Lightning Web Components"],
  "HTML and CSS": ["HTML", "CSS", "Sass", "Less"],
  Vue: ["Vue"],
  Angular: ["Angular"],
  "Tailwind CSS": ["Tailwind CSS"],
  iOS: ["iOS"],
  Android: ["Android", "Jetpack Compose"],
  "React Native": ["React Native"],
  Flutter: ["Flutter"],
};

export const TECHNOLOGY_OPTIONS = Object.keys(TECHNOLOGIES).map((name) => [name, name] as const);

export const INCLUDES_OPTIONS = [
  ["design-kit", "Design kit (Figma or Sketch)"], ["tokens", "Design tokens"], ["code", "Public source code"],
  ["package", "npm package"], ["storybook", "Storybook"], ["migration", "Migration guide"],
] as const;

export const GUIDELINES_OPTIONS = [
  ["accessibility", "Accessibility"], ["content", "Content and tone"], ["motion", "Motion"],
  ["forms", "Forms"], ["data-visualization", "Data visualisation"],
  ["internationalization", "Internationalisation"], ["dark-mode", "Dark mode"],
  ["navigation", "Navigation"], ["responsive-design", "Responsive design"],
] as const;

export function systemValues(system: DesignSystem, group: FilterGroup): string[] {
  if (group === "technology") {
    return Object.keys(TECHNOLOGIES).filter((name) => TECHNOLOGIES[name].some((framework) => system.frameworks.includes(framework)));
  }
  if (group === "guidelines") return system.guidance ?? [];
  if (group === "status") return [system.health];

  return [
    (system.has_designers_kit || system.figma_url || system.sketch_url) && "design-kit",
    (system.tokens_url || system.token_format) && "tokens", repoLink(system) && "code",
    system.npm_package && "package", system.storybook_url && "storybook", system.migration_url && "migration",
  ].filter((value): value is string => Boolean(value));
}

export function matchesFilters(system: DesignSystem, filters: CatalogFilters): boolean {
  const query = filters.query.trim().toLowerCase();
  const searchable = [system.name, system.company, system.description, ...system.frameworks, ...(system.guidance ?? []), ...(system.best_for ?? [])].join(" ").toLowerCase();
  if (query && !searchable.includes(query)) return false;

  const has = (group: FilterGroup) => (value: string) => systemValues(system, group).includes(value);
  // Technology and status: any choice may match. Included items and guidelines: the system needs all of them.
  return (["technology", "status"] as const).every((group) => filters[group].length === 0 || filters[group].some(has(group)))
    && (["includes", "guidelines"] as const).every((group) => filters[group].every(has(group)));
}

const GENERIC_SEARCH_WORDS = new Set(["design", "system", "systems"]);

function searchWords(value: string): string[] {
  const words = value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9]+/g) ?? [];
  const meaningful = words.filter((word) => ![...GENERIC_SEARCH_WORDS].some((generic) => editDistance(word, generic) <= 1));
  return meaningful.length ? meaningful : words;
}

function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  let beforePrevious = previous;
  for (let row = 1; row <= a.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= b.length; column += 1) {
      current[column] = Math.min(
        current[column - 1] + 1,
        previous[column] + 1,
        previous[column - 1] + Number(a[row - 1] !== b[column - 1]),
      );
      if (row > 1 && column > 1 && a[row - 1] === b[column - 2] && a[row - 2] === b[column - 1]) {
        current[column] = Math.min(current[column], beforePrevious[column - 2] + 1);
      }
    }
    beforePrevious = previous;
    previous = current;
  }
  return previous[b.length];
}

export function searchSystems(systems: DesignSystem[], query: string): DesignSystem[] {
  if (!query.trim()) return systems;
  // An exact technology name returns the same systems as its filter, plus any named after it.
  const exact = query.trim().toLowerCase();
  const usesTechnology = (system: DesignSystem) => system.frameworks.some((framework) => framework.toLowerCase() === exact);
  if (systems.some(usesTechnology)) {
    const isNamed = (system: DesignSystem) => `${system.name} ${system.company}`.toLowerCase().split(/[^a-z0-9.]+/).includes(exact);
    return [...systems.filter(isNamed), ...sortSystems(systems.filter((system) => !isNamed(system) && usesTechnology(system)), "recommended")];
  }

  const value = searchWords(query).join(" ");
  const options = {
    includeScore: true,
    useTokenSearch: true,
    tokenMatch: "all" as const,
    ignoreLocation: true,
    ignoreDiacritics: true,
    ignoreFieldNorm: true,
  };
  const identities = systems.map((system) => ({ system, identity: `${system.name} ${system.company}` }));
  const named = new Fuse(identities, {
    ...options,
    threshold: 0.3,
    keys: ["identity"],
  }).search(value);
  if (named.length) {
    const bestScore = named[0].score ?? 0;
    return named.filter(({ score }) => (score ?? 1) <= bestScore + 0.08).map(({ item }) => item.system);
  }

  const metadata = systems.map((system) => ({
    system,
    content: [system.description, ...system.frameworks, ...(system.guidance ?? []), ...(system.best_for ?? [])].join(" "),
  }));
  return new Fuse(metadata, {
    ...options,
    threshold: 0.2,
    keys: ["content"],
  }).search(value).map(({ item }) => item.system);
}

export type SearchableComponent = Pick<CatalogComponent, "name" | "slug" | "searchTerms">;

export function searchComponents(components: SearchableComponent[], query: string): SearchableComponent[] {
  const value = query.trim().toLowerCase().replace(/[\s-]+/g, " ");
  if (value.length < 3) return [];
  const singular = value.replace(/s$/, "");
  return components.filter(({ name, searchTerms = [] }) =>
    [name, ...searchTerms].some((label) => ` ${label.toLowerCase()}`.includes(` ${singular}`)));
}

export function suggestSystems(systems: DesignSystem[], query: string, limit = 6): DesignSystem[] {
  if (!query.trim()) return sortSystems(systems, "recommended").slice(0, limit);
  return searchSystems(systems, query).slice(0, limit);
}

export function sortSystems(systems: DesignSystem[], sort: SortOption): DesignSystem[] {
  const value = (system: DesignSystem, key: "stars" | "npm_weekly_downloads") => system.live[key] ?? -1;
  const updated = (system: DesignSystem) => Math.max(Date.parse(system.live.last_commit_at ?? ""), Date.parse(system.live.latest_release_at ?? "")) || 0;
  return [...systems].sort((a, b) => {
    if (sort === "name") return a.name.localeCompare(b.name);
    if (sort === "stars") return value(b, "stars") - value(a, "stars");
    if (sort === "downloads") return value(b, "npm_weekly_downloads") - value(a, "npm_weekly_downloads");
    if (sort === "updated") return updated(b) - updated(a);
    return b.recommendation_score - a.recommendation_score || a.name.localeCompare(b.name);
  });
}
