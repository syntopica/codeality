import type { Finding } from '@/model/Finding.js'

/** The findings of a stage that ran, with a notice for each configured check it had to leave out. */
export type StageFindings = { findings: Finding[]; notices: string[] }
