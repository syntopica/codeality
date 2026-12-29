import type { BrowserContext } from 'playwright'

import { answerWrites } from '@/capture/answerWrites.js'
import type { InjectedFailure } from '@/capture/InjectedFailure.js'

/** Answers every write with HTTP 500 and never lets it reach the server. */
export const failWrites = async (
  context: BrowserContext,
): Promise<InjectedFailure> =>
  answerWrites(
    context,
    500,
    JSON.stringify({
      error: { code: 'INJECTED', message: 'Injected failure' },
    }),
  )
