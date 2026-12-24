package naming

import (
	"slices"
	"strings"
	"unicode"
	"unicode/utf8"
)

// Spellings converts a Go identifier to snake_case, keeping initialisms whole:
// "HTTPServer" is "http_server", "JobIDs" is "job_ids", "IPv4Range" is
// "ipv4_range". A second spelling, when there is one, goes by upper and lower
// case alone, "i_pv4_range", which is what the tool asked for up to 0.2.0.
func Spellings(name string) []string {
	snake := splitWords(name, func(runes []rune, index int) bool {
		return startsWord(runes, index) && !insideInitialism(runes, index)
	})

	return slices.Compact([]string{snake, splitWords(name, startsWord)})
}

func splitWords(name string, opensWord func(runes []rune, index int) bool) string {
	runes := []rune(name)

	var out strings.Builder

	for index, current := range runes {
		if index > 0 && opensWord(runes, index) {
			out.WriteByte('_')
		}

		out.WriteRune(unicode.ToLower(current))
	}

	return out.String()
}

// startsWord reports whether the upper-case rune at index opens a new word.
func startsWord(runes []rune, index int) bool {
	if !unicode.IsUpper(runes[index]) || runes[index-1] == '_' {
		return false
	}

	if !unicode.IsUpper(runes[index-1]) {
		return true
	}

	// Inside a run of capitals, the last one opens a word when lower case
	// follows ("HTTPServer"), unless that is only a plural "s" ("IDs").
	if index+1 >= len(runes) || !unicode.IsLower(runes[index+1]) {
		return false
	}

	pluralOnly := runes[index+1] == 's' && (index+2 == len(runes) || unicode.IsUpper(runes[index+2]))

	return !pluralOnly
}

// insideInitialism reports whether the capital at index belongs to the word
// before it although lower case follows: a version, as in "IPv4" and "UUIDv7",
// or "OAuth". A lone capital stays a word, as in "IsATest" and "PlanBv2".
func insideInitialism(runes []rune, index int) bool {
	if !unicode.IsUpper(runes[index-1]) {
		return false
	}

	rest := string(runes[index+1:])
	if len(rest) > 1 && rest[0] == 'v' && '0' <= rest[1] && rest[1] <= '9' {
		return true
	}

	after, isAuth := strings.CutPrefix(rest, "uth")
	next, _ := utf8.DecodeRuneInString(after)

	return isAuth && string(runes[index-1:index+1]) == "OA" &&
		(index == 1 || !unicode.IsUpper(runes[index-2])) && !unicode.IsLower(next)
}
