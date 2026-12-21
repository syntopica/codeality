import { findPackageManager } from './findPackageManager.mjs'

const RUN = {
  pnpm: 'pnpm dlx',
  npm: 'npx --yes',
  yarn: 'npx --yes',
  bun: 'bunx',
}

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
        value: `${run} @syntopica/codeality ship`,
      },
    },
  ]
}
