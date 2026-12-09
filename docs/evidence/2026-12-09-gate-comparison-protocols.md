# Three measurements for structural gates

These protocols define the comparisons before collecting results. For every run,
retain the input commit and lockfile, tool versions, configuration, commands,
exit codes and raw findings. Publish aggregate results only after checking that
each comparison used the same inputs.

## Does the full structural gate add value over a smaller gate?

Use the original ccmanager checkout at
`46fe720edfec98d9ab84bf8a326c35b45913fb2b` and the same frozen sequence of
maintenance tasks for both arms. Enable file and function size limits,
complexity limits and module-boundary checks in both arms. Add the remaining
structural rules only in the full arm. Record both resolved configurations
before generating a patch. Ratchet each arm against its own starting violations.
Run the same hidden tests, existing suite and type check after each task.
Preserve failed attempts and stop an arm if its tests no longer pass.

Pair runs by task sequence and starting tree. At each step record elapsed time,
cost, files touched, largest source file and new violations, scoring both arms
with the _same_ full rule set afterward. Report failed tasks and incomplete
sequences separately. Publish paired differences across independent runs; twenty
successive changes to one tree are one sequence.

## What does first-time adoption require?

Pin one minimal, passing, previously unconfigured consumer for each supported
scaffold under test. Include a second copy with an existing user-owned lint
setting and script. Record the original checks, their exit codes and the hashes
of user configuration. Run the documented installer on a clean copy, capture its
diff, install dependencies with the consumer's package manager, and run every
gate the installer tells the user to run. Repeat the installer on the resulting
tree.

For each fixture report time to the first passing gate, failed commands and
exact manual interventions. Count modifying existing user settings, losing
existing scripts, and a nonempty second installer diff separately. A failed gate
caused by a fixture's source still counts toward time to adoption. Keep
installation failures separate from rule findings. This measures the pinned
fixtures; report stack and versions next to the result.

## How often does a reported finding need a correction?

Freeze the repository list, commits, enabled rules and exclusions before running
the tools in report-only mode. Save every finding with its rule, location and
enough context to judge the published contract. Deduplicate identical findings
across repeated runs of the same input. For each rule review all findings up to
100; above that, select 100 with a recorded random seed. Include clean and noisy
repositories in the sampling frame.

Two reviewers independently label each sampled finding correct, false positive
or insufficient evidence against the versioned rule description. Resolve
disagreements against the source or rendered screen and retain both initial
labels. Report counts for all three labels, reviewed and total findings,
affected repositories and the sample fraction per rule. Estimate the share of
incorrect reports among adjudicated findings with an interval and show bounds
treating all unresolved findings first as correct and then as incorrect.
False-positive rates among all clean locations and missed defects require a
separate sample of unflagged locations.
