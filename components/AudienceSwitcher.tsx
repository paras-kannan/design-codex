import { Code2, Palette } from "lucide-react";
import styles from "./AudienceSwitcher.module.css";

export type Audience = "design" | "developer";

const OPTIONS = [
  { value: "design", label: "I'm a designer", icon: Palette },
  { value: "developer", label: "I'm a developer", icon: Code2 },
] as const;

export function AudienceSwitcher({ value, onChange }: { value: Audience; onChange: (value: Audience) => void }) {
  return (
    <div className={styles.switcher} role="group" aria-labelledby="audience-title">
      {OPTIONS.map((option) => (
        <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
          <option.icon size={18} strokeWidth={1.8} aria-hidden="true" />
          {option.label}
        </button>
      ))}
    </div>
  );
}
