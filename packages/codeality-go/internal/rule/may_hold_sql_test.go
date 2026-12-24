package rule

import (
	"encoding/json"
	"os"
	"strings"
	"testing"
)

// The words are only a shortcut: whatever the patterns take for SQL has them.
// The sentences are the words of the shared table in another order.
func TestMayHoldSQLMissesNoStatement(t *testing.T) {
	t.Parallel()

	content, err := os.ReadFile("testdata/sql_strings.json")
	if err != nil {
		t.Fatal(err)
	}

	var table struct {
		SQL []string `json:"sql"`
	}

	if err := json.Unmarshal(content, &table); err != nil {
		t.Fatal(err)
	}

	words := strings.Fields(strings.Join(table.SQL, " "))
	statements := 0

	// The minimal standard generator: the same sentences on every run.
	next := 1
	draw := func(limit int) int {
		next = next * 48271 % 2147483647

		return next % limit
	}

	for range 30_000 {
		parts := make([]string, 2+draw(8))
		for index := range parts {
			parts[index] = words[draw(len(words))]
		}

		// The long s is an "s" to a pattern that does not look at case.
		text := strings.ReplaceAll(strings.Join(parts, " "), "se", "\u017fe")
		if !matchesSQL(text) {
			continue
		}

		statements++

		if !mayHoldSQL(text) {
			t.Errorf("left out before the patterns saw it: %q", text)
		}
	}

	if statements < 100 {
		t.Errorf("only %d of the sentences are SQL, too few to say anything", statements)
	}
}

func TestMayHoldSQLLeavesOutOrdinaryStrings(t *testing.T) {
	t.Parallel()

	for _, text := range []string{"", "id", "select an option", "failed to update the job", "remove it with care", strings.Repeat("QUJD", 1000)} {
		if mayHoldSQL(text) {
			t.Errorf("sent to the patterns: %.40q", text)
		}
	}
}
