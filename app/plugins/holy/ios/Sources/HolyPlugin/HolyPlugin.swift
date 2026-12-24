import Foundation
import UIKit
import Capacitor
import GoogleMobileAds
import UserMessagingPlatform
import FirebaseCore
import FirebaseAnalytics

/// Optional rewarded ads, consent and play measurement. Mirrors HolyPlugin.java. Everything runs on the main thread.
@objc(HolyPlugin)
public class HolyPlugin: CAPPlugin, CAPBridgedPlugin, FullScreenContentDelegate {
    public let identifier = "HolyPlugin"
    public let jsName = "Holy"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "begin", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startAds", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "adChoices", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showAd", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getState", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setStats", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "log", returnType: CAPPluginReturnPromise)
    ]

    private var asked = false, wanted = false, started = false, loading = false, tried = false, settled = false
    private var ad: RewardedAd?
    private var adAt = Date.distantPast
    private var retry = 15.0
    private var showing: (ad: RewardedAd, call: CAPPluginCall)?
    private var earned = false

    private var statsOn = true
    private var statsAllowed: Bool? // nil until we know whether consent rules apply here
    private var waiting: [(String, [String: Any])] = []
    private var firebase = false

    override public func load() {
        // The file in the repository is a placeholder. Firebase stops the app if it is started with one.
        if let path = Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist"),
           let id = NSDictionary(contentsOfFile: path)?["GOOGLE_APP_ID"] as? String, id.hasPrefix("1:") {
            FirebaseApp.configure()
            firebase = true
        }
    }

    // MARK: consent

    @objc func begin(_ call: CAPPluginCall) {
        let on = call.getBool("stats") ?? true
        DispatchQueue.main.async {
            self.statsOn = on
            ConsentInformation.shared.requestConsentInfoUpdate(with: RequestParameters()) { error in
                DispatchQueue.main.async { self.consentKnown(error) }
            }
        }
        call.resolve()
    }

    private func consentKnown(_ error: Error?) {
        asked = true
        let status = ConsentInformation.shared.consentStatus
        NSLog("HolyNative consent status \(status.rawValue) \(error?.localizedDescription ?? "")")
        statsAllowed = status == .notRequired
        applyStats()
        if wanted { askThenLoad() }
        tell()
    }

    @objc func startAds(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if !self.wanted {
                self.wanted = true
                if self.asked { self.askThenLoad() }
            }
        }
        call.resolve()
    }

    private func askThenLoad() {
        guard let vc = bridge?.viewController else { return }
        Task { @MainActor in
            do { try await ConsentForm.loadAndPresentIfRequired(from: vc) } catch { NSLog("HolyNative consent form: \(error.localizedDescription)") }
            self.startIfAllowed()
        }
    }

    @objc func adChoices(_ call: CAPPluginCall) {
        Task { @MainActor in
            guard let vc = self.bridge?.viewController else { return call.reject("No screen") }
            do {
                try await ConsentForm.presentPrivacyOptionsForm(from: vc)
                self.ad = nil // loaded under the old choice
                self.startIfAllowed()
                call.resolve()
            } catch { call.reject(error.localizedDescription) }
        }
    }

    // MARK: ads

    private func startIfAllowed() {
        settled = true
        guard ConsentInformation.shared.canRequestAds else { return tell() }
        if started { return loadAd() }
        started = true
        MobileAds.shared.requestConfiguration.maxAdContentRating = .parentalGuidance
        MobileAds.shared.start { _ in DispatchQueue.main.async { self.loadAd() } }
        tell()
    }

    private var ready: Bool { ad != nil && Date().timeIntervalSince(adAt) < 55 * 60 } // Google drops a loaded ad after an hour

    private func loadAd() {
        if loading || showing != nil || ready { return }
        loading = true
        ad = nil
        tell()
        let unit = Bundle.main.object(forInfoDictionaryKey: "HolyRewardedId") as? String ?? ""
        RewardedAd.load(with: unit, request: Request()) { ad, error in
            DispatchQueue.main.async {
                self.loading = false
                self.tried = true
                if let ad = ad {
                    ad.fullScreenContentDelegate = self
                    self.ad = ad
                    self.adAt = Date()
                    self.retry = 15
                    NSLog("HolyNative ad ready")
                } else {
                    NSLog("HolyNative ad not available: \(error?.localizedDescription ?? "")")
                    DispatchQueue.main.asyncAfter(deadline: .now() + self.retry) { self.loadAd() }
                    self.retry = min(self.retry * 2, 300)
                }
                self.tell()
            }
        }
    }

    @objc func showAd(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.showing == nil, self.ready, let ad = self.ad, let vc = self.bridge?.viewController else {
                call.resolve(["earned": false, "shown": false])
                if self.started { self.loadAd() }
                return
            }
            self.ad = nil
            self.earned = false
            self.showing = (ad, call)
            ad.present(from: vc) { self.earned = true }
        }
    }

    private func end(_ shown: Bool) {
        guard let s = showing else { return }
        showing = nil
        s.call.resolve(["earned": earned, "shown": shown])
        loadAd()
    }

    public func adDidDismissFullScreenContent(_ ad: FullScreenPresentingAd) { end(true) }

    public func ad(_ ad: FullScreenPresentingAd, didFailToPresentFullScreenContentWithError error: Error) {
        NSLog("HolyNative ad did not show: \(error.localizedDescription)")
        end(false)
    }

    private var state: [String: Any] {
        [
            "ad": ready ? "ready" : (loading || (started && !tried) || (wanted && !settled)) ? "loading" : "none",
            "choices": ConsentInformation.shared.privacyOptionsRequirementStatus == .required,
            "stats": statsAllowed == true
        ]
    }

    private func tell() { notifyListeners("state", data: state) }

    @objc func getState(_ call: CAPPluginCall) { DispatchQueue.main.async { call.resolve(self.state) } }

    // MARK: play measurement

    private func applyStats() {
        let on = statsOn && statsAllowed == true
        if firebase { Analytics.setAnalyticsCollectionEnabled(on) }
        NSLog("HolyNative measurement \(on ? "on" : "off")\(firebase ? "" : ", no Firebase project yet")")
        if on { waiting.forEach { send($0.0, $0.1) } }
        waiting = []
    }

    @objc func setStats(_ call: CAPPluginCall) {
        let on = call.getBool("on") ?? true
        DispatchQueue.main.async {
            self.statsOn = on
            self.waiting = []
            if self.statsAllowed != nil { self.applyStats() }
        }
        call.resolve()
    }

    @objc func log(_ call: CAPPluginCall) {
        let name = call.getString("name") ?? ""
        var params: [String: Any] = [:]
        for (k, v) in call.getObject("params") ?? [:] {
            if let n = v as? NSNumber { params[k] = n.intValue } else if let s = v as? String { params[k] = s }
        }
        DispatchQueue.main.async {
            guard self.statsOn, !name.isEmpty else { return }
            if let allowed = self.statsAllowed { if allowed { self.send(name, params) } } else if self.waiting.count < 50 { self.waiting.append((name, params)) }
        }
        call.resolve()
    }

    private func send(_ name: String, _ params: [String: Any]) {
        #if DEBUG
        NSLog("HolyNative event \(name) \(params)")
        #endif
        if firebase { Analytics.logEvent(name, parameters: params) }
    }
}
