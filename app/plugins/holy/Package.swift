// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "HolyNative",
    platforms: [.iOS(.v16)],
    products: [.library(name: "HolyNative", targets: ["HolyPlugin"])],
    dependencies: [
        .package(name: "capacitor-ios", path: "../../ios/App/CapApp-SPM/symlinks/capacitor-ios"),
        .package(url: "https://github.com/googleads/swift-package-manager-google-mobile-ads.git", exact: "13.11.0"),
        .package(url: "https://github.com/googleads/swift-package-manager-google-user-messaging-platform.git", exact: "3.1.0"),
        .package(url: "https://github.com/firebase/firebase-ios-sdk.git", exact: "13.3.0")
    ],
    targets: [
        .target(
            name: "HolyPlugin",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-ios"),
                .product(name: "GoogleMobileAds", package: "swift-package-manager-google-mobile-ads"),
                .product(name: "GoogleUserMessagingPlatform", package: "swift-package-manager-google-user-messaging-platform"),
                // "Core" is the version that cannot read the advertising ID
                .product(name: "FirebaseAnalyticsCore", package: "firebase-ios-sdk"),
                .product(name: "FirebaseCore", package: "firebase-ios-sdk")
            ],
            path: "ios/Sources/HolyPlugin")
    ]
)
