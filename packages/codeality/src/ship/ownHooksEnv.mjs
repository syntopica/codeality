/**
 * `env` with git's hooks directory pointed at `path`. Installing in the ship
 * checkout runs the project's `prepare`, and `lefthook install` there would
 * rewrite the hooks every worktree shares to call the checkout's binary.
 */
export function ownHooksEnv(env, path) {
  const count = Number(env.GIT_CONFIG_COUNT) || 0
  return {
    ...env,
    GIT_CONFIG_COUNT: String(count + 1),
    [`GIT_CONFIG_KEY_${count}`]: 'core.hooksPath',
    [`GIT_CONFIG_VALUE_${count}`]: path,
  }
}
