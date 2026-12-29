"""Only a sleep the suite really waits out is reported."""

from pathlib import Path

import pytest

from codeality_py.test_audit.literal_sleeps import literal_sleeps


def _sleeps(tmp_path: Path, source: str) -> tuple[tuple[int, float], ...]:
    path = tmp_path / "test_unit.py"
    path.write_text(source, encoding="utf-8")
    return literal_sleeps(path)


@pytest.mark.parametrize(
    "body",
    [
        "await asyncio.wait_for(asyncio.sleep(3600), timeout=0.01)",
        "task = asyncio.create_task(asyncio.sleep(60))\n    task.cancel()",
        "async with asyncio.timeout(0.01):\n        await asyncio.sleep(5)",
        "async with asyncio.timeout_at(0):\n        await asyncio.sleep(5)",
    ],
)
def test_a_sleep_that_is_ended_early_is_not_counted(tmp_path: Path, body: str) -> None:
    assert _sleeps(tmp_path, f"import asyncio\n\nasync def test_a():\n    {body}\n") == ()


@pytest.mark.parametrize(
    "source",
    [
        "import asyncio\n\nasync def test_a():\n    await asyncio.sleep(2)\n",
        "import time\n\ndef test_a():\n    time.sleep(2)\n",
    ],
)
def test_a_real_wait_is_counted(tmp_path: Path, source: str) -> None:
    assert [seconds for _, seconds in _sleeps(tmp_path, source)] == [2.0]
