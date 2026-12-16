/* eslint-disable security/detect-non-literal-fs-filename -- paths under a temporary directory this test creates */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(
  new URL('sync-install-templates.mjs', import.meta.url),
)
const run = (from, to, ...flags) =>
  spawnSync(process.execPath, [script, '--from', from, '--to', to, ...flags], {
    encoding: 'utf8',
  })

test('copies the configs and the scripts, and --check catches drift', async () => {
  const base = await mkdtemp(join(tmpdir(), 'sync-templates-'))
  const from = join(base, 'templates')
  const to = join(base, 'out')
  await mkdir(join(from, 'ts-package'), { recursive: true })
  await mkdir(join(from, 'not-npm'), { recursive: true })
  await writeFile(join(from, 'not-npm', 'eslint.config.ts'), 'skip\n')
  await writeFile(join(from, 'ts-package', 'eslint.config.ts'), 'export {}\n')
  await writeFile(
    join(from, 'ts-package', 'package.json'),
    JSON.stringify({
      scripts: { lint: 'eslint src', build: 'tsup' },
      devDependencies: {
        '@syntopica/eslint-config': 'workspace:*',
        eslint: '^10.0.0',
        'eslint-plugin-unicorn': '^80.0.0',
        tsup: '^9.0.0',
      },
    }),
  )

  assert.equal(run(from, to, '--check').status, 1)
  assert.equal(run(from, to).status, 0)
  assert.equal(
    await readFile(join(to, 'ts-package', 'eslint.config.ts.template'), 'utf8'),
    'export {}\n',
  )
  assert.deepEqual(
    JSON.parse(await readFile(join(to, 'ts-package', 'scripts.json'), 'utf8')),
    { lint: 'eslint src' },
  )
  assert.deepEqual(
    JSON.parse(await readFile(join(to, 'ts-package', 'tools.json'), 'utf8')),
    {
      'eslint.config.ts': {
        eslint: '^10.0.0',
        'eslint-plugin-unicorn': '^80.0.0',
      },
      lint: { eslint: '^10.0.0' },
    },
  )
  assert.equal(run(from, to, '--check').status, 0)

  await writeFile(
    join(to, 'ts-package', 'eslint.config.ts.template'),
    'edited\n',
  )
  await writeFile(join(to, 'ts-package', 'left.txt'), 'x')
  const drift = run(from, to, '--check')
  assert.equal(drift.status, 1)
  assert.match(
    drift.stderr,
    /ts-package\/eslint\.config\.ts\.template is stale/,
  )
  assert.match(drift.stderr, /ts-package\/left\.txt is stale/)
  assert.equal(run(from, to).status, 0)
  assert.equal(run(from, to, '--check').status, 0)
})
