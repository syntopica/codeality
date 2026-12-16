import { parse } from 'smol-toml'

const TOOL = 'syntopica-codeality-py'

/**
 * The gate's tools must be declared as a `quality` dependency group.
 *
 * `codeality-py gate` runs ruff, mypy, deptry, pip-audit and pytest from the
 * environment it is invoked in; a project that lists only the tool cannot
 * run its gate, and one whose floor is below 3.11 cannot list it at all.
 */
export function checkQualityGroup({ pyproject }) {
  if (!pyproject.includes(TOOL)) {
    return [
      {
        id: 'py-tool',
        level: 'error',
        message: `${TOOL} is not a dependency`,
        detail: 'Add the quality group with `codeality-py init --apply`.',
      },
    ]
  }
  const document = parse(pyproject)
  const declared = [
    ...(document['dependency-groups']?.quality ?? []),
    ...(document.project?.['optional-dependencies']?.quality ?? []),
  ]
  if (declared.some((entry) => String(entry).startsWith(TOOL))) return []
  return [
    {
      id: 'py-quality-group',
      level: 'error',
      message: `${TOOL} is declared outside the quality dependency group`,
      detail:
        'The gate needs ruff, mypy, deptry, pip-audit, pytest and pytest-cov ' +
        'beside it; `codeality-py init --apply` declares the group.',
    },
  ]
}
