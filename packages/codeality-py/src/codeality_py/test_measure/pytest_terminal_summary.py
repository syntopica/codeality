"""Export the measured phases from pytest's controller process."""

import json
import os
from pathlib import Path
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from _pytest.terminal import TerminalReporter


def pytest_terminal_summary(terminalreporter: "TerminalReporter") -> None:
    """Save raw durations before terminal formatting rounds short tests to zero."""
    phases = [
        (report.nodeid, report.when, report.duration)
        for reports in terminalreporter.stats.values()
        for report in reports
        if getattr(report, "when", None) in {"setup", "call", "teardown"}
    ]
    Path(os.environ["CODEALITY_DURATION_FILE"]).write_text(json.dumps(phases), encoding="utf-8")
