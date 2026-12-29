import { authFrom } from '@/config/authFrom.js'
import { axeConfigFrom } from '@/config/axeConfigFrom.js'
import { colorSchemesFrom } from '@/config/colorSchemesFrom.js'
import { DEFAULT_VIEWPORTS } from '@/config/DEFAULT_VIEWPORTS.js'
import { disableEntryFrom } from '@/config/disableEntryFrom.js'
import { enableFrom } from '@/config/enableFrom.js'
import { expectConfig } from '@/config/expectConfig.js'
import { isRecord } from '@/config/isRecord.js'
import { listFrom } from '@/config/listFrom.js'
import { paletteFrom } from '@/config/paletteFrom.js'
import { registerFrom } from '@/config/registerFrom.js'
import { routeFrom } from '@/config/routeFrom.js'
import { ruleOptionsFrom } from '@/config/ruleOptionsFrom.js'
import { siblingsFrom } from '@/config/siblingsFrom.js'
import { stressFrom } from '@/config/stressFrom.js'
import { stringField } from '@/config/stringField.js'
import { stringList } from '@/config/stringList.js'
import type { UiQualityConfig } from '@/config/UiQualityConfig.js'
import { viewportFrom } from '@/config/viewportFrom.js'
import { rejectUnknownKeys } from '@syntopica/gate-kit/rejectUnknownKeys'

export const configFromDocument = (document: unknown): UiQualityConfig => {
  expectConfig(isRecord(document), 'the configuration must be a JSON object')
  rejectUnknownKeys(document, [
    'baseUrl',
    'auth',
    'routes',
    'viewports',
    'colorSchemes',
    'palette',
    'register',
    'enable',
    'rules',
    'disable',
    'axe',
    'initScripts',
    'stress',
    'siblings',
  ])
  const baseUrl = stringField(document, 'baseUrl', '', 'config').replace(
    /\/$/,
    '',
  )
  const routes = listFrom(document['routes'], [], 'routes', routeFrom)
  expectConfig(routes.length > 0, 'routes must name at least one route')
  const viewports = listFrom(
    document['viewports'],
    DEFAULT_VIEWPORTS,
    'viewports',
    viewportFrom,
  )
  expectConfig(viewports.length > 0, 'viewports must name at least one size')
  return {
    baseUrl,
    auth: authFrom(document['auth']),
    routes,
    viewports,
    colorSchemes: colorSchemesFrom(document['colorSchemes']),
    palette: paletteFrom(document['palette']),
    register: registerFrom(document['register']),
    enable: enableFrom(document['enable']),
    rules: ruleOptionsFrom(document['rules']),
    disable: listFrom(document['disable'], [], 'disable', disableEntryFrom),
    axe: axeConfigFrom(document['axe']),
    initScripts: stringList(document['initScripts'], 'initScripts'),
    stress: stressFrom(document['stress']),
    siblings: siblingsFrom(document['siblings'], routes),
  }
}
