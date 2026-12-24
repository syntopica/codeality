import { jsonObjectEnd } from '@/adapters/supabase/jsonObjectEnd.js'
import type { JsonObjectsInText } from '@/adapters/supabase/JsonObjectsInText.js'

/** Reads every JSON object out of a text that also holds progress lines, before, between or after them. */
export const readJsonObjects = (text: string): JsonObjectsInText => {
  const objects: object[] = []
  let rest = ''
  let from = 0
  for (
    let start = text.indexOf('{');
    start !== -1;
    start = text.indexOf('{', Math.max(from, start + 1))
  ) {
    const end = jsonObjectEnd(text, start)
    if (end === undefined) continue
    try {
      objects.push(JSON.parse(text.slice(start, end)) as object)
      rest += text.slice(from, start)
      from = end
    } catch {
      // Braces of a progress line, not a document; look inside and after them.
    }
  }
  return { objects, rest: rest + text.slice(from) }
}
