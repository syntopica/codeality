package source_test

import (
	"errors"
	"testing"
	"testing/fstest"

	"github.com/syntopica/codeality/packages/codeality-go/internal/source"
)

func TestModulePath(t *testing.T) {
	t.Parallel()

	for content, want := range map[string]string{
		"module example.com/m\n":                                    "example.com/m",
		"module example.com/m // Deprecated: use n.\n":              "example.com/m",
		"module example.com/m//x\n":                                 "example.com/m",
		"// Deprecated: use n.\r\nmodule example.com/m\r\n":         "example.com/m",
		"// module example.com/old\n\nmodule example.com/m\n":       "example.com/m",
		"module \"example.com/m\" // quoted\n":                      "example.com/m",
		"module `example.com/m`\n":                                  "example.com/m",
		"module (\n\t// The path.\n\n\texample.com/m // m\n)\n":     "example.com/m",
		"module(\n\t\"example.com/m\"\n)\n":                         "example.com/m",
		"go 1.26\n\nrequire example.com/x v1.0.0\n\nmodule m.dev\n": "m.dev",
		"module // example.com/m\n":                                 "",
		"module (\n)\n":                                             "",
		"module \"\"\n":                                             "",
		"modules example.com/m\n":                                   "",
		"module a b\n":                                              "",
		"":                                                          "",
	} {
		got, err := source.ModulePath(fstest.MapFS{"go.mod": {Data: []byte(content)}})
		if got != want || errors.Is(err, source.ErrNoModule) != (want == "") {
			t.Errorf("ModulePath of %q = %q, %v; want %q", content, got, err, want)
		}
	}
}
