import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/Button";
import { SiteHeader } from "@/components/SiteHeader";
import { getComponentsCatalog } from "@/lib/components-catalog";
import { getImplementations, getNameDistribution } from "@/lib/component-relationships";
import { ComponentGallery } from "./ComponentGallery";
import styles from "./page.module.css";

export function generateStaticParams() {
  return getComponentsCatalog().map((component) => ({ slug: component.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const component = getComponentsCatalog().find((item) => item.slug === slug);
  if (!component) return {};
  const title = `${component.name} component`;
  const description = `${component.description} Compare how ${component.systemCount} design systems name, design and build the ${component.name.toLowerCase()} component, side by side.`;
  return {
    title,
    description,
    alternates: { canonical: `/components/${component.slug}` },
    openGraph: { title, description, url: `/components/${component.slug}`, siteName: "Design Codex", images: "/opengraph-image.png" },
  };
}

export default async function ComponentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const component = getComponentsCatalog().find((item) => item.slug === slug);
  if (!component) notFound();

  const names = getNameDistribution(slug);
  const implementations = getImplementations(slug);
  // Names other than the component's own, so a page never says "also called Button" on Button.
  const otherNames = names.filter((entry) => entry.name.toLowerCase() !== component.name.toLowerCase());
  const implementationsHeading =
    implementations.length === 0
      ? "Implementations"
      : `${component.name} across ${component.systemCount} design ${component.systemCount === 1 ? "system" : "systems"}`;

  return (
    <>
      <SiteHeader />
      <nav className={styles.backBar} aria-label="Back navigation">
        <div className={styles.backBarInner}>
          <ButtonLink href="/components" hierarchy="tertiaryGray" leadingIcon={<ArrowLeft aria-hidden="true" />}>
            Back to components
          </ButtonLink>
        </div>
      </nav>
      <main className={`paper ${styles.main}`}>
        <header className={styles.hero}>
          <h1>{component.name}</h1>
          <p className={styles.description}>{component.description}</p>
          <div className={styles.meta}>
            <span>{component.category} component</span>
            {otherNames.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>Also called</span>
                <ul className={styles.nameList} aria-label="Other names">
                  {otherNames.map((entry) => (
                    <li key={entry.name} className={styles.nameBadge}>{entry.name}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </header>


        <section className={styles.section} aria-labelledby="systems-title">
          <h2 id="systems-title">{implementationsHeading}</h2>
          {implementations.length > 0 && (
            <p className={styles.sectionLead}>
              Each card is one design system&apos;s {component.name.toLowerCase()}. Open a card to see it in that system&apos;s docs.
            </p>
          )}
          {implementations.length === 0 ? (
            <p className={styles.empty}>No verified design systems found yet for this component.</p>
          ) : (
            <ComponentGallery implementations={implementations} specimenType={component.specimenType} componentName={component.name} />
          )}
        </section>
      </main>
    </>
  );
}
