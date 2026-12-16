import { planAdoption } from '../install/planAdoption.mjs'
import { planNativeAdoption } from '../native/planNativeAdoption.mjs'

/**
 * The one check a project that never adopted the baseline gets: it says so,
 * instead of every wiring check failing on a project that has none of it.
 */
export function adoptionCheck(ecosystem) {
  return {
    id: `${ecosystem}:adoption`,
    ecosystem,
    scope: 'project',
    description: `The ${ecosystem} project depends on the baseline at all.`,
    applies: (ctx) => !ctx.project.adopted,
    plan: ecosystem === 'npm' ? planAdoption : planNativeAdoption,
    inspect: () => [
      {
        id: `${ecosystem}:adoption`,
        level: 'error',
        message: 'the baseline is not adopted',
        detail:
          'Run `codeality install --write`, or waive it if this project must stay out.',
      },
    ],
  }
}
