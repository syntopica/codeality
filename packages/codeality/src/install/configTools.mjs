const TAILWIND_PLUGIN = 'eslint-plugin-tailwindcss'

/**
 * The packages of `tools.json` a created config needs, without the Tailwind
 * plugin when the config was written without its Tailwind layer.
 */
export function configTools(tools, content) {
  const { [TAILWIND_PLUGIN]: plugin, ...rest } = tools ?? {}
  return plugin && content.includes('createTailwindConfig')
    ? { ...rest, [TAILWIND_PLUGIN]: plugin }
    : rest
}
