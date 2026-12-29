import Testing

@testable import CodealitySwiftCore

@Suite struct SwiftJobTests {
  @Test func theJobInstallsTheReleaseOfThisVersionWithoutBuilding() {
    let job = renderSwiftJob(jobId: "swift", workingDirectory: ".")
    #expect(job.contains("/releases/download/codeality-swift-v\(packageVersion)/$file"))
    #expect(job.contains("sha256sum --check"))
    #expect(!job.contains("swift build"))
  }
}
