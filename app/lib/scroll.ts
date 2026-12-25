import type { MouseEvent } from "react";
export function scrollToSection(event: MouseEvent<HTMLAnchorElement>, id: string) {
  event.preventDefault();
  document.getElementById(id)?.scrollIntoView?.({ block: "start", behavior: "auto" });
}
