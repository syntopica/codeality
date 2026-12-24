import { notExcludedSql } from '@/perf/notExcludedSql.js'
import { PLANNABLE_STATEMENT } from '@/perf/PLANNABLE_STATEMENT.js'
import { STATEMENT_LEAD } from '@/perf/STATEMENT_LEAD.js'

/**
 * Top-level plannable DML of the application's roles; roles are validated
 * identifiers (ROLE_NAME_PATTERN), so quoting them is enough. The tool's own
 * EXPLAIN is no plannable statement and stays out. A row without a queryid is
 * one the connecting role may not read: it has no text to judge, and it is
 * returned so that the reader fails instead of seeing no traffic.
 */
export const statementStatsSql = (roles: string[], ignore: string[]): string =>
  `select r.rolname as role, s.queryid::text as query_id,
    left(t.whole, 200) as text,
    s.calls::bigint as calls, s.total_exec_time as total_ms, s.rows::bigint as rows,
    s.shared_blks_read::bigint as shared_blks_read, s.temp_blks_written::bigint as temp_blks_written
  from pg_stat_statements s join pg_roles r on r.oid = s.userid
    cross join lateral (select regexp_replace(s.query, '\\s+', ' ', 'g') as whole,
      regexp_replace(regexp_replace(s.query, '${STATEMENT_LEAD}', ''), '\\s+', ' ', 'g') as statement) t
  where s.toplevel and r.rolname in (${roles.map((role) => `'${role}'`).join(', ')})
    and s.dbid = (select oid from pg_database where datname = current_database())
    and (s.queryid is null or (${[`s.query ~* '${PLANNABLE_STATEMENT}'`, ...notExcludedSql(ignore)].join('\n      and ')}))`
