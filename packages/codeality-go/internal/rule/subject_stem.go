package rule

import (
	"slices"
	"strings"

	"github.com/syntopica/codeality/packages/codeality-go/internal/naming"
	"github.com/syntopica/codeality/packages/codeality-go/internal/source"
	"github.com/syntopica/codeality/packages/codeality-go/internal/unit"
)

// subjectStem returns the part of the file stem that names its unit. A file
// with a //go:build line is often one variant of a unit, and its suffix says
// which: "acquire_other" is "acquire" when the file declares Acquire. Without
// that line the suffix has no such meaning and stays.
func subjectStem(in *Input, file *source.File) string {
	stem := naming.UnitStem(file.Stem)
	if file.Constraint == nil {
		return stem
	}

	for subject := stem; subject != ""; {
		if declares(in, file, subject) {
			return subject
		}

		cut := max(strings.LastIndex(subject, "_"), 0)
		subject = subject[:cut]
	}

	return stem
}

// declares reports whether a unit of file has the name that stem spells.
func declares(in *Input, file *source.File, stem string) bool {
	return slices.ContainsFunc(in.Units(file).Units, func(candidate unit.Unit) bool {
		return slices.Contains(candidate.FileStems(), stem)
	})
}
