/**
 * Throws for a project of npm, Yarn or Bun: the scripts, git hooks and CI
 * workflow this package renders call pnpm. The planner turns the error into a
 * manual line. A project that declares no manager counts as pnpm.
 */
export function assertPnpm(manager, what) {
  if (manager && manager !== 'pnpm') {
    throw new Error(
      `${what} is written for pnpm and this project uses ${manager}: do it by hand, or move the project to pnpm and run install again`,
    )
  }
}
