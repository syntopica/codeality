import { randomUUID } from 'node:crypto'
import nodeModule from 'node:module'

// jiti hands `.mjs`, and `.js` in an ES module project, to Node's own loader,
// whose cache cannot be cleared: only another URL runs the file again. The
// query changes nothing else, and packages keep their URL so that the project
// and the compiler still share one kysely. `registerHooks` came with Node
// 22.15; without it those files are compiled as they were loaded.
/** Runs `work` with the project's own native ES modules, and those they import, loaded anew. */
export const withFreshNativeModules = async <T>(
  work: () => Promise<T>,
): Promise<T> => {
  const { registerHooks } = nodeModule as Partial<typeof nodeModule>
  const query = `?codeality=${randomUUID()}`
  const hooks = registerHooks?.({
    resolve: (specifier, context, nextResolve) => {
      const resolved = nextResolve(specifier, context)
      const { url } = resolved
      return context.conditions.includes('import') &&
        url.startsWith('file:') &&
        !url.includes('/node_modules/') &&
        !url.includes('?')
        ? { ...resolved, url: `${url}${query}` }
        : resolved
    },
  })
  try {
    return await work()
  } finally {
    hooks?.deregister()
  }
}
