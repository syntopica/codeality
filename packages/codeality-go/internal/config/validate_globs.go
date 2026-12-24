package config

// validateGlobs reports the first malformed pattern outside the overrides,
// which look at their own.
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

	return nil
}
