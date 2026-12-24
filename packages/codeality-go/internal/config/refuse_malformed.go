package config

import (
	"fmt"

	"github.com/syntopica/codeality/packages/codeality-go/internal/glob"
)

// refuseMalformed reports the first malformed pattern under key. One matches
// nothing, so a typo would leave its files checked, or unprotected, without a
// word.
func refuseMalformed(key string, patterns []string) error {
	for _, pattern := range patterns {
		if !glob.Valid(pattern) {
			return &InvalidError{Reason: fmt.Sprintf("%s: %q is not a valid glob", key, pattern)}
		}
	}

	return nil
}
