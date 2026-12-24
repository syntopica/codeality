package glob

import (
	"path"
	"strings"
)

// Valid reports whether [Match] can match anything with pattern. It splits the
// pattern first, as Match does: "[a/b]" is one class to the eye and two broken
// segments to Match.
func Valid(pattern string) bool {
	for segment := range strings.SplitSeq(pattern, "/") {
		if _, err := path.Match(segment, ""); err != nil {
			return false
		}
	}

	return true
}
