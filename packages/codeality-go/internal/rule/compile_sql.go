package rule

import (
	"regexp"
	"strings"
)

// compileSQL joins the patterns into two expressions, those that begin with
// <start> sharing it: repeated in every branch of one alternation, it starts a
// thread for each of them at every byte of a long string.
func compileSQL(flags string, patterns ...string) []*regexp.Regexp {
	var anchored, loose []string

	for _, pattern := range patterns {
		if rest, found := strings.CutPrefix(pattern, "<start>"); found {
			anchored = append(anchored, rest)
		} else {
			loose = append(loose, pattern)
		}
	}

	return []*regexp.Regexp{
		regexp.MustCompile(flags + expandSQL(strings.Join(loose, "|"))),
		regexp.MustCompile(flags + expandSQL("<start>(?:"+strings.Join(anchored, "|")+")")),
	}
}
