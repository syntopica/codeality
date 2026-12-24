package rule

import (
	"bytes"
	"fmt"
	"go/scanner"
	"go/token"
	"strings"

	"github.com/syntopica/codeality/packages/codeality-go/internal/source"
)

// MaxFileLines is BGO004: a cap on the lines of a file that hold code.
// Blank lines and comments are free, so the cap never argues against
// documentation.
func MaxFileLines() Rule {
	return Rule{Code: "BGO004", Name: "max-file-lines", Check: checkMaxFileLines}
}

func checkMaxFileLines(in *Input, file *source.File) []Violation {
	limit := in.Config.Limits.MaxFileLines
	if file.Role == source.RoleTest {
		limit = in.Config.Limits.TestMaxFileLines
	}

	// Most files are short enough whatever is on their lines.
	if bytes.Count(file.Src, []byte("\n")) < limit {
		return nil
	}

	lines := codeLines(file.Src)
	if lines <= limit {
		return nil
	}

	message := fmt.Sprintf("file has %d lines of code; the limit is %d", lines, limit)

	return []Violation{{Line: 1, Column: 1, Message: message}}
}

// codeLines counts the lines of src that carry at least one token.
func codeLines(src []byte) int {
	file := token.NewFileSet().AddFile("", -1, len(src))

	var lexer scanner.Scanner

	lexer.Init(file, src, nil, 0)

	// The tokens come in order, so a line counts once when it is past the last.
	occupied, last := 0, 0

	for {
		pos, tok, literal := lexer.Scan()
		if tok == token.EOF {
			return occupied
		}

		if tok == token.SEMICOLON && literal == "\n" {
			continue
		}

		first := file.PositionFor(pos, false).Line
		end := first + strings.Count(literal, "\n")
		occupied += max(0, end-max(first-1, last))
		last = max(last, end)
	}
}
