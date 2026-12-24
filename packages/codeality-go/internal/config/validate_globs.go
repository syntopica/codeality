package config

import (
	"fmt"

	"github.com/syntopica/codeality/packages/codeality-go/internal/glob"
)

// validateGlobs reports the first malformed pattern. One matches nothing, so
// a typo would leave its files checked, or unprotected, without a word.
func validateGlobs(c *Config) error {
	for _, key := range []struct {
		name     string
		patterns []string
	}{
		{"exclude", c.Exclude},
		{"generated", c.Generated},
		{"roles.data", c.Roles.Data},
		{"public-packages", c.PublicPackages},
		{"sql-globs", c.SQLGlobs},
		{"test-files", c.TestFiles},
		{"coverage-exclude", c.CoverageExclude},
	} {
		if err := refuseMalformed(key.name, key.patterns); err != nil {
			return err
		}
	}

	for _, override := range c.Overrides {
		if err := refuseMalformed("overrides.paths", override.Paths); err != nil {
			return err
		}
	}

	return nil
}

func refuseMalformed(key string, patterns []string) error {
	for _, pattern := range patterns {
		if !glob.Valid(pattern) {
			return &InvalidError{Reason: fmt.Sprintf("%s: %q is not a valid glob", key, pattern)}
		}
	}

	return nil
}
