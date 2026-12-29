import { findPackageManager } from './findPackageManager.mjs'

const RUN = {
  pnpm: 'pnpm dlx',
  npm: 'npx --yes',
  yarn: 'npx --yes',
  bun: 'bunx',
}

// A release-age window makes a bare `dlx` run an older release, one without
// `ship` that only prints its usage. With a range, the package manager fails
// and names the setting instead.
const PACKAGE = '"@syntopica/codeality@>=0.4.0"'

/** Adds the `ship` script; one the project already has is a conflict. */
export async function planShip(ctx, finding) {
  const run = RUN[(await findPackageManager(ctx.repo.root, '.')).name]
  if (!run) return null
  return [
    {
      check: finding.id,
      subject: finding.subject,
      project: '.',
      kind: 'file',
      path: 'package.json',
      edit: {
        type: 'json-set',
        pointer: ['scripts', 'ship'],
        value: `${run} ${PACKAGE} ship`,
      },
    },
  ]
}
