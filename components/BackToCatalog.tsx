"use client";

import { useEffect, type MouseEvent } from "react";
import { ArrowLeft } from "lucide-react";
import { ButtonLink } from "./Button";

export const CATALOG_POSITION = "catalog-position";

type HistoryEntry = { url: string | null; index: number };
type NavigationApi = { entries(): HistoryEntry[]; currentEntry: HistoryEntry | null };

// Goes back to the list the visitor left, with its filters, length and scroll
// position. Without one in this tab's history it is a normal link.
function returnToList(event: MouseEvent) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const navigation = (window as { navigation?: NavigationApi }).navigation;
  const current = navigation?.currentEntry?.index ?? 0;
  const list = navigation?.entries().slice(0, current).findLast(({ url }) => url && new URL(url).pathname === "/design-systems");
  if (!list) return;
  event.preventDefault();
  window.history.go(list.index - current);
}

export function BackToCatalog() {
  useEffect(() => {
    // Next.js replaces the history state before the list renders, so pass the saved spot on now.
    const passPosition = ({ state }: PopStateEvent) => {
      if (state?.catalogY !== undefined) window.sessionStorage.setItem(CATALOG_POSITION, String(state.catalogY));
    };
    window.addEventListener("popstate", passPosition);
    return () => window.removeEventListener("popstate", passPosition);
  }, []);

  return (
    <ButtonLink href="/design-systems" hierarchy="tertiaryGray" leadingIcon={<ArrowLeft aria-hidden="true" />} onClick={returnToList}>
      Back to catalog
    </ButtonLink>
  );
}
