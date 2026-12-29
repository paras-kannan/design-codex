import { ArrowUpRight, Bug, CircleCheck, CircleDot, CircleSlash, CloudOff, MessageSquare, Sparkles } from "lucide-react";
import type { RepoHost } from "@/lib/repo";
import type { TopIssue } from "@/lib/types";
import { PanelEmptyState } from "./PanelEmptyState";
import styles from "./WatchOutList.module.css";

function iconFor(labels: string[]) {
  if (labels.some((label) => /bug/i.test(label))) return <Bug size={15} aria-hidden="true" className={styles.iconBug} />;
  if (labels.some((label) => /feature|enhancement/i.test(label))) return <Sparkles size={15} aria-hidden="true" className={styles.iconFeature} />;
  return <CircleDot size={15} aria-hidden="true" className={styles.iconDefault} />;
}

function emptyStateFor(total: number | null, issuesEnabled: boolean | null, host: RepoHost) {
  if (issuesEnabled === false) {
    return <PanelEmptyState icon={CircleSlash} title="Issues are turned off" reason={`This team doesn't use ${host} Issues for this repository, so there is nothing to list. Check the documentation for how to report a problem.`} />;
  }
  if (total === 0) {
    return <PanelEmptyState icon={CircleCheck} tone="positive" title="No open issues" reason={`All clear. Nothing reported on ${host} is waiting for a fix right now.`} />;
  }
  return <PanelEmptyState icon={CloudOff} title="Couldn't load issues" reason={`${host} didn't return issue data for this repository at the last refresh. It may have moved or become private. We check again every day.`} />;
}

export function WatchOutList({ issues, total, issuesEnabled, repoUrl, host }: {
  issues: TopIssue[] | null;
  total: number | null;
  issuesEnabled: boolean | null;
  repoUrl: string;
  host: RepoHost;
}) {
  const hasIssues = issues !== null && issues.length > 0;
  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <p className={styles.caption}>Most-discussed open issues</p>
        {hasIssues && total !== null && (
          <p className={styles.count}>Showing {issues.length} of {total.toLocaleString("en-US")}</p>
        )}
      </div>
      {!hasIssues ? emptyStateFor(total, issuesEnabled, host) : (
        <>
          <ul className={styles.list}>
            {issues.map((issue) => (
              <li key={issue.number}>
                <a href={issue.html_url} target="_blank" rel="noopener noreferrer">
                  {iconFor(issue.labels ?? [])}
                  <span className={styles.title}>{issue.title}</span>
                  <span className={styles.comments}><MessageSquare size={13} aria-hidden="true" />{issue.comments}</span>
                </a>
              </li>
            ))}
          </ul>
          <a className={styles.viewAll} href={`${repoUrl}${host === "GitLab" ? "/-" : ""}/issues`} target="_blank" rel="noopener noreferrer">
            {total !== null && total > issues.length ? `View all ${total.toLocaleString("en-US")} open issues on ${host}` : `View open issues on ${host}`}
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </>
      )}
    </div>
  );
}
