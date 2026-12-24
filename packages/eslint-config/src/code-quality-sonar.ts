import sonarjs from 'eslint-plugin-sonarjs'

import { CODE_QUALITY_FILES } from './code-quality-files'
import { SONAR_RULES } from './sonar-rules'
import { VUE_WHEN_LINTED } from './vue-when-linted'

/** Duplication and smell rules from eslint-plugin-sonarjs. Composed by code-quality. */
export const createCodeQualitySonarConfig = () => [
  { files: CODE_QUALITY_FILES, plugins: { sonarjs }, rules: SONAR_RULES },
  { ignores: VUE_WHEN_LINTED, plugins: { sonarjs }, rules: SONAR_RULES },
]
