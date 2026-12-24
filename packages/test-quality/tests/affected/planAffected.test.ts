import { describe, expect, it } from 'vitest'

import { planAffected } from '@/affected/planAffected.js'

const ROOT = '/repo/apps/web'
const NONE = { widen: [], map: [] }
const file = (path: string, deleted = false) => ({ path, deleted })

describe('planAffected', () => {
  it('runs the tests related to changed modules and lists what the graph cannot trace', () => {
    expect(
      planAffected(
        [file(`${ROOT}/src/Button.tsx`), file(`${ROOT}/README.md`)],
        NONE,
        ROOT,
      ),
    ).toEqual({
      kind: 'related',
      sources: [`${ROOT}/src/Button.tsx`],
      ignored: [`${ROOT}/README.md`],
    })
  })

  it('widens on runner config, lockfiles anywhere, widen globs and deleted modules', () => {
    expect(
      planAffected([file(`${ROOT}/vitest.config.ts`)], NONE, ROOT),
    ).toMatchObject({ kind: 'full' })
    expect(
      planAffected([file('/repo/pnpm-lock.yaml')], NONE, ROOT),
    ).toMatchObject({ kind: 'full' })
    expect(
      planAffected(
        [file(`${ROOT}/db/migrations/001.sql`)],
        { widen: ['db/**'], map: [] },
        ROOT,
      ),
    ).toEqual({
      kind: 'full',
      reason: 'db/migrations/001.sql matches a widen glob',
    })
    expect(
      planAffected([file(`${ROOT}/src/gone.ts`, true)], NONE, ROOT),
    ).toMatchObject({ kind: 'full' })
    expect(
      planAffected([file(`${ROOT}/docs/gone.md`, true)], NONE, ROOT),
    ).toEqual({ kind: 'none', ignored: [] })
  })

  it('traces a sibling package manifest through the graph instead of widening', () => {
    expect(
      planAffected(
        [
          file('/repo/packages/core/package.json'),
          file('/repo/packages/core/src/a.ts'),
        ],
        NONE,
        ROOT,
      ),
    ).toEqual({
      kind: 'related',
      sources: [
        '/repo/packages/core/package.json',
        '/repo/packages/core/src/a.ts',
      ],
      ignored: [],
    })
    expect(
      planAffected([file('/repo/package.json')], NONE, ROOT),
    ).toMatchObject({ kind: 'full' })
    expect(
      planAffected([file(`${ROOT}/package.json`)], NONE, ROOT),
    ).toMatchObject({ kind: 'full' })
  })

  it('widens only on deleted modules of the root, never on deleted tests', () => {
    expect(
      planAffected([file(`${ROOT}/src/gone.test.ts`, true)], NONE, ROOT),
    ).toEqual({ kind: 'none', ignored: [] })
    expect(
      planAffected(
        [
          file('/repo/packages/core/src/old.ts', true),
          file('/repo/packages/core/src/new.ts'),
        ],
        NONE,
        ROOT,
      ),
    ).toEqual({
      kind: 'related',
      sources: ['/repo/packages/core/src/new.ts'],
      ignored: [],
      removed: ['/repo/packages/core/src/old.ts'],
    })
  })

  it('matches dotfiles and a leading ./ in every glob list', () => {
    const fixture = file(`${ROOT}/test/fixtures/repo/.github/ci.yml`)
    for (const glob of ['test/fixtures/**', './test/fixtures/**']) {
      expect(
        planAffected([fixture], { widen: [glob], map: [] }, ROOT),
      ).toMatchObject({ kind: 'full' })
      expect(
        planAffected(
          [fixture],
          { widen: [], map: [{ when: glob, to: ['test/a.test.ts'] }] },
          ROOT,
        ),
      ).toMatchObject({ sources: [`${ROOT}/test/a.test.ts`] })
      expect(
        planAffected(
          [{ ...fixture, path: fixture.path.replace('ci.yml', 'ci.js') }],
          { ignore: [glob], widen: [], map: [] },
          ROOT,
        ),
      ).toMatchObject({ kind: 'none' })
    }
  })

  it('hands mapped files to vitest for dependencies no import expresses', () => {
    const config = {
      widen: [],
      map: [
        { when: 'app/api/**/route.ts', to: ['test/tenantIsolationSuite.ts'] },
      ],
    }
    expect(
      planAffected([file(`${ROOT}/app/api/invoices/route.ts`)], config, ROOT),
    ).toEqual({
      kind: 'related',
      sources: [
        `${ROOT}/app/api/invoices/route.ts`,
        `${ROOT}/test/tenantIsolationSuite.ts`,
      ],
      ignored: [],
    })
  })

  it('runs nothing when no module changed', () => {
    expect(planAffected([file(`${ROOT}/notes.txt`)], NONE, ROOT)).toEqual({
      kind: 'none',
      ignored: [`${ROOT}/notes.txt`],
    })
  })

  it('runs the mapped tests when a mapped file is deleted', () => {
    const config = {
      widen: [],
      map: [{ when: 'sql/**', to: ['src/b.test.js', 'sql/gone.test.js'] }],
    }
    expect(
      planAffected(
        [
          file(`${ROOT}/sql/a.sql`, true),
          file(`${ROOT}/sql/gone.test.js`, true),
        ],
        config,
        ROOT,
      ),
    ).toEqual({
      kind: 'related',
      sources: [`${ROOT}/src/b.test.js`],
      ignored: [],
    })
  })
})
