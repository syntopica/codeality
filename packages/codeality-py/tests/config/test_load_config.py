"""Configuration is validated strictly; a typo never falls back to defaults."""

from pathlib import Path

import pytest

from codeality_py.config.config_error import ConfigError
from codeality_py.config.load_config import load_config
from codeality_py.config.module_role import ModuleRole


def _write(tmp_path: Path, body: str) -> Path:
    (tmp_path / "codeality-py.toml").write_text(body, encoding="utf-8")
    return tmp_path


def test_defaults_apply_when_no_config_file_exists(tmp_path: Path) -> None:
    (tmp_path / "src").mkdir()
    config = load_config(tmp_path)
    assert config.limits.max_file_lines == 150
    assert config.limits.test_max_file_lines == 300
    assert config.source_roots == ("src",)
    assert config.respect_gitignore is True


def test_source_roots_fall_back_to_top_level_packages(tmp_path: Path) -> None:
    package = tmp_path / "atrium"
    package.mkdir()
    (package / "__init__.py").write_text("", encoding="utf-8")
    assert load_config(tmp_path).source_roots == ("atrium",)


def test_unknown_top_level_key_is_fatal(tmp_path: Path) -> None:
    _write(tmp_path, "schema-version = 1\nmax_file_lines = 150\n")
    with pytest.raises(ConfigError, match="unknown key"):
        load_config(tmp_path)


def test_unknown_limits_key_is_fatal(tmp_path: Path) -> None:
    _write(tmp_path, "schema-version = 1\n[limits]\nmaxfilelines = 10\n")
    with pytest.raises(ConfigError, match=r"\[limits\]"):
        load_config(tmp_path)


def test_unsupported_schema_version_is_fatal(tmp_path: Path) -> None:
    _write(tmp_path, "schema-version = 99\n")
    with pytest.raises(ConfigError, match="schema-version"):
        load_config(tmp_path)


def test_a_missing_schema_version_is_fatal(tmp_path: Path) -> None:
    _write(tmp_path, "respect-gitignore = false\n")
    with pytest.raises(ConfigError, match="schema-version"):
        load_config(tmp_path)


def test_a_file_claimed_by_two_roles_is_fatal(tmp_path: Path) -> None:
    _write(
        tmp_path,
        'schema-version = 1\n[roles]\ndata = ["src/a.py"]\nregistry = ["src/a.py"]\n',
    )
    with pytest.raises(ConfigError, match="claimed by"):
        load_config(tmp_path)


def test_roles_are_read_and_merged_with_generated_defaults(tmp_path: Path) -> None:
    _write(tmp_path, 'schema-version = 1\n[roles]\ndata = ["src/constants.py"]\n')
    config = load_config(tmp_path)
    assert config.roles[ModuleRole.DATA] == ("src/constants.py",)
    assert "**/*_pb2.py" in config.roles[ModuleRole.GENERATED]


def test_a_broad_override_requires_a_reason(tmp_path: Path) -> None:
    _write(
        tmp_path,
        'schema-version = 1\n[[overrides]]\npaths = ["legacy/**"]\ndisable = ["BPY001"]\n',
    )
    with pytest.raises(ConfigError, match="reason"):
        load_config(tmp_path)


def test_an_unknown_rule_code_in_an_override_is_fatal(tmp_path: Path) -> None:
    _write(
        tmp_path,
        'schema-version = 1\n[[overrides]]\npaths = ["a.py"]\ndisable = ["BPY999"]\n',
    )
    with pytest.raises(ConfigError, match="unknown rule code"):
        load_config(tmp_path)


def test_the_suite_is_unbudgeted_unless_the_project_says_otherwise(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.delenv("CODEALITY_PY_TEST_BUDGET_SECONDS", raising=False)
    (tmp_path / "src").mkdir()
    assert load_config(tmp_path).test_budget_seconds == 0


def test_the_test_budget_is_read(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("CODEALITY_PY_TEST_BUDGET_SECONDS", raising=False)
    _write(tmp_path, "schema-version = 1\ntest-budget-seconds = 300\n")
    config = load_config(tmp_path)
    assert config.test_budget_seconds == 300
    assert config.test_budget_source == "codeality-py.toml"


def test_the_environment_overrides_the_test_budget(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """2026-09-25: spectalive/qlctool's suite takes 75 s on the developer's
    machine and 292-347 s on GitHub's 4-core runners, where 3.11 and 3.13 fall
    back to coverage's slow tracer. One committed number cannot guard both.
    """
    monkeypatch.setenv("CODEALITY_PY_TEST_BUDGET_SECONDS", "600")
    _write(tmp_path, "schema-version = 1\ntest-budget-seconds = 120\n")
    config = load_config(tmp_path)
    assert config.test_budget_seconds == 600
    assert config.test_budget_source == "CODEALITY_PY_TEST_BUDGET_SECONDS"


def test_an_empty_budget_variable_changes_nothing(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("CODEALITY_PY_TEST_BUDGET_SECONDS", "")
    _write(tmp_path, "schema-version = 1\ntest-budget-seconds = 120\n")
    config = load_config(tmp_path)
    assert config.test_budget_seconds == 120
    assert config.test_budget_source == "codeality-py.toml"


@pytest.mark.parametrize("value", ["ten", "1.5", "0", "-30"])
def test_a_budget_variable_that_is_not_a_positive_integer_is_fatal(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, value: str
) -> None:
    monkeypatch.setenv("CODEALITY_PY_TEST_BUDGET_SECONDS", value)
    _write(tmp_path, "schema-version = 1\ntest-budget-seconds = 120\n")
    with pytest.raises(ConfigError, match="CODEALITY_PY_TEST_BUDGET_SECONDS"):
        load_config(tmp_path)


def test_the_projects_own_coverage_floor_stays_when_no_threshold_is_named(tmp_path: Path) -> None:
    (tmp_path / "src").mkdir()
    assert load_config(tmp_path).coverage_threshold is None


def test_a_source_root_that_does_not_exist_is_fatal(tmp_path: Path) -> None:
    (tmp_path / "src").mkdir()
    _write(tmp_path, 'schema-version = 1\nsource-roots = ["src", "srcs"]\n')
    with pytest.raises(ConfigError, match="does not exist: srcs"):
        load_config(tmp_path)


@pytest.mark.parametrize(
    ("body", "named"),
    [
        ('source-roots = "src"', "source-roots"),
        ('test-roots = "tests"', "test-roots"),
        ('sql-resource-globs = "sql/*.sql"', "sql-resource-globs"),
        ('[audit]\nignore-vulns = "CVE-1"', "ignore-vulns"),
        ('[[overrides]]\npaths = "src/a.py"\nreason = "x"', "paths"),
    ],
)
def test_a_string_where_a_list_belongs_is_fatal(tmp_path: Path, body: str, named: str) -> None:
    """tuple("src") would read it as the three roots s, r and c."""
    (tmp_path / "src").mkdir()
    _write(tmp_path, f"schema-version = 1\n{body}\n")
    with pytest.raises(ConfigError, match=named):
        load_config(tmp_path)


@pytest.mark.parametrize(("value", "names"), [('"a"', ("a",)), ('["a", "b"]', ("a", "b"))])
def test_import_package_takes_one_name_or_several(
    tmp_path: Path, value: str, names: tuple[str, ...]
) -> None:
    (tmp_path / "src").mkdir()
    _write(tmp_path, f"schema-version = 1\nimport-package = {value}\n")
    assert load_config(tmp_path).import_packages == names


def test_a_test_folder_named_test_is_the_test_root(tmp_path: Path) -> None:
    (tmp_path / "test").mkdir()
    assert load_config(tmp_path).test_roots == ("test",)
