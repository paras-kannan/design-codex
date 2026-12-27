import { getCatalog } from "@/lib/catalog";
import { getComponentsCatalog } from "@/lib/components-catalog";
import { Hero } from "@/components/Hero";
import { InsideCodexSection } from "@/components/InsideCodexSection";
import { InsideDesignSystemSection } from "@/components/InsideDesignSystemSection";
import { FeaturedSystemsSection } from "@/components/FeaturedSystemsSection";
import { ExploreComponentsSection } from "@/components/ExploreComponentsSection";

const editorialFeaturedIds = [
  "fluent-ui", "adobe-spectrum", "shopify-polaris", "mozilla-protocol", "pinterest-gestalt",
  "vibe", "twilio-paste", "atlassian-design-system", "apple-developer-design-guidelines",
];

export default function Home() {
  const featuredIds = [
    "carbon",
    "github-primer",
    "aws-cloudscape-design-system",
    "adobe-spectrum",
    "fluent-ui",
    "atlassian-design-system",
    "shopify-polaris",
    "patternfly",
    "google-material-design",
    "alibaba-ant-design",
    "gitlab-design-system-pajamas",
    "apple-developer-design-guidelines",
    "chakra-ui",
    "gov-uk-design-system",
    "radix",
    "salesforce-lightning-design-system",
    "shadcn-ui",
  ];
  const catalog = getCatalog();
  const featuredSystems = featuredIds
    .map((id) => catalog.find((system) => system.id === id))
    .filter((system) => system !== undefined)
    .map(({ id, name, company, logo_path }) => ({
      id,
      name,
      company,
      logo_path,
    }));
  const editorialFeaturedSystems = editorialFeaturedIds
    .map((id) => catalog.find((system) => system.id === id))
    .filter((system) => system !== undefined);

  const components = getComponentsCatalog();
  const exploreComponents = ["progress-indicator", "alert", "dialog"]
    .map((slug) => components.find((component) => component.slug === slug))
    .filter((component) => component !== undefined);

  return (
    <main className="paper">
      <Hero systems={featuredSystems} />
      <InsideCodexSection
        systems={catalog}
      />
      <FeaturedSystemsSection systems={editorialFeaturedSystems} totalCount={catalog.length} />
      <ExploreComponentsSection components={exploreComponents} />
      <InsideDesignSystemSection />
    </main>
  );
}
