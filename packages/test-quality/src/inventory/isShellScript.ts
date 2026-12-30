import { SHELL_RUNNER } from '@/inventory/SHELL_RUNNER.js'

/** Whether a script file is shell, by its lefthook runner or else its shebang. */
export const isShellScript = (
  runner: string | undefined,
  text: string,
): boolean => {
  if (runner !== undefined) return SHELL_RUNNER.test(runner)
  const shebang = /^#!\s*(.*)/.exec(text)?.[1]
  return shebang === undefined || SHELL_RUNNER.test(shebang)
}
