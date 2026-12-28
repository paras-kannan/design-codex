import { useEffect, type RefObject } from "react";

/** Closes any open <details> dropdown inside `ref` when the user clicks outside it. */
export function useCloseDetailsOnOutsideClick(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const closeOpenMenus = (event: PointerEvent) => {
      ref.current?.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((details) => {
        if (!details.contains(event.target as Node)) details.removeAttribute("open");
      });
    };
    document.addEventListener("pointerdown", closeOpenMenus);
    return () => document.removeEventListener("pointerdown", closeOpenMenus);
  }, [ref]);
}
