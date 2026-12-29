import type { CuratedSystem } from "./types";

export type RepoHost = "GitHub" | "GitLab" | "Bitbucket";

// Where a system's source lives. repo_url is only set for repos outside GitHub.
export function repoLink(system: Pick<CuratedSystem, "github_repo" | "repo_url">): { url: string; host: RepoHost } | null {
  if (system.github_repo) return { url: `https://github.com/${system.github_repo}`, host: "GitHub" };
  if (!system.repo_url) return null;
  return { url: system.repo_url, host: new URL(system.repo_url).hostname === "bitbucket.org" ? "Bitbucket" : "GitLab" };
}
