/**
 * The query-file rules whose verdict depends on the query plan. BDB406 is read
 * from the plan, and a BDB404 is dropped when the plan shows that an index
 * still serves the statement. Without the configured database neither can be
 * judged, so a run that lacks it must not report or resolve them.
 */
export const PLAN_JUDGED_CODES: readonly string[] = ['BDB404', 'BDB406']
