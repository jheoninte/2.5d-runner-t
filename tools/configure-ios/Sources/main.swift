import Foundation
import XcodeProj
import PathKit
let path = Path(CommandLine.arguments[1])
let project = try XcodeProj(path: path)
for target in project.pbxproj.nativeTargets {
    for config in target.buildConfigurationList?.buildConfigurations ?? [] {
        config.buildSettings["DEVELOPMENT_TEAM"] = "79978S7426"
        config.buildSettings["CURRENT_PROJECT_VERSION"] = "2026121001"
        config.buildSettings["TARGETED_DEVICE_FAMILY"] = "1"
    }
}
try project.write(path:path)
