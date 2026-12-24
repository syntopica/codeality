package stage

import (
	"github.com/syntopica/codeality/packages/codeality-go/internal/config"
	"github.com/syntopica/codeality/packages/codeality-go/internal/glob"
)

// isLeftOut reports whether the configuration keeps the file at name out of
// the findings: it is excluded, or it is generated. golangci-lint knows the
// generated files by their header, but not these globs.
func isLeftOut(cfg *config.Config, name string) bool {
	return glob.Any(cfg.Exclude, name) || glob.Any(cfg.Generated, name)
}
