import { HOOK_GIT_VARIABLES } from '@/model/HOOK_GIT_VARIABLES.js'

/** `env` without the variables that stop git finding the repository from its cwd. */
export const repositoryDiscoveryEnv = (
  env: NodeJS.ProcessEnv,
): NodeJS.ProcessEnv =>
  Object.fromEntries(
    Object.entries(env).filter(([name]) => !HOOK_GIT_VARIABLES.includes(name)),
  )
