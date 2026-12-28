import { systemValues } from "@/lib/catalog-filters";
import type { DesignSystem } from "@/lib/types";
import { ResourceIcon, type Resource } from "./ResourceIcon";
import styles from "./InsideCodexSection.module.css";

type InsideCodexSectionProps = {
  systems: DesignSystem[];
};

type StatFilterId = "all" | "react" | "figma" | "tokens" | "github";

const statIcons: Record<StatFilterId, Resource> = { all: "All", react: "React", figma: "Design kit", tokens: "Tokens", github: "GitHub" };

type StatFilter = {
  id: StatFilterId;
  label: string;
  count: number;
  ariaLabel: string;
};

export function InsideCodexSection({ systems }: InsideCodexSectionProps) {
  const reactCount = systems.filter((system) => system.frameworks?.includes("React")).length;
  const figmaCount = systems.filter((system) => systemValues(system, "resources").includes("design-kit")).length;
  const tokenCount = systems.filter((system) => system.tokens_url || system.token_format).length;
  const githubCount = systems.filter((system) => system.github_repo).length;
  const statFilters: StatFilter[] = [
    {
      id: "all",
      label: "All systems",
      count: systems.length,
      ariaLabel: `Show all ${systems.length} systems`,
    },
    {
      id: "react",
      label: "React",
      count: reactCount,
      ariaLabel: `Show ${reactCount} systems using React`,
    },
    {
      id: "figma",
      label: "Designer kits",
      count: figmaCount,
      ariaLabel: `Show ${figmaCount} systems with designer kits`,
    },
    {
      id: "tokens",
      label: "Token documentation",
      count: tokenCount,
      ariaLabel: `Show ${tokenCount} systems with tokens`,
    },
    {
      id: "github",
      label: "GitHub repo reference",
      count: githubCount,
      ariaLabel: `Show ${githubCount} systems with GitHub resources`,
    },
  ];

  return (
    <section className={styles.inside} aria-labelledby="inside-codex-title">
      <p id="inside-codex-title" className={styles.eyebrow}>
        Inside Design Codex
      </p>

      <div className={styles.statFilters} aria-label="Codex coverage">
        {statFilters.map((filter) => (
          <div className={styles.statCard} aria-label={filter.ariaLabel} key={filter.id}>
            <span className={styles.statIcon}><ResourceIcon resource={statIcons[filter.id]} size={18} /></span>
            <span className={`${styles.statNumber} type-research-stat`}>{filter.count}</span>
            <span className={styles.statLabel}>{filter.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
