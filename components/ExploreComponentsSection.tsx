import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ComponentCard } from "./ComponentCard";
import type { CatalogComponent } from "@/lib/components-catalog";
import styles from "./ExploreComponentsSection.module.css";

export function ExploreComponentsSection({ components }: { components: CatalogComponent[] }) {
  return (
    <section className={styles.section} aria-labelledby="explore-components-title">
      <div className={styles.header}>
        <div>
          <h2 className={styles.eyebrow} id="explore-components-title">Explore by components</h2>
          <p className={styles.subtext}>
            Get to know the UI components shaping today&apos;s leading design systems.
          </p>
        </div>
        <Link className={styles.viewAll} href="/components">
          View all components
          <ArrowUpRight aria-hidden="true" size={16} strokeWidth={1.8} />
        </Link>
      </div>

      <div className={styles.grid}>
        {components.map((component) => <ComponentCard key={component.slug} component={component} />)}
      </div>
    </section>
  );
}
