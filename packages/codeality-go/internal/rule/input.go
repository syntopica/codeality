package rule

import (
	"go/token"

	"github.com/syntopica/codeality/packages/codeality-go/internal/config"
	"github.com/syntopica/codeality/packages/codeality-go/internal/naming"
	"github.com/syntopica/codeality/packages/codeality-go/internal/source"
	"github.com/syntopica/codeality/packages/codeality-go/internal/syntax"
	"github.com/syntopica/codeality/packages/codeality-go/internal/unit"
)

// Input is what every rule sees: the module, its configuration, and the
// facts several rules derive from them, computed once.
type Input struct {
	Module *source.Module
	Config *config.Config

	dirs       map[string][]*source.File
	units      map[string]unit.Extraction
	references map[string]map[string]token.Pos
	users      map[string]map[string][]*source.File
	subjects   map[string]map[string]bool
}

// NewInput prepares the shared facts of module.
func NewInput(module *source.Module, cfg *config.Config) *Input {
	in := &Input{
		Module:     module,
		Config:     cfg,
		dirs:       module.ByDir(),
		units:      make(map[string]unit.Extraction, len(module.Files)),
		references: make(map[string]map[string]token.Pos),
		users:      make(map[string]map[string][]*source.File),
		subjects:   make(map[string]map[string]bool),
	}

	for _, file := range module.Files {
		if file.Syntax != nil {
			in.units[file.Path] = unit.Extract(file.Syntax)
		}
	}

	return in
}

// Units returns what file declares.
func (in *Input) Units(file *source.File) unit.Extraction {
	return in.units[file.Path]
}

// Siblings returns every file in the directory of file, itself included,
// in path order.
func (in *Input) Siblings(file *source.File) []*source.File {
	return in.dirs[file.Dir]
}

// LeadsDirectory reports whether file is the first of its directory that is
// not generated, which is where a violation about the directory itself is
// reported, once. No rule runs on a generated file, so one never leads.
func (in *Input) LeadsDirectory(file *source.File) bool {
	for _, sibling := range in.dirs[file.Dir] {
		if sibling.Role != source.RoleGenerated {
			return sibling == file
		}
	}

	return false
}

// References returns the package-level names file may refer to.
func (in *Input) References(file *source.File) map[string]token.Pos {
	if file.Syntax == nil || file.ParseErr != nil {
		return nil
	}

	found, cached := in.references[file.Path]
	if !cached {
		found = syntax.References(file.Syntax)
		in.references[file.Path] = found
	}

	return found
}

// Users returns the files of the package of file that may refer to its
// package-level name, in path order and without the tests. It stops at two: one
// of them is not file.
func (in *Input) Users(file *source.File, name string) []*source.File {
	key := file.Dir + " " + file.PackageName()

	users, cached := in.users[key]
	if !cached {
		users = make(map[string][]*source.File)

		for _, sibling := range in.Siblings(file) {
			if sibling.Role == source.RoleTest || sibling.PackageName() != file.PackageName() {
				continue
			}

			for used := range in.References(sibling) {
				if len(users[used]) < 2 {
					users[used] = append(users[used], sibling)
				}
			}
		}

		in.users[key] = users
	}

	return users[name]
}

// HasSubject reports whether a file beside file, other than a test, is about
// the unit that stem names.
func (in *Input) HasSubject(file *source.File, stem string) bool {
	subjects, cached := in.subjects[file.Dir]
	if !cached {
		subjects = make(map[string]bool)

		for _, sibling := range in.Siblings(file) {
			if sibling.Role != source.RoleTest {
				subjects[naming.UnitStem(sibling.Stem)] = true
				subjects[subjectStem(in, sibling)] = true
			}
		}

		in.subjects[file.Dir] = subjects
	}

	return subjects[stem]
}
