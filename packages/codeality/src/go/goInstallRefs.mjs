/**
 * Every distinct ref a script installs codeality-go at, without its `v` when
 * it is a version (`v0.1.0` -> `0.1.0`).
 */
export function goInstallRefs(script) {
  const refs = [...script.matchAll(/cmd\/codeality-go@(\S+)/g)].map(
    ([, ref]) => /^v(\d+\.\d+\.\d+)$/.exec(ref)?.[1] ?? ref,
  )
  return [...new Set(refs)]
}
