// GitHub Actions pinned to a commit SHA, not a tag.
//
// A tag is mutable: whoever controls the action repository can move `v6` to
// any commit at any time, and every workflow that references it runs the new
// code on the next push with no diff anywhere in this repo. A SHA cannot be
// moved. The trailing comment records which tag the SHA was resolved from, so
// Renovate can still offer the upgrade and a reader can still tell the version.
//
// Resolved via `gh api repos/<owner>/<repo>/git/ref/tags/<tag>`. An annotated
// tag (pnpm/action-setup) points at a tag object, so its commit needs a second
// dereference through `git/tags/<sha>` - taking the first SHA would pin a
// tag object the runner cannot check out.
export const ACTION_PINS = {
  checkout: {
    uses: 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
    tag: 'v7.0.1',
  },
  setupNode: {
    uses: 'actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce',
    tag: 'v7.2.0',
  },
  setupPnpm: {
    uses: 'pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115',
    tag: 'v6.1.1',
  },
  actionlint: {
    uses: 'raven-actions/actionlint@b2c081142d48083ced1b35912160cab58b91b816',
    tag: 'v2.3.0',
  },
  zizmor: {
    uses: 'zizmorcore/zizmor-action@1b4550e929643b8b26a62303c6bd64814271a4f1',
    tag: 'v0.9.2',
  },
}
