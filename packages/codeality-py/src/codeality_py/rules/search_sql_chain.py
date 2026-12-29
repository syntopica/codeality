"""Search the parts of a SQL pattern one after another."""

import re


def search_sql_chain(chain: tuple[re.Pattern[str], ...], text: str) -> list[re.Match[str]] | None:
    """Return the match of every part, each searched from where the last one ended.

    One pass per part, where a lazy gap inside one regex would scan to the end of
    the text again from every place the first part matches.
    """
    matches: list[re.Match[str]] = []
    for part in chain:
        match = part.search(text, matches[-1].end() if matches else 0)
        if match is None:
            return None
        matches.append(match)
    return matches
