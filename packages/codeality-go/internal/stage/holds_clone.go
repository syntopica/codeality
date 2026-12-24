package stage

import (
	"go/scanner"
	"go/token"

	"github.com/syntopica/codeality/packages/codeality-go/internal/source"
)

// jscpdMinLines is the shortest clone, in lines, jscpd reports by default.
const jscpdMinLines = 5

// holdsClone reports whether file is long enough to hold a clone of
// minTokens tokens. jscpd leaves a shorter file out of its count. It also
// counts comments; leaving them out here only errs towards "too short".
func holdsClone(file *source.File, minTokens int) bool {
	files := token.NewFileSet()

	var scan scanner.Scanner

	scan.Init(files.AddFile(file.Path, files.Base(), len(file.Src)), file.Src, nil, 0)

	tokens, lines := 0, make(map[int]bool)

	for {
		pos, tok, literal := scan.Scan()
		if tok == token.EOF {
			return tokens >= minTokens && len(lines) >= jscpdMinLines
		}

		// The semicolon the scanner adds at the end of a line is not text.
		if tok == token.SEMICOLON && literal == "\n" {
			continue
		}

		tokens++
		lines[files.Position(pos).Line] = true
	}
}
