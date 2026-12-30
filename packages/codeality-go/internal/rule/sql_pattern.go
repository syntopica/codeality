package rule

import "strings"

// sqlPattern joins the patterns into one, those that begin with <start>
// sharing it: repeated in every branch of the alternation, it starts a thread
// for each of them at every byte of a long string.
func sqlPattern(flags string, patterns ...string) string {
	var anchored, loose []string

	for _, pattern := range patterns {
		if rest, found := strings.CutPrefix(pattern, "<start>"); found {
			anchored = append(anchored, rest)
		} else {
			loose = append(loose, pattern)
		}
	}

	return flags + expandSQL(strings.Join(loose, "|")+"|<start>(?:"+strings.Join(anchored, "|")+")")
}
