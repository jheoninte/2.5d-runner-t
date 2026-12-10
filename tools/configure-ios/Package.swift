// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "configure-ios",
    platforms: [.macOS(.v13)],
    dependencies: [
        .package(url: "https://github.com/tuist/XcodeProj.git", .upToNextMajor(from: "8.27.7")),
    ],
    targets: [
        .executableTarget(
            name: "configure-ios",
            dependencies: ["XcodeProj"],
            path: "Sources"
        )
    ]
)
