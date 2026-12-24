import { findTailwindCss } from './findTailwindCss.mjs'
import { fitTailwind } from './fitTailwind.mjs'
import { readTemplateFile } from './readTemplateFile.mjs'

/**
 * A config as it is created in the project at `directory`: the template's,
 * with the Tailwind layer of an ESLint config fitted to the project. Null
 * when the template has no such file.
 */
export async function readConfigTemplate(template, name, directory) {
  const content = await readTemplateFile(template, name)
  if (!content?.includes('createTailwindConfig')) return content
  return fitTailwind(content, await findTailwindCss(directory))
}
