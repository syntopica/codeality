package check

import (
	"slices"

	"github.com/syntopica/codeality/packages/codeality-go/internal/config"
	"github.com/syntopica/codeality/packages/codeality-go/internal/rule"
	"github.com/syntopica/codeality/packages/codeality-go/internal/source"
)

// directoryOverridden reports whether code is off for the directory of file: an
// override matches it or any file in it. Going by the file the finding is
// reported at would end an override on m.go the day somebody adds a.go.
func directoryOverridden(in *rule.Input, cfg *config.Config, file *source.File, code string) bool {
	return overridden(cfg, file.Dir, code) || slices.ContainsFunc(in.Siblings(file), func(sibling *source.File) bool {
		return sibling.Role != source.RoleGenerated && overridden(cfg, sibling.Path, code)
	})
}
