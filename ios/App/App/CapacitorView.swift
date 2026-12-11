import SwiftUI
import UIKit
import Capacitor
import FirebaseAnalytics
import GameKit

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

@objc(TrapZeroDisplayPlugin)
final class TrapZeroDisplayPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "TrapZeroDisplayPlugin"
    let jsName = "TrapZeroDisplay"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setGameplayActive", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getThermalPressure", returnType: CAPPluginReturnPromise),
    ]
    private var observers: [NSObjectProtocol] = []

    private var thermalPressure: [String: Bool] {
        let state = ProcessInfo.processInfo.thermalState
        return ["limited": state == .serious || state == .critical]
    }

    override func load() {
        let notifications = NotificationCenter.default
        observers.append(notifications.addObserver(forName: UIApplication.willResignActiveNotification, object: nil, queue: .main) { _ in
            DispatchQueue.main.async { UIApplication.shared.isIdleTimerDisabled = false }
        })
        observers.append(notifications.addObserver(forName: ProcessInfo.thermalStateDidChangeNotification, object: nil, queue: .main) { [weak self] _ in
            guard let self else { return }
            self.notifyListeners("thermalPressureChanged", data: self.thermalPressure)
        })
    }

    deinit {
        for observer in observers { NotificationCenter.default.removeObserver(observer) }
    }

    @objc func setGameplayActive(_ call: CAPPluginCall) {
        let playing = call.getBool("active") ?? false
        DispatchQueue.main.async {
            let app = UIApplication.shared
            app.isIdleTimerDisabled = playing && app.applicationState == .active
            call.resolve()
        }
    }

    @objc func getThermalPressure(_ call: CAPPluginCall) {
        call.resolve(thermalPressure)
    }
}

@objc(TrapZeroGameCenterPlugin)
final class TrapZeroGameCenterPlugin: CAPPlugin, CAPBridgedPlugin, GKGameCenterControllerDelegate {
    let identifier = "TrapZeroGameCenterPlugin"
    let jsName = "TrapZeroGameCenter"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "open", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "report", returnType: CAPPluginReturnPromise),
    ]
    private var opening: CAPPluginCall?

    @objc func open(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.opening == nil else {
                call.resolve(["opened": false])
                return
            }
            self.opening = call
            let player = GKLocalPlayer.local
            if player.isAuthenticated {
                self.showAchievements()
                return
            }
            player.authenticateHandler = { [weak self] controller, _ in
                DispatchQueue.main.async {
                    guard let self, self.opening != nil else { return }
                    if let controller, let presenter = self.presenter {
                        if presenter !== controller { presenter.present(controller, animated: true) }
                    } else if player.isAuthenticated {
                        self.showAchievements()
                    } else {
                        self.finishOpening(false)
                    }
                }
            }
        }
    }

    private var presenter: UIViewController? {
        guard var controller = bridge?.viewController, controller.viewIfLoaded?.window != nil else { return nil }
        while let presented = controller.presentedViewController, !presented.isBeingDismissed {
            controller = presented
        }
        return controller
    }

    private func showAchievements() {
        guard let presenter else {
            finishOpening(false)
            return
        }
        let dashboard = GKGameCenterViewController(state: .achievements)
        dashboard.gameCenterDelegate = self
        presenter.present(dashboard, animated: true)
        finishOpening(true)
    }

    private func finishOpening(_ opened: Bool) {
        opening?.resolve(["opened": opened])
        opening = nil
    }

    func gameCenterViewControllerDidFinish(_ gameCenterViewController: GKGameCenterViewController) {
        gameCenterViewController.dismiss(animated: true)
    }

    @objc func report(_ call: CAPPluginCall) {
        let allowed: Set<String> = [
            "clear_5", "clear_50", "clear_100", "clear_150", "clean_25", "clean_150",
            "spring_escape", "key_escape", "gravity_escape", "portal_escape", "catch_exit", "see_through_exit",
        ]
        let ids = Set(call.getArray("ids", String.self) ?? []).intersection(allowed)
        DispatchQueue.main.async {
            let player = GKLocalPlayer.local
            guard player.isAuthenticated else {
                call.reject("Game Center is unavailable")
                return
            }
            let playerID = player.gamePlayerID
            GKAchievement.loadAchievements { existing, error in
                DispatchQueue.main.async {
                    if let error {
                        call.reject(error.localizedDescription)
                        return
                    }
                    guard player.isAuthenticated, player.gamePlayerID == playerID else {
                        call.reject("Game Center account changed")
                        return
                    }
                    let completed = Set((existing ?? []).filter { $0.isCompleted }.map { $0.identifier })
                    let updates = ids.subtracting(completed).map { id in
                        let achievement = GKAchievement(identifier: id, player: player)
                        achievement.percentComplete = 100
                        achievement.showsCompletionBanner = true
                        return achievement
                    }
                    guard !updates.isEmpty else {
                        call.resolve()
                        return
                    }
                    GKAchievement.report(updates) { error in
                        if let error { call.reject(error.localizedDescription) }
                        else { call.resolve() }
                    }
                }
            }
        }
    }
}

final class GameViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(TrapZeroAnalyticsPlugin())
        bridge?.registerPluginInstance(TrapZeroDisplayPlugin())
        bridge?.registerPluginInstance(TrapZeroGameCenterPlugin())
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
