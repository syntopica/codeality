import type { CliError } from '@/adapters/supabase/CliError.js'
import { isCliErrorDocument } from '@/adapters/supabase/isCliErrorDocument.js'
import { readJsonObjects } from '@/adapters/supabase/readJsonObjects.js'

/**
 * The failure the CLI reports in its output, or undefined when it reports
 * none. The tag can come after other keys, `target` first since CLI 3.8, so
 * the documents are parsed and not searched for a fixed beginning. A document
 * cut off before its end is still a failure, of an unknown code.
 */
export const parseCliError = (text: string): CliError | undefined => {
  const errorTag = /\{?"_tag"\s*:\s*"Error"/
  if (!errorTag.test(text)) return undefined
  const { objects, rest } = readJsonObjects(text)
  const document = objects.find(isCliErrorDocument)
  if (document) {
    const { code, message, suggestion } = document.error
    return { code, message: suggestion ? `${message} ${suggestion}` : message }
  }
  const start = rest.search(errorTag)
  if (start === -1) return undefined
  return { code: 'unknown', message: rest.slice(start, start + 200) }
}
