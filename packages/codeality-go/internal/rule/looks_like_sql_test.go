package rule

import (
	"encoding/json"
	"os"
	"testing"
)

// The table is the one every codeality tool is tested with.
func TestLooksLikeSQL(t *testing.T) {
	t.Parallel()

	content, err := os.ReadFile("testdata/sql_strings.json")
	if err != nil {
		t.Fatal(err)
	}

	var table struct {
		SQL   []string `json:"sql"`
		Prose []string `json:"prose"`
	}

	if err := json.Unmarshal(content, &table); err != nil {
		t.Fatal(err)
	}

	if len(table.SQL) == 0 || len(table.Prose) == 0 {
		t.Fatal("sql_strings.json holds no strings")
	}

	for _, text := range table.SQL {
		if !looksLikeSQL(text) {
			t.Errorf("not recognised as SQL: %q", text)
		}
	}

	for _, text := range table.Prose {
		if looksLikeSQL(text) {
			t.Errorf("prose reported as SQL: %q", text)
		}
	}
}
