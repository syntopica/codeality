import { repositoryDiscoveryEnv } from '@/tools/repositoryDiscoveryEnv.js'

/**
 * `env` for reading the index a hook was given. `git commit --only` and
 * `git commit -a` build the commit in a temporary index that only
 * `GIT_INDEX_FILE` names; the regular index holds something else. A relative
 * value counts from the top of the tree, wherever git runs.
 */
export const hookIndexEnv = (env: NodeJS.ProcessEnv): NodeJS.ProcessEnv => {
  const index = env['GIT_INDEX_FILE']
  return {
    ...repositoryDiscoveryEnv(env),
    ...(index === undefined ? {} : { GIT_INDEX_FILE: index }),
  }
}
