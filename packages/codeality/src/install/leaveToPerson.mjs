import { compareOperations } from './compareOperations.mjs'

/**
 * The same plan with nothing left to write or run: each planned file and
 * command becomes a `manual` line that says what it was and why install does
 * not do it. `pnpmfile` is the file findPnpmfile named.
 */
export function leaveToPerson(plan, pnpmfile) {
  const byHand = (operations, what) =>
    operations.map(({ check, subject, project }) => ({
      check,
      subject,
      project,
      text: `${pnpmfile} makes pnpm run the repository's own code, so install writes nothing here. By hand: ${what}`,
    }))
  return {
    ...plan,
    files: [],
    commands: [],
    manual: [
      ...plan.manual,
      ...plan.files.flatMap(({ path, operations }) =>
        byHand(operations, `change ${path}`),
      ),
      ...plan.commands.flatMap(({ argv, operations }) =>
        byHand(operations, argv.join(' ')),
      ),
    ].sort(compareOperations),
  }
}
