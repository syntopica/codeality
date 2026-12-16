// Only static runner commands using the discovered root config are proven.
export function isCoverageTestCommand(script, testConfig) {
  // Naming the discovered config changes nothing.
  const command = testConfig
    ? script
        .split(/\s+/)
        .join(' ')
        .replace(`--config ${testConfig.name}`, '')
        .replace(`--config=${testConfig.name}`, '')
    : script
  if (
    /[;&|$`]|(?:^|\s)(?:--(?:config|root|dir|project|workspace)(?:=|\s|$)|-[cr])/.test(
      command,
    )
  )
    return false
  if (testConfig) {
    const runner = /\b(vitest|jest)\b/.exec(command)?.[1]
    const configRunner = testConfig.name.startsWith('jest.config.')
      ? 'jest'
      : 'vitest'
    if (runner !== configRunner) return false
  }
  return /^\s*(?:(?:pnpm|npm|yarn|bun)\s+(?:exec\s+|dlx\s+|x\s+))?(?:vitest|jest)(?:\s|$)/.test(
    command,
  )
}
