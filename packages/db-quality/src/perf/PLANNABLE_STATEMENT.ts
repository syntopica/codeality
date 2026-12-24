import { STATEMENT_LEAD } from '@/perf/STATEMENT_LEAD.js'

/**
 * A PostgreSQL pattern for the raw text of a plannable DML statement.
 * pg_stat_statements replaces constants only in those: utility text (CREATE
 * ROLE ... PASSWORD, SET, function bodies) is stored verbatim, so it must never
 * match, whatever a comment before it says.
 */
export const PLANNABLE_STATEMENT = String.raw`${STATEMENT_LEAD}(select|with|insert|update|delete|merge|values|table)\y`
