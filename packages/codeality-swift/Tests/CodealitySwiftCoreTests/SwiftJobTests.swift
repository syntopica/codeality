import Testing

@testable import CodealitySwiftCore

@Suite struct SwiftJobTests {
  @Test func theJobInstallsTheReleaseOfThisVersionWithoutBuilding() {
    let job = renderSwiftJob(jobId: "swift", workingDirectory: ".")
    #expect(job.contains("/releases/download/codeality-swift-v\(packageVersion)/$file"))
    #expect(job.contains("sha256sum --check"))
    #expect(!job.contains("swift build"))
  }

  @Test func theJobVerifiesTheAttestationBeforeItUnpacksTheBinary() throws {
    let job = renderSwiftJob(jobId: "swift", workingDirectory: ".")
    let verify = try #require(job.range(of: "attestation verify \"$file\""))
    let unpack = try #require(job.range(of: "tar -xzf \"$file\""))
    #expect(verify.upperBound < unpack.lowerBound)
    let signer = "syntopica/codeality/.github/workflows/publish-swift.yml"
    #expect(job.contains("--signer-workflow \(signer)"))
    #expect(job.contains("--source-ref \"refs/tags/codeality-swift-v\(packageVersion)\""))
    #expect(job.contains("|| { echo \"::error::"))
    #expect(job.contains("GH_TOKEN: ${{ github.token }}"))
  }

  @Test func aPathThatYamlWouldReadOtherwiseIsQuoted() {
    let job = renderSwiftJob(jobId: "swift-x", workingDirectory: "apps/it's #1")
    #expect(job.contains("name: 'codeality-swift (apps/it''s #1)'"))
    #expect(job.contains("working-directory: 'apps/it''s #1'"))
    let plain = renderSwiftJob(jobId: "swift-x", workingDirectory: "apps/ios")
    #expect(plain.contains("name: codeality-swift (apps/ios)\n"))
    #expect(plain.contains("working-directory: apps/ios\n"))
  }
}
