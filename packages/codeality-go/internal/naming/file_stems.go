package naming

import (
	"slices"
	"strings"
)

// FileStems lists the file stems that spell the Go identifier name. The first
// is the one to propose, because Go builds a file of that name everywhere. The
// snake case behind it can end in what Go reads as a test marker or a platform,
// and is right in front of a real one, as in "render_js_linux".
func FileStems(name string) []string {
	var stems []string

	for _, spelled := range Spellings(name) {
		for _, stem := range []string{builtEverywhere(spelled), spelled} {
			if !slices.Contains(stems, stem) {
				stems = append(stems, stem)
			}
		}
	}

	return stems
}

// builtEverywhere joins to the word before it a last word that Go gives a
// meaning to in a file name: "ab_test" is "abtest", "render_js" is "renderjs".
// A stem of one word has no such meaning.
func builtEverywhere(stem string) string {
	// Go skips a file that starts with an underscore.
	if trimmed := strings.TrimLeft(stem, "_"); trimmed != "" {
		stem = trimmed
	}

	cut := strings.LastIndex(stem, "_")
	for cut >= 0 && hasMeaning(stem[cut+1:]) {
		stem = stem[:cut] + stem[cut+1:]
		cut = strings.LastIndex(stem, "_")
	}

	return stem
}

// hasMeaning reports whether Go reads word, at the end of a file name, as a
// test marker or a platform.
func hasMeaning(word string) bool {
	return word == "test" || slices.Contains(knownOS(), word) || slices.Contains(knownArch(), word)
}
