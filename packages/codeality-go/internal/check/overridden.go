package check

import (
	"slices"

	"github.com/syntopica/codeality/packages/codeality-go/internal/config"
	"github.com/syntopica/codeality/packages/codeality-go/internal/glob"
)

// overridden reports whether an override turns code off for the path name.
func overridden(cfg *config.Config, name, code string) bool {
	for _, override := range cfg.Overrides {
		if slices.Contains(override.Disable, code) && glob.Any(override.Paths, name) {
			return true
		}
	}

	return false
}
