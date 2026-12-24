package config

import (
	"fmt"
	"slices"
	"strings"
)

// Override turns rules off for the files its globs match. A reason is
// mandatory: an exception nobody can explain is debt, not policy.
type Override struct {
	Paths   []string `yaml:"paths"`
	Disable []string `yaml:"disable"`
	Reason  string   `yaml:"reason"`
}

func (o *Override) validate() error {
	if o.Reason == "" || len(o.Paths) == 0 || len(o.Disable) == 0 {
		return &InvalidError{Reason: "every override needs paths, disable and a reason"}
	}

	for _, code := range o.Disable {
		if !slices.Contains(RuleCodes(), code) {
			return &InvalidError{Reason: fmt.Sprintf("overrides.disable: %q is not the code of a rule; the codes are %s",
				code, strings.Join(RuleCodes(), ", "))}
		}
	}

	return refuseMalformed("overrides.paths", o.Paths)
}
