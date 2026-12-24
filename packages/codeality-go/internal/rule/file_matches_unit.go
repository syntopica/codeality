package rule

import (
	"fmt"
	"slices"
	"strings"

	"github.com/syntopica/codeality/packages/codeality-go/internal/naming"
	"github.com/syntopica/codeality/packages/codeality-go/internal/source"
)

// FileMatchesUnit is BGO002: the file stem is the snake_case of the unit
// the file is about, plus a suffix when a //go:build line makes the file one
// variant of that unit.
func FileMatchesUnit() Rule {
	return Rule{Code: "BGO002", Name: "file-matches-unit", Check: checkFileMatchesUnit}
}

func checkFileMatchesUnit(in *Input, file *source.File) []Violation {
	stem := subjectStem(in, file)

	switch file.Role {
	case source.RoleEntrypoint:
		if stem != mainName {
			return []Violation{at(file, file.Syntax.Package, mainName, "the file that declares func main is main.go")}
		}
	case source.RoleMethodsOnly:
		return methodsFileName(in, file)
	case source.RoleOrdinary:
		return ordinaryFileName(in, file, stem)
	case source.RoleData, source.RoleDoc, source.RoleTest, source.RoleGenerated:
	}

	return nil
}

func ordinaryFileName(in *Input, file *source.File, stem string) []Violation {
	primary, ok := primaryOf(in, file)
	if !ok {
		return nil
	}

	wanted := primary.FileStems()
	if slices.Contains(wanted, stem) {
		return nil
	}

	message := fmt.Sprintf("file declares %s %s; name it %s.go", primary.Kind, primary.Name(), wanted[0])

	return []Violation{at(file, primary.Pos, primary.Name(), message)}
}

// methodsFileName wants the type and a topic. The platform is a topic like any
// other, so the whole stem is read: "lease_linux" holds what a Lease does there.
func methodsFileName(in *Input, file *source.File) []Violation {
	orphans := in.Units(file).Orphans
	if len(orphans) == 0 {
		return nil
	}

	receiver := orphans[0].Receiver

	stems := naming.FileStems(receiver)
	if slices.ContainsFunc(stems, func(typeStem string) bool {
		topic, found := strings.CutPrefix(file.Stem, typeStem+"_")

		return found && topic != ""
	}) {
		return nil
	}

	message := fmt.Sprintf("file holds methods of %s; name it %s_<topic>.go", receiver, stems[0])

	return []Violation{at(file, orphans[0].Pos, receiver, message)}
}
