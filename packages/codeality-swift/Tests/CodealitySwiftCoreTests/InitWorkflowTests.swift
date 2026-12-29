import Foundation
import Testing
import Yams

@testable import CodealitySwiftCore

/// Editing a `codeality.yml` that init did not write.
@Suite struct InitWorkflowTests {
  let path = ".github/workflows/codeality.yml"

  func plan(_ fixture: Fixture) throws -> [PlannedFile] {
    try planInit(
      projectRoot: fixture.root, ci: true, roots: ["Sources"], testRoots: [], entrypoints: [])
  }

  func workflow(_ plan: [PlannedFile]) throws -> PlannedFile {
    try #require(plan.first { $0.path.hasSuffix(path) })
  }

  func bytes(_ fixture: Fixture, _ file: String) -> Data? {
    FileManager.default.contents(atPath: fixture.root + "/" + file)
  }

  @Test(arguments: [
    "on: push\r\njobs:\r\n  build:\r\n    runs-on: ubuntu-latest\r\n",
    "on: push\r\njobs:\r\n  build:\r\n    runs-on: ubuntu-latest",
    "on: push\njobs:\n    build:\n        runs-on: ubuntu-latest\n\nenv:\n    A: 1\n",
  ])
  func theJobFollowsTheIndentationAndTheLineEnds(_ existing: String) throws {
    let fixture = Fixture()
    fixture.write(path, existing)
    _ = try applyInit([try workflow(try plan(fixture))], force: false)
    let merged = String(decoding: bytes(fixture, path) ?? Data(), as: UTF8.self)
    let kept = existing.components(separatedBy: "\n\nenv:")[0]
    #expect(merged.utf8.starts(with: kept.utf8))
    if existing.contains("\r\n") {
      #expect(!merged.replacingOccurrences(of: "\r\n", with: "").contains("\n"))
    }
    if existing.contains("env:") { #expect(merged.hasSuffix("\n\nenv:\n    A: 1\n")) }
    let jobs = try #require(try Yams.compose(yaml: merged)?["jobs"]?.mapping)
    #expect(jobs.map { $0.key.string } == ["build", "swift"])
    #expect(try workflow(try plan(fixture)).disposition == .unchanged)
  }

  @Test(arguments: [
    "on: push\n",
    "on:\n  workflow_call:\n",
    "jobs: {a: {runs-on: x}}\n",
    "jobs: [\n",
    "jobs:\n  a:\n    name: a\n  a:\n    name: b\n",
  ])
  func aWorkflowThatCannotBeEditedIsAConflictAndStays(_ existing: String) throws {
    let fixture = Fixture()
    fixture.write(path, existing)
    let planned = try workflow(try plan(fixture))
    #expect(planned.disposition == .conflict)
    #expect(planned.content == nil)
    _ = try applyInit([planned], force: true)
    #expect(bytes(fixture, path) == Data(existing.utf8))
  }

  @Test func aFileThatIsNotUtf8IsNeverReplacedWithoutForce() throws {
    let fixture = Fixture()
    let latin1 = Data("# caf".utf8) + Data([0xE9]) + Data("\njobs:\n  a:\n    name: a\n".utf8)
    for file in [path, ".swiftlint.yml"] {
      fixture.write(file, "")
      try latin1.write(to: URL(fileURLWithPath: fixture.root + "/" + file))
    }
    let planned = try plan(fixture)
    _ = try applyInit(planned, force: false)
    #expect(bytes(fixture, path) == latin1)
    #expect(bytes(fixture, ".swiftlint.yml") == latin1)
    #expect(try workflow(planned).disposition == .conflict)
    #expect(planned.first { $0.path.hasSuffix(".swiftlint.yml") }?.disposition == .conflict)
  }
}

/// Forcing replaces the job of the project, whatever else has a key of its
/// name and however its own key is written.
@Suite struct ForceJobTests {
  static let header = "name: codeality\non:\n  workflow_call:\njobs:\n"
  static let matrix =
    "  build:\n    strategy:\n      matrix:\n        swift: ['6']\n    outputs:\n      swift: x\n"
    + "    runs-on: ubuntu-latest\n    steps:\n      - run: swift build\n"
  static let body =
    "    runs-on: ubuntu-latest\n# Not indented, and still inside the job.\n    steps:\n"
    + "      - run: |\n          swift:\n\n          true\n"
  static let next = "\n  # About the next job.\n  dart:\n    name: d\n    steps:\n      - run: x\n"
  static let tail = "\nenv:\n  swift: 1\n"

  static let cases: [(String, String)] = [
    (header + matrix + "  swift:\n" + body, header + matrix + "{job}"),
    (header + matrix + "  swift: # pinned by us\n" + body, header + matrix + "{job}"),
    (header + "  'swift':\n" + body + next, header + next + "{job}"),
    (header + "  swift :\n" + body + next + tail, header + next + "{job}" + tail),
    (
      "jobs:\r\n    swift:\r\n        name: a\r\n    # About b.\r\n    b:\r\n        name: b\r\n",
      "jobs:\r\n    # About b.\r\n    b:\r\n        name: b\r\n{job}"
    ),
  ]

  @Test(arguments: cases)
  func forceReplacesOnlyItsJob(_ existing: String, _ want: String) throws {
    var job = renderSwiftJob(jobId: "swift", workingDirectory: ".")
    if existing.contains("\r\n") {
      job = reindent(job, 4).replacingOccurrences(of: "\n", with: "\r\n")
    }
    let suite = InitWorkflowTests()
    let fixture = Fixture()
    fixture.write(suite.path, existing)
    let planned = try suite.workflow(try suite.plan(fixture))
    #expect(planned.disposition == .conflict)
    _ = try applyInit([planned], force: true)
    #expect(
      suite.bytes(fixture, suite.path)
        == Data(want.replacingOccurrences(of: "{job}", with: job).utf8))
  }
}
