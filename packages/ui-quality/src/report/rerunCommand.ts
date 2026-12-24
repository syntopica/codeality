import type { Finding } from '@/model/Finding.js'
import { shellQuoted } from '@/report/shellQuoted.js'

/**
 * The command that reports a finding again: a run of its own route. An
 * uncovered route names a sitemap group no configured route renders, and only
 * a full run looks for those.
 */
export const rerunCommand = ({ rule, route }: Finding): string =>
  rule === 'route-uncovered'
    ? 'codeality-ui check'
    : `codeality-ui check --routes ${shellQuoted(route)}`
