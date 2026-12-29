// Systems whose catalog logo is missing or shows the parent brand poorly.
const LOGO_OVERRIDES: Record<string, string> = {
  carbon: "/carbon-logo.png",
  "google-material-design": "/system-logos/materialdesign.svg",
  patternfly: "/system-logos/patternfly.svg",
  "gitlab-design-system-pajamas": "/system-logos/gitlab.svg",
};

export function systemLogo(system: { id: string; logo_path?: string }): string | null {
  return LOGO_OVERRIDES[system.id] ?? system.logo_path ?? null;
}

// Square icons for component cards, mostly from each system's favicon, for systems whose catalog logo has text.
// null: no usable icon (Nigeria's is the national coat of arms), so the card shows its initial.
const SQUARE_ICONS: Record<string, string | null> = {
  "adjust-atlas": "/system-logos/icons/adjust-atlas.png",
  "amplify-ui": "/system-logos/icons/amplify-ui.svg",
  "aws-cloudscape-design-system": "/system-logos/icons/aws-cloudscape-design-system.svg",
  "bbc-gel-global-experience-language": "/system-logos/icons/bbc-gel-global-experience-language.png",
  "bold-bridge-design-system": "/system-logos/icons/bold-bridge-design-system.png",
  "british-gas-nucleus": "/system-logos/icons/british-gas-nucleus.svg",
  "buzzvil-design-system": "/system-logos/icons/buzzvil-design-system.png",
  cedar: "/system-logos/icons/cedar.svg",
  "dell-design-system": "/system-logos/icons/dell-design-system.png",
  "instructure-ui": "/system-logos/icons/instructure-ui.png",
  "just-eat-takeaway-com-pie-design-system": "/system-logos/icons/just-eat-takeaway-com-pie-design-system.svg",
  "marvel-styleguide": "/system-logos/icons/marvel-styleguide.png",
  "mesh-design-system": "/system-logos/icons/mesh-design-system.svg",
  "michelin-motion": "/system-logos/icons/michelin-motion.png",
  "morningstar-design-system": "/system-logos/icons/morningstar-design-system.svg",
  "nhs-uk-service-manual": "/system-logos/icons/nhs-uk-service-manual.png",
  nordhealth: "/system-logos/icons/nordhealth.svg",
  "nsw-design-system": "/system-logos/icons/nsw-design-system.svg",
  reshaped: "/system-logos/icons/reshaped.svg",
  "samsung-design-system": "/system-logos/icons/samsung-design-system.png",
  "scottish-government-design-system": "/system-logos/icons/scottish-government-design-system.png",
  "siemens-ix": "/system-logos/icons/siemens-ix.svg",
  "singapore-government-design-system": "/system-logos/icons/singapore-government-design-system.svg",
  "the-guardian-source": "/system-logos/icons/the-guardian-source.png",
  "u-s-cms-gov-design-system": "/system-logos/icons/u-s-cms-gov-design-system.png",
  "untitled-ui": "/system-logos/icons/untitled-ui.png",
  ux4g: "/system-logos/icons/ux4g.png",
  "visa-product-design-system": "/system-logos/icons/visa-product-design-system.png",
  "wmca-design-system": "/system-logos/icons/wmca-design-system.png",
  "nigerian-design-system": null,
};

export function systemIcon(system: { id: string; logo_path?: string }): string | null {
  const icon = SQUARE_ICONS[system.id];
  return icon === undefined ? systemLogo(system) : icon;
}
