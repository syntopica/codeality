package rule

import (
	"go/token"

	"github.com/syntopica/codeality/packages/codeality-go/internal/source"
)

// atDirectory builds a violation about the directory of file, positioned at
// pos in file because a finding has to point somewhere.
func atDirectory(file *source.File, pos token.Pos, subject, message string) Violation {
	violation := at(file, pos, subject, message)
	violation.OfDirectory = true

	return violation
}
