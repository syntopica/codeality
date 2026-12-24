"""BPY002: the file name is the snake_case of its primary declaration."""

from codeality_py.config.baseline_config import BaselineConfig
from codeality_py.config.module_role import ModuleRole
from codeality_py.model.finding import Finding
from codeality_py.model.rule_code import RuleCode
from codeality_py.model.severity import Severity
from codeality_py.parsing.source_file import SourceFile
from codeality_py.units.count_primary_declarations import count_primary_declarations
from codeality_py.units.names_file import names_file
from codeality_py.units.to_snake_case import to_snake_case


def file_matches_unit(source: SourceFile, config: BaselineConfig) -> tuple[Finding, ...]:
    """Report an ordinary module whose name does not name its declaration."""
    del config
    if source.role is not ModuleRole.ORDINARY or source.tree is None:
        return ()
    declarations = count_primary_declarations(source.tree, source.relative_path)
    if len(declarations) != 1:
        return ()
    name = declarations[0].name
    stem = source.relative_path.rsplit("/", 1)[-1].removesuffix(".py")
    if names_file(name, stem):
        return ()
    return (
        Finding(
            code=RuleCode.BPY002,
            severity=Severity.ERROR,
            message=f"{name} belongs in {to_snake_case(name)}.py, not {stem}.py",
            location=declarations[0].location,
            subject=name,
        ),
    )
