import SwiftUI
import Capacitor
import FirebaseAnalytics

@objc(TrapZeroAnalyticsPlugin)
final class TrapZeroAnalyticsPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "TrapZeroAnalyticsPlugin"
    let jsName = "TrapZeroAnalytics"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "logEvent", returnType: CAPPluginReturnPromise)]

    @objc func logEvent(_ call: CAPPluginCall) {
        guard let name = call.getString("name"), ["level_start", "level_end", "screen_view"].contains(name) else {
            call.reject("Unsupported event")
            return
        }
        let allowed = Set(["level_name", "level", "success", "duration_seconds", "deaths", "end_reason", "screen_name", "screen_class"])
        var parameters: [String: Any] = [:]
        for (key, value) in call.getObject("parameters") ?? [:] where allowed.contains(key) {
            if let number = value as? NSNumber, number.doubleValue.isFinite {
                parameters[key] = number
            } else if let text = value as? String, text.count <= 40 {
                parameters[key] = text
            }
        }
        // https://firebase.google.com/docs/analytics/events?platform=ios
        Analytics.logEvent(name, parameters: parameters)
        call.resolve()
    }
}

final class GameViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(TrapZeroAnalyticsPlugin())
    }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }
    override var prefersStatusBarHidden: Bool { true }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        GameViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
