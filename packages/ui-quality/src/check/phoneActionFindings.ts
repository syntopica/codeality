import type { CapturedScreen } from '@/capture/CapturedScreen.js'
import { actionKey } from '@/check/actionKey.js'
import { offersAction } from '@/check/offersAction.js'
import type { Finding } from '@/model/Finding.js'
import { isPhoneViewport } from '@/model/isPhoneViewport.js'
import { toFinding } from '@/report/toFinding.js'

/**
 * Opt-in, through `enable: ["phone-action-missing"]`, which is also what makes
 * the capture list actions: every state of a route at 1024px and up against
 * every state of it on a phone.
 */
export const phoneActionFindings = (captured: CapturedScreen[]): Finding[] =>
  [...new Set(captured.map(({ snapshot }) => snapshot.screen.route))].flatMap(
    (route) => {
      const states = captured
        .map(({ snapshot }) => snapshot)
        .filter(({ screen, actions }) => screen.route === route && actions)
      const phones = states.filter(({ screen }) =>
        isPhoneViewport(screen.viewport),
      )
      const [phone] = phones
      if (!phone) return []
      const offered = phones
        .flatMap(({ actions }) => actions ?? [])
        .map((name) => actionKey(name))
        .filter((key) => key.trim() !== '')
      const wanted = states
        .filter(({ screen }) => screen.viewport.width >= 1024)
        .flatMap(({ actions }) => actions ?? [])
      const desktop = wanted.map((name) => actionKey(name))
      const missing = new Map(
        wanted
          .map((name) => [actionKey(name), name] as const)
          // A name of figures alone is a page number, not an action.
          .filter(
            ([key]) =>
              /\p{L}/u.test(key) && !offersAction(offered, key, desktop),
          ),
      )
      return [...missing].map(([key, name]) =>
        toFinding(
          {
            rule: 'phone-action-missing',
            severity: 'error',
            message: `"${name}" is offered on the desktop screen and nowhere on the phone one, menus included; offer it there, or disable this finding if a phone should not have it`,
            subject: name,
            identity: key,
          },
          phone.screen,
        ),
      )
    },
  )
