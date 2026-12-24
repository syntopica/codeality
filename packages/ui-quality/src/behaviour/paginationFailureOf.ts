import type { BehaviourFailure } from '@/model/BehaviourFailure.js'

/**
 * Judges one step forward and one back: the next page must show other rows,
 * and the previous one must bring the first page back. A page is null when it
 * could not be read, still loading at the deadline or with no control for it.
 */
export const paginationFailureOf = (
  first: string[],
  next: string[] | null,
  back: string[] | null,
): BehaviourFailure | null => {
  if (!next) return null
  if (next.join('\n') === first.join('\n'))
    return {
      rule: 'pagination-broken',
      subject: 'next page',
      message: `"next page" is enabled but the table still shows the same ${String(first.length)} rows`,
    }
  if (back && back.join('\n') !== first.join('\n'))
    return {
      rule: 'pagination-broken',
      subject: 'previous page',
      message:
        '"previous page" after "next page" does not bring back the first page',
    }
  return null
}
