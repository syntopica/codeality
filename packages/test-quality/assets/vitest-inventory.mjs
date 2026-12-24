// Run with node in the audited project's root. Loads the project's own vitest
// config through the vitest node API and prints one JSON array: every test
// file the suite would run, with the project that runs it, that project's
// environment and its setup files. Nothing is executed. A file listed twice
// runs twice. An environment as the first argument is passed on the way
// `vitest --environment <name>` does, which projects do not inherit.
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { argv, cwd, stdout } from 'node:process'
import { pathToFileURL } from 'node:url'

const require = createRequire(join(cwd(), 'package.json'))
const { createVitest } = await import(
  pathToFileURL(require.resolve('vitest/node')).href
)
const vitest = await createVitest(
  'test',
  { watch: false, ...(argv[2] && { environment: argv[2] }) },
  {},
  {},
)
try {
  const specifications = await vitest.globTestSpecifications()
  const files = specifications.map((specification) => {
    const { config, name } = specification.project
    const coverage = config.coverage ?? vitest.config.coverage
    const reporters = coverage.reporter ?? vitest.config.coverage.reporter
    return {
      file: specification.moduleId,
      project: name,
      // Browser instances of one project are clones of a parent project.
      ...(config.browser?.enabled && {
        browserParent: specification.project._parent?.name ?? '',
      }),
      environment: config.browser?.enabled ? 'browser' : config.environment,
      setupFiles: config.setupFiles ?? [],
      coverage: {
        provider: coverage.provider,
        enabled: coverage.enabled,
        reporters: (Array.isArray(reporters) ? reporters : [reporters]).map(
          (entry) => (Array.isArray(entry) ? entry[0] : entry),
        ),
      },
    }
  })
  stdout.write(`${JSON.stringify(files)}\n`)
} finally {
  await vitest.close()
}
