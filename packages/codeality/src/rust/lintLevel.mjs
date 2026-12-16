const RANK = { allow: 0, warn: 1, deny: 2, forbid: 3 }

/**
 * A Cargo lint entry (`"deny"` or `{ level = "deny" }`) as a number that
 * grows with strictness; -1 when it is absent or not a level.
 */
export function lintLevel(entry) {
  return RANK[entry?.level ?? entry] ?? -1
}
