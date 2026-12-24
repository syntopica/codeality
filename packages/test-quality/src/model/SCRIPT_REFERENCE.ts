/**
 * `pnpm run x`, `npm run x`, `yarn x`, `bun run x`: a package script by
 * name. Flags on either side of `run` are skipped: `pnpm -s test`.
 */
export const SCRIPT_REFERENCE =
  /\b(?:pnpm|npm|yarn|bun)\s+(?:-\S+\s+)*(?:run\s+)?(?:-\S+\s+)*(\w[\w:.-]*)/g
