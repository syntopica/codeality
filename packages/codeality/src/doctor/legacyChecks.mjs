import { CONFORMANCE_CHECKS } from '../conformance/conformanceChecks.mjs'
import { runDartConformance } from '../dart/runDartConformance.mjs'
import { runGoConformance } from '../go/runGoConformance.mjs'
import { planNativeFinding } from '../native/planNativeFinding.mjs'
import { runPythonConformance } from '../python/runPythonConformance.mjs'
import { runSwiftConformance } from '../swift/runSwiftConformance.mjs'
import { adoptionCheck } from './adoptionCheck.mjs'
import { npmPackagesCheck } from './npmPackagesCheck.mjs'

/**
 * Today's conformance checks as `doctor` descriptors, for one ecosystem. The
 * npm checks are wrapped one by one (`checkLintFlag` -> `npm:lint-flag`) and
 * keep their legacy finding ids, so existing waivers still match; the other
 * ecosystems are wrapped as their whole runner. Each list starts with the
 * adoption check, which is the only one that applies to an unadopted project.
 */
export function legacyChecks(ecosystem) {
  const adopted = (ctx) => ctx.project.adopted
  if (ecosystem === 'npm') {
    return [
      adoptionCheck('npm'),
      npmPackagesCheck,
      ...CONFORMANCE_CHECKS.map((check) => ({
        id: `npm:${check.name
          .replace(/^check/, '')
          .replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
          .slice(1)}`,
        ecosystem: 'npm',
        scope: 'project',
        description: `The legacy create-baseline --check test ${check.name}.`,
        applies: adopted,
        inspect(ctx) {
          if (ctx.npmError) throw ctx.npmError
          return check(ctx.npm)
        },
      })),
    ]
  }
  const runners = {
    python: runPythonConformance,
    dart: runDartConformance,
    go: runGoConformance,
    swift: runSwiftConformance,
  }
  const runner = runners[ecosystem]
  return [
    adoptionCheck(ecosystem),
    ...(runner
      ? [
          {
            id: `${ecosystem}:conformance`,
            ecosystem,
            scope: 'project',
            description: `The ${ecosystem} checks of baseline-estate: tool declared and locked at the catalog version, gate job in CI.`,
            applies: adopted,
            plan: planNativeFinding,
            async inspect(ctx) {
              const { findings } = await runner(
                ctx.project.abs,
                ctx.catalogs[ecosystem],
              )
              // The repository-level `workflow:pins` reports these.
              return findings.filter(({ id }) => !id.startsWith('action-pin:'))
            },
          },
        ]
      : []),
  ]
}
