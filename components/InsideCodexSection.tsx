import { ResourceIcon, type Resource } from "./ResourceIcon";
import styles from "./InsideCodexSection.module.css";

export type CodexFieldSystem = {
  id: string;
  name: string;
  company: string;
  github_repo?: string | null;
  figma_url?: string | null;
  tokens_url?: string | null;
  token_format?: string | null;
  frameworks?: string[];
};

type InsideCodexSectionProps = {
  systems: CodexFieldSystem[];
};

type StatFilterId = "react" | "figma" | "tokens" | "github";

const statIcons: Record<StatFilterId, Resource> = { react: "React", figma: "Figma", tokens: "Tokens", github: "GitHub" };

type StatFilter = {
  id: StatFilterId;
  label: string;
  count: number;
  ariaLabel: string;
};

export function InsideCodexSection({ systems }: InsideCodexSectionProps) {
  const reactCount = systems.filter((system) => system.frameworks?.includes("React")).length;
  const figmaCount = systems.filter((system) => system.figma_url).length;
  const tokenCount = systems.filter((system) => system.tokens_url || system.token_format).length;
  const githubCount = systems.filter((system) => system.github_repo).length;
  const statFilters: StatFilter[] = [
    {
      id: "react",
      label: "React",
      count: reactCount,
      ariaLabel: `Show ${reactCount} systems using React`,
    },
    {
      id: "figma",
      label: "Figma community",
      count: figmaCount,
      ariaLabel: `Show ${figmaCount} systems with Figma resources`,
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
    <section className={styles.inside} aria-label="Codex coverage">

      <div className={styles.statFilters}>
        {statFilters.map((filter) => (
          <div className={styles.stat} aria-label={filter.ariaLabel} key={filter.id}>
            <span className={`${styles.statNumber} type-research-stat`}>{filter.count}</span>
            <span className={styles.statLabel}>
              <ResourceIcon resource={statIcons[filter.id]} size={14} />
              {filter.label}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
