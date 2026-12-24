package check

import (
	"github.com/syntopica/codeality/packages/codeality-go/internal/baseline"
	"github.com/syntopica/codeality/packages/codeality-go/internal/rule"
	"github.com/syntopica/codeality/packages/codeality-go/internal/source"
)

// identify returns the fingerprint of a violation reported at file, and the
// ones an earlier version may have recorded it under.
//
// A violation about a directory is identified by the directory: a file added
// before the one it is reported at must not make it look new. Up to 0.2.0 it
// was identified by the first file, which can be any of them by now.
func identify(in *rule.Input, file *source.File, code string, violation *rule.Violation) (fingerprint string, aliases []string) {
	if !violation.OfDirectory {
		return baseline.Fingerprint(Section, code, file.Path, violation.Subject), nil
	}

	for _, sibling := range in.Siblings(file) {
		if sibling.Role != source.RoleGenerated {
			aliases = append(aliases, baseline.Fingerprint(Section, code, sibling.Path, violation.Subject))
		}
	}

	// The slash at the end keeps it apart from the path of any file.
	return baseline.Fingerprint(Section, code, file.Dir+"/", violation.Subject), aliases
}
