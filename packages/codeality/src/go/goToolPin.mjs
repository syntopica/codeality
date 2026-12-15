/**
 * The ref the CI job installs codeality-go at, without its `v` when it is a
 * version (`v0.1.0` -> `0.1.0`); null when CI does not install it.
 */
export function goToolPin({ codealityWorkflow }) {
  const ref = /cmd\/codeality-go@(\S+)/.exec(codealityWorkflow ?? '')?.[1]
  if (!ref) return null
  return /^v(\d+\.\d+\.\d+)$/.exec(ref)?.[1] ?? ref
}
