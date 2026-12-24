import { NATIVE_TOOLS } from '../../native/nativeTools.mjs'
import { CARGO_BASELINE_SINCE } from '../../rust/cargoBaselineSince.mjs'
import { readInstalledCrate } from '../../rust/readInstalledCrate.mjs'
import { compareSemver } from '../../versions/compareSemver.mjs'

/**
 * A warning when the hooks run a `cargo baseline` command the version
 * installed on this machine does not have: every commit would fail with
 * "unrecognized subcommand". Nothing when cargo has no record of the tool.
 */
export async function staleCargoBaseline(text) {
  const needed = [...text.matchAll(/\bcargo\s+baseline\s+([a-z]+)/g)]
    .map(([, command]) => CARGO_BASELINE_SINCE[command])
    .filter(Boolean)
    .sort(compareSemver)
    .at(-1)
  if (!needed) return []
  const installed = await readInstalledCrate('cargo-baseline')
  if (!installed || compareSemver(installed, needed) >= 0) return []
  return [
    {
      id: 'hooks',
      subject: 'cargo-baseline',
      level: 'warn',
      actual: `cargo-baseline ${installed} is installed on this machine`,
      expected: `${needed} or newer, for the commands the hooks run`,
      detail: `Run \`${NATIVE_TOOLS.rust.setup.replace('<version>', needed)}\`.`,
    },
  ]
}
