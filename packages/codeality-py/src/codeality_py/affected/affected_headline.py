"""The line that says what is about to run and why."""

from codeality_py.affected.affected_plan import AffectedPlan


def affected_headline(plan: AffectedPlan, base: str, test_count: int) -> str:
    """Return the headline for a plan that runs something."""
    if plan.kind == "full":
        return f"affected: whole suite, because {plan.reason}"
    return (
        f"affected: {test_count} test file(s) reach {len(plan.sources)} changed file(s) "
        f"since {base}"
    )
