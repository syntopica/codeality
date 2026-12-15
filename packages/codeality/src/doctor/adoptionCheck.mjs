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
    inspect: () => [
      {
        id: `${ecosystem}:adoption`,
        level: 'error',
        message: 'the baseline is not adopted',
        detail:
          ecosystem === 'npm'
            ? 'Run `create-baseline --write`, then install what it lists, or waive it if this project must stay out.'
            : 'Run the ecosystem tool init (codeality-py, codeality-dart, codeality-go, codeality-swift, cargo baseline), or waive it if this project must stay out.',
      },
    ],
  }
}
