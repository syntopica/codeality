from codeality_py.test_measure.phase_report import phase_report


def test_submillisecond_setup_is_ranked_without_a_finding() -> None:
    report = phase_report([("a", "call", 0.0001), ("b", "setup", 0.0003)])
    assert "75.0%" in report.observations[0].message
    assert report.observations[1].evidence == ("0.000300s b", "0.000100s a")
    assert not report.findings
    assert not phase_report([("a", "call", 1.0)]).findings
    assert not phase_report([]).findings


def test_small_setups_that_add_up_are_a_finding() -> None:
    report = phase_report([(f"t{index}", "setup", 0.001) for index in range(60)])
    assert [finding.rule for finding in report.findings] == ["setup-dominates"]
