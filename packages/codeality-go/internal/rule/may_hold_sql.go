package rule

import (
	"slices"
	"strings"
)

// mayHoldSQL reports whether text has the words every pattern of looksLikeSQL
// needs, in any place and any case. The patterns take most of the time of a
// check, and few strings of a program get past this.
func mayHoldSQL(text string) bool {
	// Without regard to case, a pattern takes the long s for an "s" as well.
	lower := strings.ReplaceAll(strings.ToLower(text), "\u017f", "s")

	return slices.ContainsFunc(sqlWords(), func(words [][]string) bool {
		return !slices.ContainsFunc(words, func(anyOf []string) bool {
			return !slices.ContainsFunc(anyOf, func(word string) bool { return strings.Contains(lower, word) })
		})
	})
}

// sqlWords lists what the kinds of statement need: one word of every group. A
// new pattern in looksLikeSQL that needs none of these has to be added here.
func sqlWords() [][][]string {
	return [][][]string{
		{{"select"}, {"from"}},
		{{"insert", "replace"}, {"into"}},
		{{"update"}, {"set"}},
		{{"delete"}, {"from"}},
		{{"create", "alter", "drop"}, {"table", "index", "view", "trigger"}},
		{{"truncate"}, {"table"}},
		{{"with"}, {"as"}, {"("}},
	}
}
