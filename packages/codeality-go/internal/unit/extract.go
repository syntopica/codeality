package unit

import (
	"go/ast"
	"go/token"

	"github.com/syntopica/codeality/packages/codeality-go/internal/syntax"
)

// Extract lists the units of file. Methods, constructors and typed values
// are folded into the type they belong to when it is declared in the file.
func Extract(file *ast.File) Extraction {
	names := newScope(file)

	var found Extraction

	for _, decl := range file.Decls {
		switch typed := decl.(type) {
		case *ast.FuncDecl:
			addFunction(&found, typed, names)
		case *ast.GenDecl:
			addGeneral(&found, typed, names)
		}
	}

	return found
}

func addFunction(found *Extraction, fn *ast.FuncDecl, names scope) {
	if fn.Recv != nil {
		if receiver := syntax.ReceiverName(fn); !names.types[receiver] {
			found.Orphans = append(found.Orphans, Orphan{Receiver: receiver, Method: fn.Name.Name, Pos: fn.Pos()})
		}

		return
	}

	if results := fn.Type.Results; results != nil && len(results.List) > 0 {
		if names.types[syntax.TypeName(results.List[0].Type)] {
			return
		}
	}

	found.Units = append(found.Units, Unit{Names: []string{fn.Name.Name}, Kind: KindFunction, Pos: fn.Pos()})
}

func addGeneral(found *Extraction, gen *ast.GenDecl, names scope) {
	if gen.Tok == token.TYPE {
		for _, spec := range gen.Specs {
			if typeSpec, ok := spec.(*ast.TypeSpec); ok {
				name := typeSpec.Name
				found.Units = append(found.Units, Unit{Names: []string{name.Name}, Kind: KindType, Pos: name.Pos()})
			}
		}

		return
	}

	if gen.Tok != token.CONST && gen.Tok != token.VAR {
		return
	}

	if free := freeValueNames(gen, names); len(free) > 0 {
		found.Units = append(found.Units, Unit{Names: free, Kind: KindValue, Pos: gen.Pos()})
	}
}

// freeValueNames returns the names of a const or var declaration that do not
// belong to a type of the file. It is empty when every value is typed as one
// of those types or is the blank identifier.
func freeValueNames(gen *ast.GenDecl, names scope) []string {
	var free []string

	owned := true
	inherited := ""

	for _, spec := range gen.Specs {
		value, ok := spec.(*ast.ValueSpec)
		if !ok {
			continue
		}

		declared := valueType(value, inherited, names)
		inherited = declared

		for _, name := range value.Names {
			if name.Name == "_" {
				continue
			}

			free = append(free, name.Name)
			owned = owned && names.types[declared]
		}
	}

	if owned {
		return nil
	}

	return free
}
