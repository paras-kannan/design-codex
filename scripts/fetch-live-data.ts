import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { getCatalog } from "../lib/catalog";
import { repoLink } from "../lib/repo";
import type { CommitWeek, CuratedSystem, LiveData, LiveDataMap } from "../lib/types";

const LIVE_PATH = path.join(process.cwd(), "data", "live.json");

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const GITHUB_HEADERS: Record<string, string> = {
  Accept: "application/vnd.github+json",
  ...(GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {}),
};

const EMPTY_LIVE: LiveData = {
  stars: null,
  archived: null,
  open_issues: null,
  issues_enabled: null,
  last_commit_at: null,
  contributors_count: null,
  latest_release_tag: null,
  latest_release_at: null,
  npm_weekly_downloads: null,
  npm_package_size_kb: null,
  fetched_at: null,
  commit_activity: null,
  top_issues: null,
};

async function fetchCommitActivity(repo: string): Promise<CommitWeek[] | null> {
  const res = await fetch(`https://api.github.com/repos/${repo}/stats/commit_activity`, {
    headers: GITHUB_HEADERS,
  });
  if (res.status === 202 || !res.ok) return null; // stats still computing or failed; next run retries
  const weeks: {
  week: number;
  total: number;
  days: number[];
}[] = await res.json();
  if (!Array.isArray(weeks) || weeks.length === 0) return null;

  const cutoff = Date.now() - 365 * 24 * 60 * 60 * 1000;
  return weeks
    .filter((week) => week.week * 1000 >= cutoff)
    .sort((a, b) => a.week - b.week)
   .map((week) => ({ week: new Date(week.week * 1000).toISOString().slice(0, 10), commits: week.total, days: week.days }));
}

const ISSUES_QUERY = `query($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    hasIssuesEnabled
    issues(states: OPEN, first: 3, orderBy: { field: COMMENTS, direction: DESC }) {
      totalCount
      nodes { number title url comments { totalCount } labels(first: 10) { nodes { name } } }
    }
  }
}`;

type IssuesRepository = {
  hasIssuesEnabled: boolean;
  issues: {
    totalCount: number;
    nodes: Array<{
      number: number;
      title: string;
      url: string;
      comments: { totalCount: number };
      labels: { nodes: Array<{ name: string }> } | null;
    }>;
  };
};

// GraphQL, because REST counts pull requests as issues. Needs GITHUB_TOKEN; without one these fields stay null.
async function fetchIssues(repo: string): Promise<Pick<LiveData, "open_issues" | "issues_enabled" | "top_issues">> {
  const [owner, name] = repo.split("/");
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { ...GITHUB_HEADERS, "Content-Type": "application/json" },
    body: JSON.stringify({ query: ISSUES_QUERY, variables: { owner, name } }),
  });
  const body: { data?: { repository: IssuesRepository | null } } | null = res.ok ? await res.json() : null;
  const repository = body?.data?.repository;
  if (!repository) {
    console.warn(`[${repo}] issue fetch failed: ${res.status}`);
    return { open_issues: null, issues_enabled: null, top_issues: null };
  }
  if (!repository.hasIssuesEnabled) return { open_issues: null, issues_enabled: false, top_issues: null };

  return {
    open_issues: repository.issues.totalCount,
    issues_enabled: true,
    top_issues: repository.issues.nodes.map((issue) => ({
      number: issue.number,
      title: issue.title,
      comments: issue.comments.totalCount,
      html_url: issue.url,
      labels: issue.labels?.nodes.map((label) => label.name) ?? [],
    })),
  };
}

async function fetchGithubData(repo: string): Promise<Partial<LiveData>> {
  const repoRes = await fetch(`https://api.github.com/repos/${repo}`, {
    headers: GITHUB_HEADERS,
  });
  if (!repoRes.ok) {
    throw new Error(`GitHub repo fetch failed for ${repo}: ${repoRes.status}`);
  }
  const repoData = await repoRes.json();

  let contributors_count: number | null = null;
  const contributorsRes = await fetch(
    `https://api.github.com/repos/${repo}/contributors?per_page=1&anon=true`,
    { headers: GITHUB_HEADERS },
  );
  if (contributorsRes.ok) {
    const link = contributorsRes.headers.get("link");
    const lastPageMatch = link?.match(/[?&]page=(\d+)>;\s*rel="last"/);
    if (lastPageMatch) {
      contributors_count = Number(lastPageMatch[1]);
    } else {
      const body = await contributorsRes.json();
      contributors_count = Array.isArray(body) ? body.length : null;
    }
  }

  let latest_release_tag: string | null = null;
  let latest_release_at: string | null = null;
  const releaseRes = await fetch(
    `https://api.github.com/repos/${repo}/releases/latest`,
    { headers: GITHUB_HEADERS },
  );
  if (releaseRes.ok) {
    const releaseData = await releaseRes.json();
    latest_release_tag = releaseData.tag_name ?? null;
    latest_release_at = releaseData.published_at ?? null;
  }

  const [commit_activity, issues] = await Promise.all([
    fetchCommitActivity(repo),
    fetchIssues(repo),
  ]);

  return {
    stars: repoData.stargazers_count ?? null,
    archived: repoData.archived ?? null,
    last_commit_at: repoData.pushed_at ?? null,
    contributors_count,
    latest_release_tag,
    latest_release_at,
    commit_activity,
    ...issues,
  };
}

async function fetchNpmData(pkg: string): Promise<Partial<LiveData>> {
  let npm_weekly_downloads: number | null = null;
  const downloadsRes = await fetch(
    `https://api.npmjs.org/downloads/point/last-week/${pkg}`,
  );
  if (downloadsRes.ok) {
    const body = await downloadsRes.json();
    npm_weekly_downloads = body.downloads ?? null;
  }

  let npm_package_size_kb: number | null = null;
  const sizeRes = await fetch(
    `https://bundlephobia.com/api/size?package=${encodeURIComponent(pkg)}`,
  );
  if (sizeRes.ok) {
    const body = await sizeRes.json();
    if (typeof body.gzip === "number") {
      npm_package_size_kb = Math.round(body.gzip / 1024);
    }
  }

  return { npm_weekly_downloads, npm_package_size_kb };
}

// Groups commit dates into the Sunday-based weeks GitHub reports.
function weeksFrom(dates: string[]): CommitWeek[] {
  const day = 24 * 60 * 60 * 1000;
  const thisWeek = Math.floor((Date.now() - new Date().getUTCDay() * day) / day) * day;
  const weeks = Array.from({ length: 52 }, (_, i) => ({ start: thisWeek - (51 - i) * 7 * day, days: Array<number>(7).fill(0) }));
  for (const date of dates) {
    const time = Date.parse(date);
    const week = weeks.find(({ start }) => time >= start && time < start + 7 * day);
    if (week) week.days[Math.floor((time - week.start) / day)] += 1;
  }
  return weeks.map(({ start, days }) => ({
    week: new Date(start).toISOString().slice(0, 10),
    commits: days.reduce((sum, count) => sum + count, 0),
    days,
  }));
}

const MAX_COMMIT_PAGES = 80; // 100 commits each; more than a year of any repo listed today

async function getJson<T>(url: string): Promise<{ data: T; headers: Headers }> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return { data: await res.json(), headers: res.headers };
}

type GitlabIssue = { iid: number; title: string; user_notes_count: number; web_url: string; labels: string[] };

async function fetchGitlabData(repoUrl: string): Promise<Partial<LiveData>> {
  const api = `https://gitlab.com/api/v4/projects/${encodeURIComponent(new URL(repoUrl).pathname.slice(1))}`;
  const since = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString();
  const [project, contributors, releases, stats, issues, latest] = await Promise.all([
    getJson<{ star_count: number; archived?: boolean }>(api),
    getJson<unknown[]>(`${api}/repository/contributors?per_page=1`),
    getJson<{ tag_name: string; released_at: string }[]>(`${api}/releases?per_page=1`),
    getJson<{ statistics: { counts: { opened: number } } }>(`${api}/issues_statistics?scope=all`),
    getJson<GitlabIssue[]>(`${api}/issues?state=opened&scope=all&order_by=popularity&per_page=100`),
    getJson<{ committed_date: string }[]>(`${api}/repository/commits?per_page=1`),
  ]);
  const dates: string[] = [];
  let page = "1";
  for (let i = 0; page && i < MAX_COMMIT_PAGES; i++) {
    const { data, headers } = await getJson<{ committed_date: string; parent_ids: string[] }[]>(
      `${api}/repository/commits?since=${since}&per_page=100&page=${page}`,
    );
    // GitHub's commit stats leave out merge commits, so do the same here.
    dates.push(...data.filter((commit) => commit.parent_ids.length < 2).map((commit) => commit.committed_date));
    page = headers.get("x-next-page") ?? "";
  }
  return {
    stars: project.data.star_count,
    archived: project.data.archived ?? false, // GitLab only sends this field to signed-in users
    contributors_count: Number(contributors.headers.get("x-total")) || null,
    latest_release_tag: releases.data[0]?.tag_name ?? null,
    latest_release_at: releases.data[0]?.released_at ?? null,
    last_commit_at: latest.data[0]?.committed_date ?? null,
    open_issues: stats.data.statistics.counts.opened,
    issues_enabled: true,
    // GitLab can't sort by comment count, so take the most commented of the 100 most upvoted.
    top_issues: issues.data
      .sort((a, b) => b.user_notes_count - a.user_notes_count)
      .slice(0, 3)
      .map((issue) => ({ number: issue.iid, title: issue.title, comments: issue.user_notes_count, html_url: issue.web_url, labels: issue.labels })),
    commit_activity: weeksFrom(dates),
  };
}

// Bitbucket has no stars, and its contributor list isn't available through the API.
async function fetchBitbucketData(repoUrl: string): Promise<Partial<LiveData>> {
  const api = `https://api.bitbucket.org/2.0/repositories/${new URL(repoUrl).pathname.slice(1)}`;
  const { data: repo } = await getJson<{ has_issues: boolean }>(api);
  const yearAgo = Date.now() - 365 * 24 * 60 * 60 * 1000;
  const dates: string[] = [];
  let next: string | undefined = `${api}/commits?pagelen=100`;
  for (let i = 0; next && i < MAX_COMMIT_PAGES; i++) {
    const { data }: { data: { values: { date: string }[]; next?: string } } = await getJson(next);
    dates.push(...data.values.map((commit) => commit.date));
    next = Date.parse(dates.at(-1) ?? "") > yearAgo ? data.next : undefined;
  }
  return { last_commit_at: dates[0] ?? null, issues_enabled: repo.has_issues, commit_activity: weeksFrom(dates) };
}

async function fetchNpmRelease(pkg: string): Promise<Partial<LiveData>> {
  const { data } = await getJson<{ "dist-tags": { latest: string }; time: Record<string, string> }>(`https://registry.npmjs.org/${pkg.replace("/", "%2F")}`);
  const tag = data["dist-tags"].latest;
  return { latest_release_tag: tag, latest_release_at: data.time[tag] ?? null };
}

async function fetchOne(system: CuratedSystem): Promise<LiveData> {
  const live: LiveData = { ...EMPTY_LIVE, fetched_at: new Date().toISOString() };

  if (system.github_repo) {
    try {
      Object.assign(live, await fetchGithubData(system.github_repo));
    } catch (err) {
      console.warn(`[${system.id}] GitHub fetch failed:`, (err as Error).message);
    }
  }

  if (system.repo_url) {
    try {
      const { host } = repoLink(system)!;
      Object.assign(live, await (host === "GitLab" ? fetchGitlabData : fetchBitbucketData)(system.repo_url));
    } catch (err) {
      console.warn(`[${system.id}] repo fetch failed:`, (err as Error).message);
    }
  }

  if (system.npm_package && !repoLink(system)) {
    try {
      Object.assign(live, await fetchNpmRelease(system.npm_package));
    } catch (err) {
      console.warn(`[${system.id}] npm release fetch failed:`, (err as Error).message);
    }
  }

  if (system.npm_package) {
    try {
      Object.assign(live, await fetchNpmData(system.npm_package));
    } catch (err) {
      console.warn(`[${system.id}] npm fetch failed:`, (err as Error).message);
    }
  }

  return live;
}

async function main() {
  // --system a,b refreshes only those and keeps every other entry as is.
  const { values } = parseArgs({ options: { system: { type: "string" } } });
  const only = values.system?.split(",");
  const systems: CuratedSystem[] = getCatalog().filter((system) => !only || only.includes(system.id));

  const previous: LiveDataMap = JSON.parse(await readFile(LIVE_PATH, "utf8"));

  const live: LiveDataMap = only ? { ...previous } : {};
  for (const system of systems) {
    console.log(`Fetching ${system.id}...`);
    const fresh = await fetchOne(system);
    // GitHub answers 202 while it computes commit stats. Keep the last known history instead of blanking it.
    if (fresh.last_commit_at !== null) fresh.commit_activity ??= previous[system.id]?.commit_activity ?? null;
    live[system.id] = fresh;
    // Stay well under GitHub's unauthenticated/authenticated rate limits.
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  await writeFile(LIVE_PATH, JSON.stringify(live, null, 2) + "\n");
  console.log(`Wrote ${LIVE_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
