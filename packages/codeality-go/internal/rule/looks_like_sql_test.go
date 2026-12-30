package rule

import (
	"encoding/json"
	"os"
	"strings"
	"testing"
	"time"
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

func TestLooksLikeSQLReadsALongStringQuickly(t *testing.T) {
	t.Parallel()

	units := []string{
		"var a={b:function(c){return d.from(c).select(e)}};select x from y where;",
		"select ", "SELECT ", "UPDATE a ", "; select a from b join c ",
		"; insert into a ( ", "; select [a ", "; select a, ", "=( select ", "/* ",
	}

	for _, unit := range units {
		text := strings.Repeat(unit, 200_000/len(unit)+1)[:200_000]
		started := time.Now()
		looksLikeSQL(text)

		// The margin over an idle machine is for a loaded CI runner.
		if took := time.Since(started); took > 5*time.Second {
			t.Errorf("%q repeated took %s", unit, took)
		}
	}
}
