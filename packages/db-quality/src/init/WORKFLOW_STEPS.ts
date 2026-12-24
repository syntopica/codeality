import type { WorkflowManager } from '@/init/WorkflowManager.js'
import type { WorkflowSteps } from '@/init/WorkflowSteps.js'

/** What each manager's workflow runs. The pnpm entry repeats the text of assets/db-quality.yml, which the others replace. */
export const WORKFLOW_STEPS: Record<WorkflowManager, WorkflowSteps> = {
  pnpm: {
    setup:
      'uses: pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115 # v6.1.1',
    cache: 'pnpm',
    install: 'pnpm install --frozen-lockfile',
    gate: 'pnpm exec codeality-db gate',
  },
  npm: {
    cache: 'npm',
    install: 'npm ci',
    gate: 'npx --no -- codeality-db gate',
  },
  yarn: {
    setup: 'run: corepack enable',
    cache: 'yarn',
    install: 'yarn install --frozen-lockfile',
    gate: 'yarn run codeality-db gate',
  },
  'yarn-berry': {
    setup: 'run: corepack enable',
    cache: 'yarn',
    install: 'yarn install --immutable',
    gate: 'yarn run codeality-db gate',
  },
  bun: {
    setup:
      'uses: oven-sh/setup-bun@0c5077e51419868618aeaa5fe8019c62421857d6 # v2.2.0',
    install: 'bun install --frozen-lockfile',
    gate: 'bun run codeality-db gate',
  },
}
