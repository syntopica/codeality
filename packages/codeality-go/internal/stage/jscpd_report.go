package stage

// jscpdFile is one side of a clone in jscpd's report.
type jscpdFile struct {
	Name     string `json:"name"`
	StartLoc struct {
		Line   int `json:"line"`
		Column int `json:"column"`
	} `json:"startLoc"`
}

// jscpdReport is the part of jscpd's JSON report the stage reads. Its own
// "isNew" is ignored: new versus known comes only from the baseline.
type jscpdReport struct {
	Duplicates []struct {
		Lines      int       `json:"lines"`
		Fragment   string    `json:"fragment"`
		FirstFile  jscpdFile `json:"firstFile"`
		SecondFile jscpdFile `json:"secondFile"`
	} `json:"duplicates"`
	Statistics struct {
		Total struct {
			Percentage float64 `json:"percentage"`
			// Sources counts the files jscpd compared.
			Sources int `json:"sources"`
		} `json:"total"`
	} `json:"statistics"`
}
