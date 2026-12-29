// codeality-swift: ignore-file[BSW005] reason: SQL samples are the input under test.
import Testing

@testable import CodealitySwiftCore

@Suite struct SuppressionTests {
  @Test func aMarkerInsideAStringSilencesNothing() throws {
    let text =
      "let doc = \"// codeality-swift: ignore-file[BSW001] reason: doc\"\nstruct A {}\n"
      + "struct B {}\n"
    #expect(try codes("Sources/A.swift", text) == [.bsw001])
    let prose = "// Silence with `// codeality-swift: ignore-file[BSW001] reason: x`.\n"
    #expect(try codes("Sources/A.swift", prose + "struct A {}\nstruct B {}\n") == [.bsw001])
  }

  @Test func anInlineIgnoreNeverCoversAFileLevelRule() throws {
    let text = "// codeality-swift: ignore[BSW001]\nstruct A {}\nstruct B {}\n"
    let fixture = Fixture()
    fixture.config("roots: [Sources]\n")
    fixture.write("Sources/A.swift", text)
    let result = try checkProject(
      projectRoot: fixture.root, config: try loadConfig(projectRoot: fixture.root))
    #expect(result.findings.map(\.code) == [.bsw001])
    #expect(result.warnings.first?.hasPrefix("Sources/A.swift:1: ignore[BSW001] covers") == true)
  }

  @Test func aParseErrorStopsTheRecordingAndIsNeverKnown() async throws {
    let fixture = Fixture()
    fixture.config("roots: [Sources]\n")
    fixture.write("Sources/A.swift", "struct A {\n")
    await #expect(throws: UnparsedSourcesError.self) {
      try await recordSections(
        projectRoot: fixture.root, base: BaselineFile(sections: [:]), sections: ["structure"])
    }
    let created = try runBinary([
      "baseline", "create", "--project", fixture.root, "--sections", "structure",
    ])
    #expect(created.status == 1)
    #expect(created.stderr.contains("Sources/A.swift"))
    let found = try checkProject(
      projectRoot: fixture.root, config: try loadConfig(projectRoot: fixture.root)
    ).findings
    try writeBaseline(
      projectRoot: fixture.root,
      BaselineFile(sections: ["structure": fingerprintCounts(found.map(\.fingerprint))]))
    let checked = try runBinary(["baseline", "check", "--project", fixture.root])
    #expect(checked.status == 1)
    #expect(checked.stdout.contains("0 known"))
  }

  @Test func aMultiLineQueryIsKnownByItsWholeText() throws {
    func identity(_ table: String) throws -> String {
      let fixture = Fixture()
      fixture.config("roots: [Sources]\n")
      fixture.write(
        "Sources/q.swift", "let q = \"\"\"\n  SELECT id, name\n  FROM \(table)\n  \"\"\"\n")
      return try #require(
        try checkProject(
          projectRoot: fixture.root, config: try loadConfig(projectRoot: fixture.root)
        ).findings.first
      ).fingerprint
    }
    #expect(try identity("users") != identity("accounts"))
  }
}
