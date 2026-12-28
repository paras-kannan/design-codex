// Systems whose catalog logo is missing or shows the parent brand poorly.
const LOGO_OVERRIDES: Record<string, string> = {
  carbon: "/carbon-logo.png",
  "google-material-design": "/system-logos/materialdesign.svg",
  patternfly: "/system-logos/redhat.svg",
  "gitlab-design-system-pajamas": "/system-logos/gitlab.svg",
};

export function systemLogo(system: { id: string; logo_path?: string }): string | null {
  return LOGO_OVERRIDES[system.id] ?? system.logo_path ?? null;
}
