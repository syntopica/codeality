import type { CapturedScreen } from '@/capture/CapturedScreen.js'
import type { UiQualityConfig } from '@/config/UiQualityConfig.js'
import type { Finding } from '@/model/Finding.js'
import { toFinding } from '@/report/toFinding.js'
import { runRules } from '@/rules/runRules.js'
import { STRESS_RULES } from '@/rules/STRESS_RULES.js'

/**
 * What only the stressed data breaks: the layout findings of each stressed
 * screen that the same screen does not have with its own data, naming the value.
 */
export const stressedFindings = (
  captured: CapturedScreen[],
  config: UiQualityConfig,
): Finding[] =>
  captured.flatMap(({ route, snapshot }) => {
    const { screen, stressed } = snapshot
    const { stress } = screen
    if (!stress) return []
    const rest = captured.find(
      ({ snapshot: { screen: other } }) =>
        other.route === screen.route &&
        other.viewport === screen.viewport &&
        other.colorScheme === screen.colorScheme &&
        !other.stress &&
        !other.selection &&
        !other.disclosure,
    )
    // Without the screen at rest there is no telling what the value changed.
    if (!rest) return []
    const known = new Set(
      runRules(rest.snapshot, route, config).map(
        ({ rule, identity }) => `${rule} ${identity}`,
      ),
    )
    const value = stressed ? `"${stressed}"` : 'nothing'
    return runRules(snapshot, route, config)
      .filter(
        ({ rule, identity }) =>
          STRESS_RULES.includes(rule) && !known.has(`${rule} ${identity}`),
      )
      .map((raw) =>
        toFinding(
          {
            ...raw,
            identity: `stressed ${raw.identity}`,
            message: `${raw.message} (${stress}: ${value} written into a row or marked field)`,
          },
          screen,
        ),
      )
  })
