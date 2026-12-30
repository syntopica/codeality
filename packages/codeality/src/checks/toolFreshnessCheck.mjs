import { dartToolPins } from '../dart/dartToolPins.mjs'
import { loadDartContext } from '../dart/loadDartContext.mjs'
import { findRustConsumers } from '../discovery/findRustConsumers.mjs'
import { goToolPins } from '../go/goToolPins.mjs'
import { loadGoContext } from '../go/loadGoContext.mjs'
import { applicableRecords } from '../migrations/applicableRecords.mjs'
import { planToolUpgrade } from '../native/planToolUpgrade.mjs'
import { loadPythonContext } from '../python/loadPythonContext.mjs'
import { pythonToolPin } from '../python/pythonToolPin.mjs'
import { loadSwiftContext } from '../swift/loadSwiftContext.mjs'
import { swiftToolPins } from '../swift/swiftToolPins.mjs'
import { compareSemver } from '../versions/compareSemver.mjs'

/**
 * Whether the baseline tool a non-npm project pins is the newest release:
 * older is a warning, an error when a migration record lies between the
 * two; a registry that cannot answer is `unknown`, never a pass. Rust reads
 * the CI `cargo install` of cargo-baseline, where no pin at all is an error
 * and a commit pin cannot be compared. A pin that is not a version (git or
 * path source) is the conformance check's finding, not this one's.
 */
export function toolFreshnessCheck(ecosystem) {
  const goModule = 'github.com/syntopica/codeality/packages/codeality-go'
  const readers = {
    python: async (root) => [
      {
        tool: 'syntopica-codeality-py',
        pinned: pythonToolPin(await loadPythonContext(root, {})),
        path: 'uv.lock',
      },
    ],
    dart: async (root) =>
      dartToolPins(await loadDartContext(root, {})).map((pin) => ({
        ...pin,
        path:
          pin.tool === 'codeality_lints'
            ? 'pubspec.yaml'
            : '.github/workflows/codeality.yml',
      })),
    go: async (root) =>
      goToolPins(await loadGoContext(root, {})).map((pinned) => ({
        tool: goModule,
        pinned,
        path: '.github/workflows/codeality.yml',
      })),
    swift: async (root) =>
      swiftToolPins(await loadSwiftContext(root, {})).map((pinned) => ({
        tool: 'codeality-swift',
        pinned,
        path: '.github/workflows/codeality.yml',
      })),
  }
  const finding = (fields) => ({ id: 'tool:freshness', ...fields })
  const compare = async (ctx, { tool, pinned, written, path, line = null }) => {
    const latest = await ctx.lookup(ecosystem, tool)
    const subject = tool === goModule ? 'codeality-go' : tool
    if (latest.status !== 'ok') {
      return [
        finding({
          subject,
          level: 'warn',
          status: 'unknown',
          actual: `pinned ${pinned}; latest unknown (${latest.reason})`,
          expected: 'the newest release',
          evidence: [{ path, line }],
        }),
      ]
    }
    if (compareSemver(pinned, latest.version) >= 0) return []
    const crossing = applicableRecords(ctx.catalogs.migrations ?? [], {
      package: tool,
      from: pinned,
      to: latest.version,
    })
    return [
      finding({
        subject,
        level: crossing.length ? 'error' : 'warn',
        actual: `pinned ${pinned}`,
        expected: latest.version,
        data: { tool, from: pinned, to: latest.version, written },
        evidence: [{ path, line }],
        detail: crossing.length
          ? `Upgrade to ${latest.version} and do what ${crossing.map((record) => record.id).join(', ')} asks.`
          : `Upgrade to ${latest.version}.`,
      }),
    ]
  }
  return {
    id: 'tool:freshness',
    ecosystem,
    scope: 'project',
    description:
      'The baseline tool the project pins (codeality-py, codeality_dart/codeality_lints, codeality-go, codeality-swift, cargo-baseline) is the newest release.',
    applies: (ctx) => ctx.project.adopted,
    plan: planToolUpgrade,
    async inspect(ctx) {
      if (ecosystem === 'rust') {
        const findings = []
        for (const consumer of await findRustConsumers(ctx.repo.root)) {
          const evidence = [
            {
              path: `.github/workflows/${consumer.workflow}`,
              line: consumer.line,
            },
          ]
          if (consumer.pinned) {
            findings.push(
              ...(await compare(ctx, {
                tool: 'cargo-baseline',
                ...consumer,
                path: evidence[0].path,
              })),
            )
          } else if (consumer.ref) {
            findings.push(
              finding({
                subject: 'cargo-baseline',
                level: 'warn',
                status: 'unknown',
                actual: `pinned to ${consumer.ref}, not a release`,
                expected: 'a cargo-baseline-v<version> tag',
                evidence,
              }),
            )
          } else {
            findings.push(
              finding({
                subject: 'cargo-baseline',
                level: 'error',
                actual: 'CI installs cargo-baseline unpinned',
                expected: '--tag cargo-baseline-v<version>',
                evidence,
                detail:
                  'Add --tag cargo-baseline-v<version> (or --rev <sha>) to the cargo install line.',
              }),
            )
          }
        }
        return findings
      }
      const findings = []
      for (const pin of await readers[ecosystem](ctx.project.abs)) {
        if (!/^\d+\.\d+\.\d+$/.test(pin.pinned ?? '')) continue
        findings.push(...(await compare(ctx, pin)))
      }
      return findings
    },
  }
}
