/**
 * Modules that only a test with a window can use. A setup file that imports
 * one makes every file of its project load it, rendered or not: in
 * one project (2026-12-15) `@testing-library/jest-dom/vitest` alone was most
 * of the 59-62% of the node project's work that setup took.
 */
export const DOM_SETUP_MODULE =
  /^(?:@testing-library\/|jsdom$|happy-dom$|@happy-dom\/)/
