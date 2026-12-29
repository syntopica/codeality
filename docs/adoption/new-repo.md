# Adopting the baseline in a new repository

## 1. Initialize the project

Create your app or library with your framework CLI (Next.js, Vite, Astro, and so
on). Enable TypeScript and ESM where the template allows.

## 2. Add baseline packages

```bash
pnpm add -D @syntopica/eslint-config @syntopica/prettier-config @syntopica/tsconfig
```

Add framework peers as required by the ESLint layers you will import (see
`@syntopica/eslint-config` README).

### Allow the build scripts pnpm blocks

pnpm 11 and later refuse to run a dependency's install scripts until you say
which are allowed, so a fresh repo fails with `ERR_PNPM_IGNORED_BUILDS` naming
`esbuild`, `lefthook`, `unrs-resolver` or `sharp`. The
`pnpm.onlyBuiltDependencies` field the error suggests putting in `package.json`
is **ignored since pnpm 11**. The working form is `allowBuilds:` in
`pnpm-workspace.yaml`, which is what this monorepo uses - and the file is needed
even in a single-package repo:

```yaml
# pnpm-workspace.yaml
allowBuilds:
  lefthook: true
  unrs-resolver: true
  # nuxt-app only.
  esbuild: true
  # nextjs-app and astro-site: their image optimiser.
  sharp: true
```

Everything not listed stays blocked, which is the point: no dependency runs a
postinstall you did not decide about. CI needs this too - pnpm errors on
un-decided build scripts under `--frozen-lockfile`.

### Start the security gate green

No template needs an advisory waiver. Some advisories do have a fix that sits
outside the range a parent declares, so a new repository needs these overrides
in the same `pnpm-workspace.yaml`, or `check:security` fails on day one
(measured 2026-12-23 on a fresh resolution of every template):

```yaml
# pnpm-workspace.yaml
overrides:
  # Every template, via type-coverage>type-coverage-core.
  'minimatch@>=7.0.0 <11.0.8': ^11.0.8
  # vue-app and nuxt-app, via @vue/test-utils>js-beautify.
  'glob@>=11.0.0 <14.0.6': ^14.0.6
  # astro-site, via astro>svgo>css-select.
  'css-select@6>domutils': ^4.1.2
  'css-what@>=2.0.0 <8.1.0': ^8.1.0
  # nuxt-app, via nitropack>@vercel/nft. Only together with the patch below.
  '@mapbox/node-pre-gyp@2.0.3>tar': ^8.1.2
patchedDependencies:
  # nuxt-app: copy the file from `patches/` in this repository.
  '@mapbox/node-pre-gyp@2.0.3': patches/node-pre-gyp-2.0.3-tar8.patch
```

Keep only the lines your template names: pnpm rejects a patch that no installed
package uses. [Vulnerable dependencies](../standards/vulnerable-dependencies.md)
says when to remove each one, and when a waiver in `.baseline-advisories.json`
is right.

`check:ci` does not run the audit, on purpose: advisories are published daily,
so an audit inside `check:ci` would turn an unchanged commit red overnight.
`check:security` runs it in its own CI job, after a secret scan that needs the
`gitleaks` binary on `PATH` (`brew install gitleaks`); run `pnpm check:security`
locally before a release to see the same result.

### Next.js 16.3+ with the TypeScript alias needs one config flag

This repo aliases `typescript` to `npm:@typescript/typescript6` (the TS7 native
compiler trial). Next 16.3 flipped type checking to the `tsc` CLI by default and
locates that CLI through the resolved `typescript` package's own `bin.tsc`
entry - which the alias does not declare; its only bin is `tsc6`. So
`next build` dies with "It looks like you're trying to use TypeScript but do not
have the required package(s) installed" even though
`require.resolve('typescript')` resolves fine, and it runs
`pnpm install --save-dev typescript` over your alias on the way out.

`templates/nextjs-app` used to pin `next`, `eslint-config-next` and
`@next/eslint-plugin-next` to an exact 16.2.x for this reason. It no longer
does. Setting `experimental.useTypeScriptCli: false` in `next.config.ts` sends
Next back to the compiler API entry (`lib/typescript.js`), which resolves
through the alias normally and type-checks exactly as 16.2.x did:

```typescript
const nextConfig: NextConfig = {
  experimental: {
    useTypeScriptCli: false,
  },
}
```

Measured on 16.3.2: the build fails without the flag and succeeds with it, and
moving off 16.2.12 removed two `pnpm audit` high findings that previously needed
`overrides` entries (`sharp` GHSA-f88m-g3jw-g9cj and PostCSS GHSA-6g55-p6wh-862q
/ GHSA-r28c-9q8g-f849).

Drop the flag once the alias ships a `tsc` bin, or once you move to a real
`typescript` package. If you are not using the alias at all, you never needed
it.

## 3. Wire Prettier

Create `prettier.config.mjs`:

```javascript
export { default } from '@syntopica/prettier-config'
```

For a frontend app with Tailwind, use `@syntopica/prettier-config/frontend`
instead.

## 4. Wire TypeScript

Set `extends` in `tsconfig.json` to the profile that matches your stack, for
example:

```json
{
  "extends": "@syntopica/tsconfig/nextjs.json"
}
```

## 5. Wire ESLint (flat config)

Add `eslint.config.ts` and compose layers from `@syntopica/eslint-config` (for
example `base`, then `nextjs` or `vite-react`). Use `jiti` or your bundler to
load TypeScript if needed.

## 6. Scripts

Add scripts such as `"lint": "eslint ."`, `"format": "prettier --write ."`, and
`"type-check": "tsc --noEmit"` to `package.json`.

## 7. Wire the quality gates

Add `@syntopica/quality-config` and generate the per-project config files from
its factories, instead of copying JSON by hand:

```bash
pnpm add -D @syntopica/quality-config knip dependency-cruiser lefthook
```

```ts
// knip.config.ts
import { createKnipConfig } from '@syntopica/quality-config/knip'

export default createKnipConfig({ framework: 'nextjs' }) // or astro, nestjs, nuxt, tauri, ts-package, vite-react, vite-vue
```

`lefthook.yml` is plain YAML, not a TypeScript factory loaded at runtime - copy
it from the closest matching template under `templates/*/lefthook.yml` (or from
`createLefthookConfig()` in `@syntopica/quality-config/lefthook` if generating
it programmatically), copy the template's `.lefthook/` folder with it (the
pre-push secret scan lives there), then run `pnpm exec lefthook install`.

`dependency-cruiser` only pays off once there is more than one package to graph;
a single-package repo can skip `deps:graph` until it becomes a monorepo. Every
gate's threshold and rationale is in
[quality-gates.md](../standards/quality-gates.md).

## 8. Conformance check

```bash
pnpm dlx @syntopica/create-baseline --check
```

`--check` asserts the gates are **wired**, not merely installed: `lint` fails on
warnings, every gate is reachable from what CI actually runs, a workflow fires
on push, actions are pinned to commit SHAs, coverage is produced and
thresholded, lefthook reached `.git/hooks`, and the installed ranges can resolve
the pinned baseline. Run it in CI; run `--fix` locally to repair the mechanical
half.

Waive a finding by id in `baseline.exceptions.json`:

```json
{
  "gate:dupes": {
    "reason": "generated client, excluded from the duplication budget",
    "expires": "2026-12-31"
  }
}
```

`reason` is required - a silent waiver and a missing gate are the same thing
from outside. `expires` is optional and enforced: a stale waiver becomes a
finding of its own, which is the difference between this and prose in a TODO.

Use `--soft` to print install hints without failing, or `--hard` to also require
an `eslint.config.*` and the quality-gate config files to exist.

## 9. The whole estate

```bash
pnpm --package=@syntopica/create-baseline dlx baseline-estate ~/p
```

One row per repository that depends on a `@syntopica/*` package, one column per
class of gate. Run it before publishing a change to these packages: the estate
is the release's blast radius.
