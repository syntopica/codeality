# Vulnerable transitive dependencies

An advisory names a package you do not declare. Take the first step that clears
it. Each later step leaves more behind to maintain.

1. **Update the direct dependency that brings it in.** `pnpm why <name>` or
   `uv tree --invert --package <name>` shows which one.
2. **Refresh the lockfile.** The parent's range often admits the patched version
   already, and only the lock holds the old one. Then no manifest has to change:

   ```bash
   pnpm update -r <name>               # also reaches transitive packages
   uv lock --upgrade-package <name>
   ```

3. **Override it,** only when the parent's own range excludes the patched
   version. Record a task to remove the override, with the parent release that
   would make it unnecessary.
4. **Waive it with a reason and a date** when no version fixes it or the code
   cannot be reached. See
   [`baseline-audit`](./quality-gates.md#baseline-audit-advisories-with-an-expiry).

An override is not a way to skip steps 1 and 2. It hides the parent's range, so
it stays in force, unnoticed, after the parent has moved.

## pnpm

Overrides go in the root `pnpm-workspace.yaml`. Limit the selector to the
vulnerable range, so no other major is dragged along, and set a floor rather
than an exact version, so later patches still arrive:

```yaml
overrides:
  # <advisory id>, via <parent>. Remove when <parent> declares ^2.3.0.
  'some-package@>=2.0.0 <2.3.0': ^2.3.0
```

When the patched version is another major, name the parent as well, and test the
code that uses it: the parent was not written for that version.

```yaml
overrides:
  'some-parent@6>some-package': ^4.1.2
```

## uv

Both settings go under `[tool.uv]` in the root `pyproject.toml`.

- `constraint-dependencies = ["some-package>=2.3.0"]` narrows what the resolver
  may choose. Prefer it: when a parent does not admit the version, the
  resolution fails and says so.
- `override-dependencies = ["some-package>=2.3.0"]` replaces what every package
  declares, compatible or not. Use it only when the constraint cannot resolve.

## When to remove an override

When every parent's range admits the patched version. The lockfile then keeps it
without help.

`codeality doctor --only npm:overrides` lists the pnpm overrides in that state.
It reads the installed packages, because the lockfile shows the overridden range
instead of the declared one, so run it after `pnpm install`. It reports nothing
for an exact version, which may be there to keep a single copy, nor for uv. To
check a uv override, remove it, run `uv lock` and read the version it chose.

After removing one, install, and confirm with `pnpm why <name>` and the audit
that the vulnerable version did not return.
