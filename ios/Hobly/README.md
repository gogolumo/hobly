# Hobly for iPhone

Open [`Hobly.xcodeproj`](Hobly.xcodeproj) in Xcode and run the **Hobly** scheme on an iPhone. This is a native SwiftUI application. Its five tabs, activity details, bundle builder, crews, account, booking flow, and demo management screens are SwiftUI screens. No WebView is used for navigation.

The app bundles Hobly's approved brand graphics, photos, fonts, icon, and a public demo catalog. Browsing opens immediately from the bundled catalog. Account and booking actions use the existing Hobly JSON API; while that API runs only on the local Mac, those actions require the Mac server and a reachable local network. The server address can be changed from **Profile → Connection**.

## Run the demo service

From the repository root:

```sh
npm run build
npm start
```

The default address is `http://MacBook-Air-Bogdan.local:3000`. If the Mac's name changes, enter its current local address in the app. Keep the Mac running for sign in, saved hobbies, crews, and bookings.

## Rebuild the Xcode project

The checked-in `.xcodeproj` opens directly. `project.yml` is its XcodeGen source. After editing it, run:

```sh
xcodegen generate --spec ios/Hobly/project.yml --project ios/Hobly
```

The approved web assets are prepared for iOS by `node ios/Hobly/Scripts/build-assets.mjs`. It converts image formats and preserves the original logo artwork and transparent illustrations.

The native tab navigation check runs with:

```sh
xcodebuild -project ios/Hobly/Hobly.xcodeproj -scheme Hobly -destination 'platform=iOS Simulator,name=Hobly QA' test
```
