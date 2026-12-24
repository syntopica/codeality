import type { CliErrorDocument } from '@/adapters/supabase/CliErrorDocument.js'

/** Whether a document of the CLI is its failure report. Only its own tag counts: a report may hold the same text in a finding. */
export const isCliErrorDocument = (
  document: object,
): document is CliErrorDocument =>
  '_tag' in document &&
  document._tag === 'Error' &&
  'error' in document &&
  typeof document.error === 'object' &&
  document.error !== null
