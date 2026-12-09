from codeality_py.test_measure.phase_report import phase_report


def test_submillisecond_setup_is_preserved_and_ranked() -> None:
    report = phase_report([("a", "call", 0.0001), ("b", "setup", 0.0003)])
    assert report.findings[0].rule == "setup-dominates"
    assert "75.0%" in report.observations[0].message
    assert report.observations[1].evidence == ("0.000300s b", "0.000100s a")
    assert not phase_report([("a", "call", 1.0)]).findings
    assert not phase_report([]).findings
