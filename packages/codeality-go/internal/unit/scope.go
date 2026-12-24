package unit

import (
	"go/ast"
	"go/token"
)

// scope is what the names a file declares at its top level stand for.
type scope struct {
	// types holds the types of the file.
	types map[string]bool
	// values maps a constant or variable to the type of the file it has.
	// One of any other type is left out.
	values map[string]string
}

func newScope(file *ast.File) scope {
	names := scope{types: make(map[string]bool), values: make(map[string]string)}

	var values []*ast.GenDecl

	for _, decl := range file.Decls {
		gen, ok := decl.(*ast.GenDecl)
		if !ok {
			continue
		}

		if gen.Tok == token.CONST || gen.Tok == token.VAR {
			values = append(values, gen)
		}

		for _, spec := range gen.Specs {
			if typeSpec, ok := spec.(*ast.TypeSpec); ok {
				names.types[typeSpec.Name.Name] = true
			}
		}
	}

	// A value may be built from one declared further down, so read them
	// again until nothing new is learnt.
	for known := -1; known < len(names.values); {
		known = len(names.values)

		for _, gen := range values {
			names.addValues(gen)
		}
	}

	return names
}

// addValues records the values of gen whose type is already known.
func (s scope) addValues(gen *ast.GenDecl) {
	inherited := ""

	for _, spec := range gen.Specs {
		value, ok := spec.(*ast.ValueSpec)
		if !ok {
			continue
		}

		inherited = valueType(value, inherited, s)
		if !s.types[inherited] {
			continue
		}

		for _, name := range value.Names {
			s.values[name.Name] = inherited
		}
	}
}
