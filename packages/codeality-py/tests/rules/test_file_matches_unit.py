"""BPY002 applies to ordinary modules holding exactly one declaration."""

import pytest

from codeality_py.config.module_role import ModuleRole
from codeality_py.rules.file_matches_unit import file_matches_unit

_CLASS = "class UserRepository:\n    pass\n"


def test_a_matching_name_is_clean(make_source, config) -> None:
    source = make_source(_CLASS, "src/pkg/user_repository.py")
    assert file_matches_unit(source, config) == ()


def test_a_mismatched_name_is_reported(make_source, config) -> None:
    findings = file_matches_unit(make_source(_CLASS, "src/pkg/repo.py"), config)
    assert len(findings) == 1
    assert "user_repository.py" in findings[0].message


def test_a_function_module_matches_its_function(make_source, config) -> None:
    source = make_source("def parse_date() -> None:\n    return None\n", "src/pkg/parse_date.py")
    assert file_matches_unit(source, config) == ()


def test_a_multi_declaration_module_is_left_to_bpy001(make_source, config) -> None:
    body = "class A:\n    pass\n\n\nclass B:\n    pass\n"
    assert file_matches_unit(make_source(body, "src/pkg/things.py"), config) == ()


def test_entrypoint_barrel_test_and_generated_roles_are_exempt(make_source, config) -> None:
    for role in (
        ModuleRole.ENTRYPOINT,
        ModuleRole.BARREL,
        ModuleRole.TEST,
        ModuleRole.GENERATED,
        ModuleRole.DATA,
        ModuleRole.REGISTRY,
        ModuleRole.STUB,
    ):
        source = make_source(_CLASS, "src/pkg/anything.py", role)
        assert file_matches_unit(source, config) == ()


@pytest.mark.parametrize(
    ("name", "stem"),
    [
        ("Vector2D", "vector2d"),
        ("Vector2D", "vector_2d"),
        ("Vector2D", "vector2_d"),
        ("Point3D", "point3d"),
        ("Point3D", "point3_d"),
        ("B2BOrder", "b2b_order"),
        ("B2BOrder", "b2_border"),
        ("UUIDv4", "uuidv4"),
        ("UUIDv4", "uui_dv4"),
        ("HTTP2Client", "http2_client"),
        ("_Vector2D", "_vector2_d"),
    ],
)
def test_a_digit_may_be_spelled_the_natural_or_the_earlier_way(
    make_source, config, name: str, stem: str
) -> None:
    source = make_source(f"class {name}: ...\n", f"src/pkg/{stem}.py")
    assert file_matches_unit(source, config) == ()


@pytest.mark.parametrize(
    ("name", "stem", "suggested"),
    [
        ("UserRepository", "userrepository", "user_repository"),
        ("HTTP2Client", "http2client", "http2_client"),
        ("Vector2D", "vector", "vector2d"),
        ("Vector2D", "vector3d", "vector2d"),
        ("B2BOrder", "b2border", "b2b_order"),
        ("V1_2", "v12", "v1_2"),
    ],
)
def test_every_other_boundary_is_still_required(
    make_source, config, name: str, stem: str, suggested: str
) -> None:
    source = make_source(f"class {name}: ...\n", f"src/pkg/{stem}.py")
    (finding,) = file_matches_unit(source, config)
    assert f"belongs in {suggested}.py" in finding.message
