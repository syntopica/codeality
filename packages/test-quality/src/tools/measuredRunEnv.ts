import { repositoryDiscoveryEnv } from '@/tools/repositoryDiscoveryEnv.js'

/** The environment of a measured run: plain output, and no hook git variables. */
export const measuredRunEnv = (env: NodeJS.ProcessEnv): NodeJS.ProcessEnv => ({
  ...repositoryDiscoveryEnv(env),
  NO_COLOR: '1',
  FORCE_COLOR: '0',
})
