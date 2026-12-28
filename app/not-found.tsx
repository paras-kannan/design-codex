import type { Metadata } from "next";
import { ButtonLink } from "@/components/Button";
import { SiteHeader } from "@/components/SiteHeader";
import styles from "./not-found.module.css";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className={`paper ${styles.main}`}>
        <p className={styles.eyebrow}>404</p>
        <h1>We couldn&apos;t find that page</h1>
        <p className={styles.lead}>The link may be old, or the system may have been removed. Search above, or start from one of these.</p>
        <div className={styles.actions}>
          <ButtonLink href="/design-systems">Browse design systems</ButtonLink>
          <ButtonLink href="/components" hierarchy="secondaryGray">Compare components</ButtonLink>
        </div>
      </main>
    </>
  );
}
