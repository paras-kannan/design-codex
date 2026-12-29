import { Archive, CircleCheck, CircleHelp, CodeXml, Clock, TriangleAlert } from "lucide-react";
import type { HealthLabel } from "@/lib/types";
import styles from "./HealthFlag.module.css";

export const HEALTH_FLAG = {
  Active: { icon: CircleCheck, text: "Active", title: "Commits or releases in the last 3 months." },
  Slowing: { icon: Clock, text: "Slowing", title: "No commits or releases in the last 3+ months." },
  Stale: { icon: TriangleAlert, text: "Stale", title: "No commits or releases in over a year." },
  Archived: { icon: Archive, text: "Repo archived", title: "This GitHub repository is archived and gets no more updates. The system may continue somewhere else." },
  NoCode: { icon: CodeXml, text: "No public code", title: "This system doesn't share a public code repository or package, so its upkeep can't be measured." },
  Unknown: { icon: CircleHelp, text: "No data", title: "Commit history unavailable, maintenance status not verified." },
} as const;

export function HealthFlag({ health }: { health: HealthLabel }) {
  const flag = HEALTH_FLAG[health];
  return (
    <span className={styles.healthFlag} data-level={health} title={flag.title}>
      <flag.icon size={14} strokeWidth={2} aria-hidden="true" />
      {flag.text}
    </span>
  );
}
