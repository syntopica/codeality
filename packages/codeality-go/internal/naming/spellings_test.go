package naming_test

import (
	"slices"
	"testing"

	"github.com/syntopica/codeality/packages/codeality-go/internal/naming"
)

func TestSpellings(t *testing.T) {
	t.Parallel()

	cases := map[string]string{
		"Lease":           "lease",
		"CompleteAttempt": "complete_attempt",
		"HTTPServer":      "http_server",
		"JobID":           "job_id",
		"JobIDs":          "job_ids",
		"IDsByQueue":      "ids_by_queue",
		"parseURL":        "parse_url",
		"V2Client":        "v2_client",
		"sha256Sum":       "sha256_sum",
		"main":            "main",
		"already_snake":   "already_snake",
		"X":               "x",
		"IPv4Range":       "ipv4_range",
		"ParseIPv6":       "parse_ipv6",
		"IPv4OrIPv6":      "ipv4_or_ipv6",
		"UUIDv7":          "uuidv7",
		"HTTPValue":       "http_value",
		"IsATest":         "is_a_test",
		"PlanBTask":       "plan_b_task",
		"PlanBv2":         "plan_bv2",
		"OAuth":           "oauth",
		"OAuth2Client":    "oauth2_client",
		"UserOAuthFlow":   "user_oauth_flow",
		"IOAuth":          "io_auth",
		"OAuthor":         "o_author",
		"NoAuth":          "no_auth",
	}

	for name, want := range cases {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			if got := naming.Spellings(name)[0]; got != want {
				t.Errorf("Spellings(%q) starts with %q, want %q", name, got, want)
			}
		})
	}
}

func TestSpellingsKeepsTheOneOfEarlierVersions(t *testing.T) {
	t.Parallel()

	for name, want := range map[string][]string{
		"IPv4Range":    {"ipv4_range", "i_pv4_range"},
		"UUIDv7":       {"uuidv7", "uui_dv7"},
		"OAuth2Client": {"oauth2_client", "o_auth2_client"},
		"HTTPServer":   {"http_server"},
	} {
		if got := naming.Spellings(name); !slices.Equal(got, want) {
			t.Errorf("Spellings(%q) = %q, want %q", name, got, want)
		}
	}
}
