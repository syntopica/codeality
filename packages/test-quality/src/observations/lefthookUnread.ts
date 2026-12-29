import type { Observation } from '@/model/Observation.js'

/** What the lefthook config adds that was not read, so no finding on a hook is complete. */
export const lefthookUnread = (unread: string[]): Observation[] =>
  unread.length === 0
    ? []
    : [
        {
          name: 'lefthook-unread',
          message:
            'part of the lefthook config was not read, so a git hook may run more than is judged here',
          evidence: unread,
        },
      ]
