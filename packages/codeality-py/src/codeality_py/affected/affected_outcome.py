"""The closing line of a passing inner-loop run."""


def affected_outcome(test_count: int) -> str:
    """Say how much ran and that the full gate did not; zero is never a pass.

    ``test_count`` is the number of test files run, zero for the whole suite.
    """
    ran = f"{test_count} test file(s)" if test_count else "the whole suite"
    return f"affected: {ran} passed; the full gate has not run"
