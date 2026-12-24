"""A declaration cannot leave the count by moving into a block."""

import pytest

from codeality_py.config.module_role import ModuleRole
from codeality_py.rules.file_matches_unit import file_matches_unit
from codeality_py.rules.one_primary_unit import one_primary_unit

_UNIT = "def unit(): ...\n\n\n"
_TWO = "    class A: ...\n    class B: ...\n"


def _messages(make_source, config, body: str) -> list[str]:
    """Return the BPY001 messages, none for a clean module."""
    return [finding.message for finding in one_primary_unit(make_source(body), config)]


@pytest.mark.parametrize(
    "block",
    [
        f"try:\n{_TWO}finally:\n    pass\n",
        f"try:\n    pass\nexcept ImportError:\n{_TWO}",
        f"try:\n    pass\nexcept* ImportError:\n{_TWO}",
        f"try:\n    pass\nexcept ImportError:\n    pass\nelse:\n{_TWO}",
        f"try:\n    pass\nfinally:\n{_TWO}",
        f"with contextlib.suppress(ImportError):\n{_TWO}",
        f"for _ in range(1):\n{_TWO}",
        f"while True:\n{_TWO}    break\n",
        f"if a:\n    pass\nelif b:\n{_TWO}",
        f"if a:\n    pass\nelif b:\n    pass\nelse:\n{_TWO}",
        "match a:\n    case 1:\n        class A: ...\n    case _:\n        class B: ...\n",
        "if a:\n    with b:\n        class A: ...\n        class B: ...\n",
    ],
)
def test_declarations_in_a_block_count(make_source, config, block: str) -> None:
    messages = _messages(make_source, config, _UNIT + block)
    assert messages == ["3 declarations in one module; A, B belong in their own files"]


@pytest.mark.parametrize(
    "block",
    [
        "try:\n    from fast import loads\nexcept ImportError:\n    def loads(s): ...\n",
        "try:\n    import numpy as np\nexcept ImportError:\n    class np: ...\n",
        "try:\n    import a.b\nexcept ImportError:\n    class a: ...\n",
        "try:\n    A, B = mod.A, mod.B\nexcept AttributeError:\n    class A: ...\n    class B: ...\n",
        "try:\n    if new:\n        from x import f\nexcept ImportError:\n    def f(): ...\n",
        "try:\n    from fast import loads\nexcept ImportError:\n    loads = None\n",
        "with contextlib.suppress(ImportError):\n    import fast\n",
        "if __name__ == '__main__':\n    def run(): ...\n",
    ],
)
def test_the_fallback_of_an_import_is_no_unit(make_source, config, block: str) -> None:
    assert _messages(make_source, config, _UNIT + block) == []


@pytest.mark.parametrize(
    "body",
    [
        "try:\n    class A(Fast): ...\nexcept NameError:\n    class A: ...\n",
        "if a:\n    class A: ...\nelif b:\n    class A: ...\nelse:\n    class A: ...\n",
        "match a:\n    case 1:\n        class A: ...\n    case _:\n        class A: ...\n",
        "if a:\n    from x import A\nelse:\n    class A: ...\n",
    ],
)
def test_one_unit_written_in_several_branches_counts_once(make_source, config, body: str) -> None:
    assert _messages(make_source, config, body) == []


def test_another_name_in_the_handler_is_a_second_unit(make_source, config) -> None:
    block = "try:\n    from fast import loads\nexcept ImportError:\n    def dumps(s): ...\n"
    assert _messages(make_source, config, _UNIT + block) != []


_IMPORT_LOADS = "try:\n    from fast import loads\nexcept ImportError:\n    def loads(s): ...\n"


@pytest.mark.parametrize(
    "body",
    [
        _IMPORT_LOADS,
        "try:\n    loads = fast.loads\nexcept AttributeError:\n    def loads(s): ...\n",
        f"{_IMPORT_LOADS}except NameError:\n    def loads(s): ...\n",
    ],
)
def test_a_module_that_is_only_a_fallback_has_it_as_its_unit(
    make_source, config, body: str
) -> None:
    assert _messages(make_source, config, body) == []
    assert file_matches_unit(make_source(body, "src/pkg/loads.py"), config) == ()
    (finding,) = file_matches_unit(make_source(body, "src/pkg/compat.py"), config)
    assert "loads belongs in loads.py" in finding.message


def test_a_module_of_two_fallbacks_holds_two_units(make_source, config) -> None:
    body = _IMPORT_LOADS + _IMPORT_LOADS.replace("loads", "dumps")
    assert _messages(make_source, config, body) == [
        "2 declarations in one module; dumps belong in their own files"
    ]


def test_an_import_with_a_constant_fallback_declares_nothing(make_source, config) -> None:
    body = "try:\n    import fast\nexcept ImportError:\n    fast = None\n"
    (message,) = _messages(make_source, config, body)
    assert message.startswith("no declaration")


@pytest.mark.parametrize("role", [ModuleRole.DATA, ModuleRole.ENTRYPOINT])
def test_a_fallback_is_no_unit_of_a_data_module_or_an_entrypoint(
    make_source, config, role: ModuleRole
) -> None:
    body = _IMPORT_LOADS + _IMPORT_LOADS.replace("loads", "dumps")
    assert one_primary_unit(make_source(body, "src/pkg/x.py", role), config) == ()
