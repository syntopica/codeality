"""Render the gate outcome for a terminal or for a machine."""

import json

from codeality_py.gate.gate_result import GateResult
from codeality_py.report.stage_document import stage_document
from codeality_py.report.stage_line import stage_line
from codeality_py.report.stage_output_block import stage_output_block


def render_gate_report(result: GateResult, as_json: bool) -> str:
    """Return the summary and what failing stages printed, or the JSON document."""
    if as_json:
        document = {
            "schema_version": 1,
            "stages": [stage_document(stage) for stage in result.stages],
        }
        return json.dumps(document, indent=2)
    summary = "\n".join(stage_line(stage) for stage in result.stages)
    return summary + "".join(stage_output_block(stage) for stage in result.stages)
