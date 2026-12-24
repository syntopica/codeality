package config

// RuleCodes lists the codes an override can name. The rules themselves need
// the configuration, so they cannot be asked here; a test of theirs keeps the
// two lists equal.
func RuleCodes() []string {
	return []string{
		"BGO000", "BGO001", "BGO002", "BGO003", "BGO004", "BGO005", "BGO006", "BGO007", "BGO008", "BGO009",
	}
}
