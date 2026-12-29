import type { HealthLabel, LiveData } from "./types";

const ACTIVE_THRESHOLD_DAYS = 90;
const SLOWING_THRESHOLD_DAYS = 365;

export function computeHealthLabel(live: LiveData, hasPublicCode = true): HealthLabel {
  // Checked first: a repo can be archived days after its last commit.
  if (live.archived) return "Archived";
  // Without a public repo, the npm release date is the best sign of upkeep.
  const updated_at = live.last_commit_at ?? live.latest_release_at;
  if (!updated_at) {
    return hasPublicCode ? "Unknown" : "NoCode";
  }

  const daysSinceUpdate =
    (Date.now() - new Date(updated_at).getTime()) / (1000 * 60 * 60 * 24);

  if (daysSinceUpdate <= ACTIVE_THRESHOLD_DAYS) {
    return "Active";
  }
  if (daysSinceUpdate <= SLOWING_THRESHOLD_DAYS) {
    return "Slowing";
  }
  return "Stale";
}
