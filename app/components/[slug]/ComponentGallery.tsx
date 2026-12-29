"use client";

import { Accessibility, ArrowUpRight, BookOpen, Check, ChevronDown, PanelsTopLeft, type LucideIcon } from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCloseDetailsOnOutsideClick } from "@/lib/use-close-details-outside";
import type { Implementation } from "@/lib/component-relationships";
import { Button } from "@/components/Button";
import { ComponentSpecimen } from "@/components/ComponentSpecimen";
import type { ComponentSpecimenType } from "@/lib/components-catalog";
import styles from "./ComponentGallery.module.css";
import filterStyles from "@/components/FilterBar.module.css";
import { MobileFilters } from "@/components/MobileFilters";
import { ResourceIcon } from "@/components/ResourceIcon";
import { SearchInput } from "@/components/SearchInput";
import { TechnologyIcon } from "@/components/TechnologyIcon";

// Resources shown as small icons on each card; the label lives in the tooltip and screen reader text.
const FEATURE_ICONS: Record<string, LucideIcon | "Figma" | "Tokens"> = {
  Guidelines: BookOpen,
  Accessibility,
  "Design kit": "Figma",
  Tokens: "Tokens",
  Examples: PanelsTopLeft,
};

function FeatureIcon({ feature }: { feature: string }) {
  const icon = FEATURE_ICONS[feature];
  if (icon === "Figma" || icon === "Tokens") return <ResourceIcon resource={icon} size={14} />;
  const Icon = icon ?? BookOpen;
  return <Icon size={14} strokeWidth={1.8} aria-hidden="true" />;
}

function uniqueSorted(values: string[]): string[] {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
}

function PillFilter({ label, options, selected, onChange }: {
  label: string; options: string[]; selected: string[]; onChange: (values: string[]) => void;
}) {
  return (
    <details name="gallery-filter" className={filterStyles.filter}>
      <summary>
        {label}
        {selected.length > 0 && <span className={filterStyles.count}>{selected.length}</span>}
        <ChevronDown size={15} aria-hidden="true" />
      </summary>
      <fieldset className={filterStyles.menu}>
        <legend className={filterStyles.srOnly}>{label}</legend>
        {options.map((option) => {
          const checked = selected.includes(option);
          return (
            <label key={option} className={filterStyles.option}>
              <input
                className={filterStyles.srOnly}
                type="checkbox"
                name={label}
                value={option}
                checked={checked}
                onChange={() => onChange(checked ? selected.filter((item) => item !== option) : [...selected, option])}
              />
              <i className={filterStyles.checkbox}>{checked && <Check size={13} aria-hidden="true" />}</i>
              <span>{option}</span>
            </label>
          );
        })}
      </fieldset>
    </details>
  );
}

export function ComponentGallery({ implementations, specimenType, componentName }: { implementations: Implementation[]; specimenType: ComponentSpecimenType; componentName: string }) {
  const techOptions = useMemo(() => uniqueSorted(implementations.flatMap((item) => item.tech)), [implementations]);
  const featureOptions = useMemo(() => uniqueSorted(implementations.flatMap((item) => item.features)), [implementations]);

  const [query, setQuery] = useState("");
  const [activeTech, setActiveTech] = useState<string[]>([]);
  const [activeFeatures, setActiveFeatures] = useState<string[]>([]);
  const stickySentinelRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  useCloseDetailsOnOutsideClick(controlsRef);
  const [isControlsStuck, setIsControlsStuck] = useState(false);

  useEffect(() => {
    const sentinel = stickySentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(([entry]) => {
      setIsControlsStuck(!entry.isIntersecting && entry.boundingClientRect.top < 8);
    }, { rootMargin: "-8px 0px 0px" });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const filtered = implementations.filter(
    (item) =>
      // The id keeps the full name, so "talend" finds the system shown as "Coral".
      words.every((word) => `${item.systemName} ${item.systemId}`.toLowerCase().includes(word)) &&
      (activeTech.length === 0 || activeTech.some((tech) => item.tech.includes(tech))) &&
      (activeFeatures.length === 0 || activeFeatures.some((feature) => item.features.includes(feature))),
  );

  const activeCount = activeTech.length + activeFeatures.length;

  return (
    <div>
      <div ref={stickySentinelRef} className={styles.stickySentinel} aria-hidden="true" />
      {implementations.length > 1 && (
        <div ref={controlsRef} className={styles.controls} data-stuck={isControlsStuck}>
          <div className={styles.searchWrap}>
            <SearchInput
              aria-label="Search design systems by name"
              placeholder="Search design systems…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onClear={() => setQuery("")}
            />
          </div>
          {techOptions.length > 0 && <PillFilter label="Tech" options={techOptions} selected={activeTech} onChange={setActiveTech} />}
          {featureOptions.length > 0 && <PillFilter label="Resources" options={featureOptions} selected={activeFeatures} onChange={setActiveFeatures} />}
          {activeCount > 0 && (
            <Button className={filterStyles.desktopOnly} hierarchy="tertiaryGray" onClick={() => { setActiveTech([]); setActiveFeatures([]); }}>
              Clear filters
            </Button>
          )}
          <MobileFilters
            groups={[
              { label: "Tech", options: techOptions.map((value) => ({ value, label: value })), selected: activeTech, onChange: setActiveTech },
              { label: "Resources", options: featureOptions.map((value) => ({ value, label: value })), selected: activeFeatures, onChange: setActiveFeatures },
            ].filter((group) => group.options.length > 0)}
            resultCount={filtered.length}
            onClear={() => { setActiveTech([]); setActiveFeatures([]); }}
          />
        </div>
      )}

      <p className={styles.srOnly} role="status">
        {query.trim() || activeCount > 0 ? `${filtered.length} of ${implementations.length} results shown` : ""}
      </p>
      {filtered.length === 0 ? (
        <p className={styles.empty}>
          {words.length > 0 ? `No design system matches “${query.trim()}” here.` : "No implementations match these filters."}
        </p>
      ) : (
        <ul className={styles.grid}>
          {filtered.map((item) => (
            <li key={`${item.systemId}-${item.matchedComponentName}`} className={styles.card}>
              <div
                className={styles.preview}
                style={item.previewBackground ? { backgroundColor: item.previewBackground } : undefined}
              >
                {item.matchedComponentName.toLowerCase() !== componentName.toLowerCase() && (
                  <span className={styles.variantTag}>{item.matchedComponentName}</span>
                )}
                {item.screenshotPath ? (
                  <Image
                    src={`${item.screenshotPath}?bg=${encodeURIComponent(item.sourceBackground ?? "unknown")}`}
                    alt=""
                    fill
                    className={styles.previewImage}
                    unoptimized
                  />
                ) : (
                  <div className={styles.wireframe}>
                    <ComponentSpecimen type={specimenType} />
                    <span className={styles.wireframeLabel}>Wireframe · see docs</span>
                  </div>
                )}
              </div>
              <div className={styles.body}>
                <a
                  href={item.componentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.nameRow}
                  aria-label={`${item.systemName} ${item.matchedComponentName} docs (opens in a new tab)`}
                >
                  {item.logo ? (
                    <Image className={styles.logo} src={item.logo} alt="" width={24} height={24} />
                  ) : (
                    <span className={`${styles.logo} ${styles.logoFallback}`} aria-hidden="true">{item.systemName.charAt(0)}</span>
                  )}
                  <span className={styles.name} title={item.systemName}>{item.systemName}</span>
                  <span className={styles.docsLink}>
                    Docs <ArrowUpRight size={14} aria-hidden="true" />
                  </span>
                </a>
                {(item.tech.length > 0 || item.features.length > 0) && (
                  <div className={styles.chips}>
                    {item.tech.length > 0 && (
                      <span className={styles.chip} title={item.tech.join(", ")}>
                        <TechnologyIcon technology={item.tech[0]} />
                        {item.tech[0]}
                        {item.tech.length > 1 && <span className={styles.more}>+{item.tech.length - 1}</span>}
                      </span>
                    )}
                    {item.features.length > 0 && (
                      <span className={styles.featureIcons}>
                        {item.features.map((feature) => (
                          <span key={feature} className={styles.featureIcon} title={feature}>
                            <FeatureIcon feature={feature} />
                            <span className={styles.srOnly}>{feature}</span>
                          </span>
                        ))}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
