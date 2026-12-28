import type { LucideIcon } from "lucide-react";
import styles from "./PanelEmptyState.module.css";

export function PanelEmptyState({ icon: Icon, title, reason, tone = "neutral" }: {
  icon: LucideIcon;
  title: string;
  reason: string;
  tone?: "neutral" | "positive";
}) {
  return (
    <div className={styles.empty} data-tone={tone}>
      <Icon size={24} strokeWidth={1.8} aria-hidden="true" />
      <p className={styles.title}>{title}</p>
      <p className={styles.reason}>{reason}</p>
    </div>
  );
}
