import type { PressItem } from "./types";

/**
 * VERIFIED PRESS COVERAGE.
 *
 * Only add an item after reading the article yourself: outlet, exact headline, url and date.
 * While this list has no verified items, the coverage section is not rendered in production.
 */
export const coverage: PressItem[] = [
  {
    outlet: "Outlet name",
    title: "Verified article headline goes here",
    url: "https://example.com/",
    date: "2026-01-01",
    placeholder: true,
  },
];
