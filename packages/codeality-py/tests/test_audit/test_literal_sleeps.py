"""Only a sleep the suite really waits out is reported."""

from pathlib import Path

import pytest

from codeality_py.config.load_config import load_config
from codeality_py.test_audit.literal_sleeps import literal_sleeps
from codeality_py.test_audit.run_test_audit import run_test_audit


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
        "import asyncio\n\ndef test_a():\n    asyncio.run(asyncio.sleep(2))\n",
        "import asyncio\n\ndef test_a(loop):\n    loop.run_until_complete(asyncio.sleep(2))\n",
    ],
)
def test_a_real_wait_is_counted(tmp_path: Path, source: str) -> None:
    assert [seconds for _, seconds in _sleeps(tmp_path, source)] == [2.0]


@pytest.mark.parametrize(
    "source",
    [
        "import time as t\nt.sleep(1)\n",
        "from time import sleep as z\nz(1)\n",
        "import asyncio as aio\n\nasync def test_a():\n    await aio.sleep(1)\n",
    ],
)
def test_an_aliased_sleep_is_counted(tmp_path: Path, source: str) -> None:
    assert [seconds for _, seconds in _sleeps(tmp_path, source)] == [1.0]


def test_an_aliased_deadline_still_ends_a_sleep(tmp_path: Path) -> None:
    source = (
        "from asyncio import sleep, timeout as within\n\n"
        "async def test_a():\n    async with within(0.01):\n        await sleep(5)\n"
    )
    assert _sleeps(tmp_path, source) == ()


def test_a_project_function_named_sleep_is_not_counted(tmp_path: Path) -> None:
    assert _sleeps(tmp_path, "from app.clock import sleep\nsleep(5)\n") == ()


def test_a_sleep_in_a_conftest_is_reported_once(tmp_path: Path) -> None:
    (tmp_path / "tests").mkdir()
    (tmp_path / "tests" / "conftest.py").write_text(
        "import time\nimport pytest\n\n@pytest.fixture(autouse=True)\n"
        "def slow():\n    time.sleep(1)\n",
        encoding="utf-8",
    )
    for name in ("test_a.py", "test_b.py"):
        (tmp_path / "tests" / name).write_text("def test_x():\n    pass\n", encoding="utf-8")
    (finding,) = run_test_audit(load_config(tmp_path)).findings
    assert finding.evidence == ("tests/conftest.py:6: sleep(1)",)
